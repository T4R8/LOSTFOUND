/**
 * app.js — LostFound application logic
 * Depends on: db.js (must be loaded first)
 */
 
/* ── State ─────────────────────────────────────────────────── */
let uploadedImages    = [];
let currentLbImages   = [];
let currentLbIdx      = 0;
let currentChatId     = null;
let isRegisterMode    = false;
let mobileMenuOpen    = false;
 
/* ── Category helpers ──────────────────────────────────────── */
const CAT_ICONS = {
  electronics: 'fa-mobile-screen',
  documents:   'fa-file-lines',
  jewelry:     'fa-gem',
  clothing:    'fa-shirt',
  bags:        'fa-bag-shopping',
  keys:        'fa-key',
  pets:        'fa-paw',
  other:       'fa-box',
};
 
const CAT_EMOJIS = {
  electronics: '📱', documents: '📄', jewelry: '💍',
  clothing: '👕', bags: '👜', keys: '🔑', pets: '🐾', other: '📦',
};
 
const CAT_COLORS = {
  electronics: 'var(--accent2)', documents: 'var(--purple)', jewelry: 'var(--yellow)',
  clothing: 'var(--accent)', bags: 'var(--green)', keys: 'var(--text3)',
  pets: 'var(--red)', other: 'var(--text2)',
};
 
/* ────────────────────────────────────────────────────────────
   THEME
──────────────────────────────────────────────────────────── */
function initTheme() {
  setTheme(DB.getTheme());
}
 
function setTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  DB.setTheme(t);
  const sunSVG = SVG_ICONS['fa-sun'];
  const moonSVG = SVG_ICONS['fa-moon'];
  const themeIconEl = document.getElementById('themeIcon');
  if (themeIconEl) themeIconEl.innerHTML = t === 'dark' ? sunSVG : moonSVG;
}
 
function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  setTheme(cur === 'dark' ? 'light' : 'dark');
}
 
/* ────────────────────────────────────────────────────────────
   AUTH
──────────────────────────────────────────────────────────── */
function toggleAuthModal() {
  document.getElementById('authModal').classList.toggle('active');
}
 
function toggleAuthMode() {
  isRegisterMode = !isRegisterMode;
  document.getElementById('authTitle').textContent       = isRegisterMode ? 'Create Account' : 'Login';
  document.getElementById('registerFields').style.display = isRegisterMode ? 'block' : 'none';
  document.getElementById('authSubmitText').textContent  = isRegisterMode ? 'Create Account' : 'Login';
  document.getElementById('authToggleText').textContent  = isRegisterMode ? 'Already have an account?' : "Don't have an account?";
  document.getElementById('authToggleBtn').textContent   = isRegisterMode ? 'Sign In' : 'Create Account';
}
 
function handleAuth(e) {
  e.preventDefault();
  const email    = document.getElementById('authEmail').value.trim();
  const password = document.getElementById('authPassword').value;
 
  if (isRegisterMode) {
    const name   = document.getElementById('fullName').value.trim();
    const result = DB.registerUser(email, password, name);
    if (!result.ok) { showToast(result.error, 'error'); return; }
    showToast('Account created!', 'success');
    isRegisterMode = false;
    toggleAuthMode();
  } else {
    const result = DB.loginUser(email, password);
    if (!result.ok) { showToast(result.error, 'error'); return; }
    DB.setCurrentUser(result.user);
    toggleAuthModal();
    showToast(`Welcome back, ${result.user.name}!`, 'success');
  }
 
  updateUserDisplay();
  document.getElementById('authForm').reset();
}
 
function logout() {
  DB.clearCurrentUser();
  updateUserDisplay();
  showToast('Logged out', 'success');
  showPage('home');
}
 
function updateUserDisplay() {
  const user     = DB.getCurrentUser();
  const authBtn  = document.getElementById('authBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  const userDisplay = document.getElementById('userDisplay');
 
  if (user) {
    userDisplay.textContent = user.name;
    userDisplay.style.display = 'block';
    authBtn.style.display = 'none';
    logoutBtn.style.display = 'flex';
  } else {
    userDisplay.style.display = 'none';
    authBtn.style.display = 'flex';
    logoutBtn.style.display = 'none';
  }
}
 
function checkAuthAndRedirect(page, type = null) {
  if (!DB.getCurrentUser()) { toggleAuthModal(); return; }
  if (type) setReportType(type);
  showPage(page);
}
 
function checkAuthAndShowPage(page) {
  if (!DB.getCurrentUser()) { toggleAuthModal(); return; }
  showPage(page);
}
 
/* ────────────────────────────────────────────────────────────
   PAGE ROUTING
──────────────────────────────────────────────────────────── */
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(name + 'Page').classList.add('active');
 
  document.querySelectorAll('.nav-link[data-page]').forEach(l => l.classList.remove('active'));
  const active = document.querySelector(`.nav-link[data-page="${name}"]`);
  if (active) active.classList.add('active');
 
  window.scrollTo({ top: 0, behavior: 'smooth' });
 
  if      (name === 'home')      { loadRecentItems(); updateStats(); }
  else if (name === 'browse')    { applyFilters(); }
  else if (name === 'messages')  { updateChatList(); }
  else if (name === 'dashboard') { renderDashboard(); }
}
 
/* ────────────────────────────────────────────────────────────
   HOME
──────────────────────────────────────────────────────────── */
function updateStats() {
  const items = DB.getItems();
  document.getElementById('totalItems').textContent = items.length;
  document.getElementById('lostCount').textContent  = items.filter(i => i.type === 'lost').length;
  document.getElementById('foundCount').textContent = items.filter(i => i.type === 'found').length;
}
 
function loadRecentItems() {
  document.getElementById('recentItems').innerHTML =
    DB.getItems().slice(0, 6).map(createItemCard).join('');
}
 
function performSearch(e) {
  e.preventDefault();
  showPage('browse');
  document.getElementById('filterSearch').value   = document.getElementById('heroSearch').value;
  document.getElementById('filterCategory').value = document.getElementById('heroCategory').value;
  applyFilters();
}
 
/* ────────────────────────────────────────────────────────────
   BROWSE / FILTERS
──────────────────────────────────────────────────────────── */
function applyFilters() {
  const search    = document.getElementById('filterSearch').value.toLowerCase();
  const type      = document.getElementById('filterType').value;
  const category  = document.getElementById('filterCategory').value;
  const dateRange = document.getElementById('filterDate').value;
  const sortBy    = document.getElementById('sortBy').value;
 
  let items = DB.getItems();
 
  if (search)    items = items.filter(i =>
    i.title.toLowerCase().includes(search) ||
    i.description.toLowerCase().includes(search) ||
    i.location.toLowerCase().includes(search)
  );
  if (type)     items = items.filter(i => i.type === type);
  if (category) items = items.filter(i => i.category === category);
 
  if (dateRange) {
    const today = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
    items = items.filter(i => {
      const d = new Date(i.date);
      if (dateRange === 'today') return d >= today;
      if (dateRange === 'week')  { const w = new Date(today); w.setDate(w.getDate()-7); return d >= w; }
      if (dateRange === 'month') { const m = new Date(today); m.setMonth(m.getMonth()-1); return d >= m; }
      return true;
    });
  }
 
  if (sortBy === 'newest') items.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  else if (sortBy === 'oldest') items.sort((a,b) => new Date(a.createdAt) - new Date(b.createdAt));
  else if (sortBy === 'title') items.sort((a,b) => a.title.localeCompare(b.title));
 
  document.getElementById('resultsCount').textContent = items.length;
  const container = document.getElementById('browseItems');
  const empty     = document.getElementById('emptyState');
 
  if (!items.length) {
    container.innerHTML = '';
    empty.style.display = 'block';
  } else {
    empty.style.display = 'none';
    container.innerHTML = items.map(createItemCard).join('');
  }
}
 
function clearFilters() {
  ['filterSearch','filterType','filterCategory','filterDate'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('sortBy').value = 'newest';
  applyFilters();
}
 
function filterByCategory(cat) {
  showPage('browse');
  document.getElementById('filterCategory').value = cat;
  applyFilters();
}
 
/* ────────────────────────────────────────────────────────────
   ITEM CARD TEMPLATE
──────────────────────────────────────────────────────────── */
function createItemCard(item) {
  const img = item.images?.[0] ||
    'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&auto=format&fit=crop';
  const fmtDate = new Date(item.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
 
  return `
    <div class="item-card" onclick="openItemModal(${item.id})">
      <div class="item-card-img">
        <img src="${img}" alt="${item.title}" loading="lazy"
          onerror="this.src='https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&auto=format&fit=crop'">
        <span class="badge badge-${item.type}" style="position:absolute;top:10px;right:10px;">
          ${item.type.toUpperCase()}
        </span>
        ${item.images?.length > 1
          ? `<span style="position:absolute;top:10px;left:10px;background:rgba(0,0,0,0.6);color:white;font-size:11px;font-weight:700;padding:3px 8px;border-radius:6px;">📷 ${item.images.length}</span>`
          : ''}
      </div>
      <div style="padding:14px;flex:1;display:flex;flex-direction:column;gap:6px;">
        <span class="badge badge-cat">
          <span class="svg-icon" style="font-size:11px;">${SVG_ICONS[CAT_ICONS[item.category]] || SVG_ICONS['fa-box']}</span>
          ${item.category}
        </span>
        <h3 style="font-weight:700;font-size:14px;color:var(--text);margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${item.title}</h3>
        <p style="font-size:12px;color:var(--text2);margin:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.5;">${item.description}</p>
        <div style="margin-top:auto;padding-top:10px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:4px;">
          <div style="display:flex;align-items:center;gap:6px;font-size:11px;color:var(--text2);">
            <span class="svg-icon" style="color:var(--accent);width:12px;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512"><path d="M215.7 499.2C267 435 384 279.4 384 192C384 86 298 0 192 0S0 86 0 192c0 87.4 117 243 168.3 307.2c12.3 15.3 35.1 15.3 47.4 0zM192 128a64 64 0 1 1 0 128 64 64 0 1 1 0-128z"/></svg></span>${item.location}
          </div>
          <div style="display:flex;align-items:center;gap:6px;font-size:11px;color:var(--text2);">
            <span class="svg-icon" style="color:var(--accent);width:12px;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512"><path d="M96 32l0 32L48 64C21.5 64 0 85.5 0 112l0 48 448 0 0-48c0-26.5-21.5-48-48-48l-48 0 0-32c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 32L160 64l0-32c0-17.7-14.3-32-32-32S96 14.3 96 32zM448 192L0 192 0 464c0 26.5 21.5 48 48 48l352 0c26.5 0 48-21.5 48-48l0-272z"/></svg></span>${fmtDate}
          </div>
        </div>
      </div>
    </div>`;
}
 
/* ────────────────────────────────────────────────────────────
   ITEM MODAL
──────────────────────────────────────────────────────────── */
function openItemModal(itemId) {
  const item = DB.getItemById(itemId);
  if (!item) return;
 
  const fmtDate  = new Date(item.date).toLocaleDateString('en-IN', { weekday:'long', month:'long', day:'numeric' });
  const imgGallery = item.images?.map((img, i) => `
    <div class="img-gallery-item" style="aspect-ratio:1;height:68px;width:68px;flex-shrink:0;">
      <img src="${img}" onclick="openLightbox(${JSON.stringify(item.images)},${i})" style="width:100%;height:100%;object-fit:cover;">
    </div>`).join('') || '';
 
  const user = DB.getCurrentUser();
  const chatBtn = user
    ? `<button onclick="startChat(${item.id},'${item.contactEmail}','${item.contactName}');closeModal();showPage('messages')" class="btn btn-primary" style="flex:1;justify-content:center;">
        <span class="svg-icon"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 512"><path d="M208 352c114.9 0 208-78.8 208-176S322.9 0 208 0S0 78.8 0 176c0 38.6 14.7 74.3 39.6 103.4c-3.5 9.4-8.7 17.7-14.2 24.7c-4.8 6.2-9.7 11-13.3 14.3c-1.8 1.6-3.3 2.9-4.3 3.7c-.5.4-.9.7-1.1.8l-.3.2c-4.6 3.1-6.4 8.8-4.4 13.9c2.1 5.2 7.2 8.4 12.7 7.8c3.1-.3 6.2-.7 9.3-1.3c3.1-.5 6.2-1.2 9.3-1.9c18.1-4.3 34.6-12.1 47.1-20.3c17.3 7.6 37.2 13.1 58.2 16.6c-9.4-14.4-14.8-31.3-14.8-49.3c0-2.9.1-5.7.3-8.5c-1.3-1.4-2.6-2.8-3.8-4.3zM432 480c21-3.5 40.9-9 58.2-16.6c12.5 8.2 29 16 47.1 20.3c3.1.7 6.2 1.4 9.3 1.9c3.1.6 6.2 1 9.3 1.3c5.5.6 10.6-2.6 12.7-7.8c2-5.1.2-10.8-4.4-13.9l-.3-.2c-.2-.1-.6-.4-1.1-.8c-1-.8-2.5-2-4.3-3.7c-3.6-3.3-8.5-8.1-13.3-14.3c-5.5-7-10.7-15.4-14.2-24.7c24.9-29 39.6-64.7 39.6-103.4c0-92.8-84.9-168.9-192.6-175.5c.4 5.1.6 10.3.6 15.5c0 88.4-72.6 160-162.3 175.5C200.3 416.1 312.3 480 432 480z"/></svg></span> Message
      </button>`
    : `<button onclick="toggleAuthModal()" class="btn btn-primary" style="flex:1;justify-content:center;">
        <span class="svg-icon"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512"><path d="M144 144l0 48 160 0 0-48c0-44.2-35.8-80-80-80s-80 35.8-80 80zM80 192l0-48C80 64.5 144.5 0 224 0s144 64.5 144 144l0 48 16 0c35.3 0 64 28.7 64 64l0 192c0 35.3-28.7 64-64 64L64 512c-35.3 0-64-28.7-64-64L0 256c0-35.3 28.7-64 64-64l16 0z"/></svg></span> Login to Message
      </button>`;
 
  document.getElementById('modalContent').innerHTML = `
    <button onclick="closeModal()" style="position:absolute;top:14px;right:14px;width:32px;height:32px;border-radius:8px;background:var(--surface2);border:none;cursor:pointer;color:var(--text2);font-size:16px;z-index:10;display:flex;align-items:center;justify-content:center;">
      <span class="svg-icon"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512"><path d="M342.6 150.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192 210.7 86.6 105.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L146.7 256 41.4 361.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L192 301.3 297.4 406.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L237.3 256 342.6 150.6z"/></svg></span>
    </button>
    <div style="width:100%;height:260px;overflow:hidden;background:var(--surface2);">
      <img src="${item.images?.[0]||''}" style="width:100%;height:100%;object-fit:cover;" onerror="this.style.display='none'">
    </div>
    ${imgGallery ? `<div style="padding:12px 16px;display:flex;gap:8px;flex-wrap:wrap;background:var(--surface2);border-bottom:1px solid var(--border);">${imgGallery}</div>` : ''}
    <div style="padding:1.5rem;">
      <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
        <span class="badge badge-${item.type}">${item.type === 'lost' ? 'Lost Item' : 'Found Item'}</span>
        <span class="badge badge-cat"><span class="svg-icon" style="font-size:11px;">${SVG_ICONS[CAT_ICONS[item.category]] || SVG_ICONS['fa-box']}</span> ${item.category}</span>
      </div>
      <h2 style="font-family:'Syne',sans-serif;font-weight:700;font-size:20px;color:var(--text);margin-bottom:10px;">${item.title}</h2>
      <p style="font-size:14px;color:var(--text2);line-height:1.65;margin-bottom:1.25rem;">${item.description}</p>
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:1.25rem;">
        <div style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--surface2);border-radius:10px;">
          <div style="width:36px;height:36px;background:var(--accent-soft);border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <span class="svg-icon" style="color:var(--accent);font-size:14px;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512"><path d="M215.7 499.2C267 435 384 279.4 384 192C384 86 298 0 192 0S0 86 0 192c0 87.4 117 243 168.3 307.2c12.3 15.3 35.1 15.3 47.4 0zM192 128a64 64 0 1 1 0 128 64 64 0 1 1 0-128z"/></svg></span>
          </div>
          <div>
            <div style="font-size:11px;color:var(--text3);font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Location</div>
            <div style="font-size:13px;font-weight:600;color:var(--text);margin-top:2px;">${item.location}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--surface2);border-radius:10px;">
          <div style="width:36px;height:36px;background:var(--accent-soft);border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <span class="svg-icon" style="color:var(--accent);font-size:14px;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512"><path d="M96 32l0 32L48 64C21.5 64 0 85.5 0 112l0 48 448 0 0-48c0-26.5-21.5-48-48-48l-48 0 0-32c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 32L160 64l0-32c0-17.7-14.3-32-32-32S96 14.3 96 32zM448 192L0 192 0 464c0 26.5 21.5 48 48 48l352 0c26.5 0 48-21.5 48-48l0-272z"/></svg></span>
          </div>
          <div>
            <div style="font-size:11px;color:var(--text3);font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Date</div>
            <div style="font-size:13px;font-weight:600;color:var(--text);margin-top:2px;">${fmtDate}</div>
          </div>
        </div>
      </div>
      <div style="border-top:1px solid var(--border);padding-top:1rem;">
        <h3 style="font-weight:700;font-size:14px;margin-bottom:10px;color:var(--text);">Contact</h3>
        <div style="display:flex;flex-direction:column;gap:6px;">
          <div style="font-size:13px;color:var(--text2);">
            <span class="svg-icon" style="width:16px;color:var(--accent);"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512"><path d="M224 256A128 128 0 1 0 224 0a128 128 0 1 0 0 256zm-45.7 48C79.8 304 0 383.8 0 482.3C0 498.7 13.3 512 29.7 512l388.6 0c16.4 0 29.7-13.3 29.7-29.7C448 383.8 368.2 304 269.7 304l-91.4 0z"/></svg></span> ${item.contactName}
          </div>
          <div style="font-size:13px;">
            <span class="svg-icon" style="width:16px;color:var(--accent);"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path d="M48 64C21.5 64 0 85.5 0 112c0 15.1 7.1 29.3 19.2 38.4L236.8 313.6c11.4 8.5 27 8.5 38.4 0L492.8 150.4c12.1-9.1 19.2-23.3 19.2-38.4c0-26.5-21.5-48-48-48L48 64zM0 176L0 384c0 35.3 28.7 64 64 64l384 0c35.3 0 64-28.7 64-64l0-208L294.4 339.2c-22.8 17.1-54 17.1-76.8 0L0 176z"/></svg></span>
            <a href="mailto:${item.contactEmail}" style="color:var(--accent2);">${item.contactEmail}</a>
          </div>
          ${item.contactPhone ? `
          <div style="font-size:13px;">
            <span class="svg-icon" style="width:16px;color:var(--accent);"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path d="M164.9 24.6c-7.7-18.6-28-28.5-47.4-23.2l-88 24C11.1 30.7 0 46 0 64C0 311.4 200.6 512 448 512c18 0 33.3-11.1 38.6-27.5l24-88c5.3-19.4-4.6-39.7-23.2-47.4l-96-40c-16.3-6.8-35.2-2.1-46.3 11.6L304.7 368C234.3 334.7 177.3 277.7 144 207.3L193.3 167c13.7-11.2 18.4-30 11.6-46.3l-40-96z"/></svg></span>
            <a href="tel:${item.contactPhone}" style="color:var(--accent2);">${item.contactPhone}</a>
          </div>` : ''}
        </div>
      </div>
    </div>
    <div style="padding:1rem 1.5rem;border-top:1px solid var(--border);display:flex;gap:10px;">
      ${chatBtn}
      <a href="mailto:${item.contactEmail}?subject=Regarding: ${item.title}" class="btn btn-ghost" style="flex:1;justify-content:center;text-decoration:none;">
        <span class="svg-icon"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path d="M48 64C21.5 64 0 85.5 0 112c0 15.1 7.1 29.3 19.2 38.4L236.8 313.6c11.4 8.5 27 8.5 38.4 0L492.8 150.4c12.1-9.1 19.2-23.3 19.2-38.4c0-26.5-21.5-48-48-48L48 64zM0 176L0 384c0 35.3 28.7 64 64 64l384 0c35.3 0 64-28.7 64-64l0-208L294.4 339.2c-22.8 17.1-54 17.1-76.8 0L0 176z"/></svg></span> Email
      </a>
    </div>`;
 
  document.getElementById('itemModal').classList.add('active');
  document.body.style.overflow = 'hidden';
}
 
function closeModal() {
  document.getElementById('itemModal').classList.remove('active');
  document.body.style.overflow = '';
}
 
/* ────────────────────────────────────────────────────────────
   REPORT FORM
──────────────────────────────────────────────────────────── */
function setReportType(t) {
  const r = document.querySelector(`input[name="type"][value="${t}"]`);
  if (r) r.checked = true;
}
 
function submitReport(e) {
  e.preventDefault();
  const user = DB.getCurrentUser();
  if (!user) { toggleAuthModal(); return; }
  if (!uploadedImages.length) { showToast('Please upload at least one image', 'error'); return; }
 
  const item = {
    type:        document.querySelector('input[name="type"]:checked').value,
    title:       document.getElementById('title').value.trim(),
    category:    document.getElementById('category').value,
    description: document.getElementById('description').value.trim(),
    location:    document.getElementById('location').value.trim(),
    date:        document.getElementById('date').value,
    contactName:  user.name,
    contactEmail: user.email,
    contactPhone: document.getElementById('contactPhone').value.trim(),
    images:      uploadedImages.map(i => i.data),
  };
 
  DB.addItem(item);
  showToast('Item reported successfully!', 'success');
  document.getElementById('reportForm').reset();
  uploadedImages = [];
  updateImagePreview();
  document.getElementById('charCount').textContent = '0';
  setTimeout(() => showPage('browse'), 1500);
}
 
function resetForm() {
  uploadedImages = [];
  updateImagePreview();
  document.getElementById('charCount').textContent = '0';
}
 
/* ────────────────────────────────────────────────────────────
   IMAGE UPLOAD
──────────────────────────────────────────────────────────── */
async function compressImage(file) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let [w, h] = [img.width, img.height];
        const max = 1200;
        if (w > h && w > max) { h = Math.round(h * max / w); w = max; }
        else if (h > max)     { w = Math.round(w * max / h); h = max; }
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        canvas.toBlob(blob => resolve({ data: canvas.toDataURL('image/jpeg', 0.85), size: blob.size }), 'image/jpeg', 0.85);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}
 
function handleDragOver(e) {
  e.preventDefault();
  document.getElementById('uploadZone').classList.add('dragover');
}
function handleDragLeave() {
  document.getElementById('uploadZone').classList.remove('dragover');
}
function handleDrop(e) {
  e.preventDefault();
  handleDragLeave();
  handleImageSelect({ target: { files: e.dataTransfer.files } });
}
 
async function handleImageSelect(e) {
  const files = Array.from(e.target.files);
  if (uploadedImages.length + files.length > 10) { showToast('Max 10 images', 'error'); return; }
  for (const f of files) uploadedImages.push(await compressImage(f));
  updateImagePreview();
}
 
function updateImagePreview() {
  const cont = document.getElementById('imagePreviewContainer');
  if (!uploadedImages.length) { cont.style.display = 'none'; return; }
  cont.style.display = 'block';
  document.getElementById('imageCount').textContent = uploadedImages.length;
  document.getElementById('imageGallery').innerHTML = uploadedImages.map((img, i) => `
    <div class="img-gallery-item">
      <img src="${img.data}" onclick="openLightbox(uploadedImages,${i})">
      <button onclick="removeImg(${i})" style="position:absolute;top:3px;right:3px;background:rgba(220,38,38,0.9);color:white;border:none;border-radius:50%;width:20px;height:20px;cursor:pointer;font-size:10px;display:flex;align-items:center;justify-content:center;">✕</button>
    </div>
  `).join('');
}
 
function removeImg(i) {
  uploadedImages.splice(i, 1);
  updateImagePreview();
}
 
/* ────────────────────────────────────────────────────────────
   LIGHTBOX
──────────────────────────────────────────────────────────── */
function openLightbox(imgs, idx = 0) {
  currentLbImages = imgs.map(i => i.data || i);
  currentLbIdx    = idx;
  updateLb();
  document.getElementById('lightbox').classList.add('active');
}
 
function closeLightbox() {
  document.getElementById('lightbox').classList.remove('active');
}
 
function nextLb() {
  currentLbIdx = (currentLbIdx + 1) % currentLbImages.length;
  updateLb();
}
 
function prevLb() {
  currentLbIdx = (currentLbIdx - 1 + currentLbImages.length) % currentLbImages.length;
  updateLb();
}
 
function updateLb() {
  document.getElementById('lbImg').src             = currentLbImages[currentLbIdx];
  document.getElementById('lbCounter').textContent = `${currentLbIdx + 1} / ${currentLbImages.length}`;
}
 
/* ────────────────────────────────────────────────────────────
   DASHBOARD
──────────────────────────────────────────────────────────── */
function renderDashboard() {
  const user = DB.getCurrentUser();
  if (!user) return;
 
  const items   = DB.getItems();
  const myItems = items.filter(i => i.contactEmail === user.email);
  const lost    = items.filter(i => i.type === 'lost').length;
  const found   = items.filter(i => i.type === 'found').length;
  const total   = items.length;
 
  document.getElementById('dashWelcome').textContent = `Welcome, ${user.name.split(' ')[0]} 👋`;
 
  // Stats row
  const statsData = [
    { label: 'Total Items',  value: total,       icon: 'fa-layer-group',      color: 'var(--accent)',  bg: 'var(--accent-soft)' },
    { label: 'Lost Reports', value: lost,         icon: 'fa-circle-exclamation', color: 'var(--red)',   bg: 'var(--red-soft)' },
    { label: 'Found Reports', value: found,       icon: 'fa-circle-check',     color: 'var(--green)',  bg: 'var(--green-soft)' },
    { label: 'My Reports',   value: myItems.length, icon: 'fa-user',           color: 'var(--accent2)', bg: 'var(--accent2-soft)' },
  ];
  document.getElementById('dashStats').innerHTML = statsData.map(s => `
    <div class="dash-stat" style="display:flex;align-items:center;gap:14px;">
      <div class="dash-stat-icon" style="background:${s.bg};">
        <span class="svg-icon" style="color:${s.color};font-size:18px;">${SVG_ICONS[s.icon] || SVG_ICONS['fa-box']}</span>
      </div>
      <div>
        <div style="font-family:'Syne',sans-serif;font-weight:700;font-size:26px;color:${s.color};">${s.value}</div>
        <div style="font-size:12px;color:var(--text2);">${s.label}</div>
      </div>
    </div>
  `).join('');
 
  // Category chart
  const cats = { electronics:0, documents:0, jewelry:0, clothing:0, bags:0, keys:0, pets:0, other:0 };
  items.forEach(i => { if (cats[i.category] !== undefined) cats[i.category]++; });
  const catMax = Math.max(...Object.values(cats), 1);
 
  document.getElementById('categoryChart').innerHTML =
    Object.entries(cats).filter(([,v]) => v > 0).map(([k, v]) => `
      <div style="display:flex;align-items:center;gap:10px;">
        <span style="font-size:12px;width:70px;color:var(--text2);flex-shrink:0;">${CAT_EMOJIS[k]} ${k}</span>
        <div class="chart-bar" style="flex:1;height:10px;">
          <div class="chart-bar-fill" style="width:${(v/catMax*100).toFixed(0)}%;height:100%;background:${CAT_COLORS[k]||'var(--accent)'};"></div>
        </div>
        <span style="font-size:12px;font-weight:700;color:var(--text);width:20px;text-align:right;">${v}</span>
      </div>
    `).join('') || '<p style="font-size:13px;color:var(--text2);">No data yet</p>';
 
  // Donut chart
  const circ    = 2 * Math.PI * 46;
  const lostPct = total ? lost / total : 0;
  const foundPct = total ? found / total : 0;
  const lostLen  = circ * lostPct;
  const foundLen = circ * foundPct;
 
  document.getElementById('donutLost').setAttribute('stroke-dasharray', `${lostLen} ${circ - lostLen}`);
  document.getElementById('donutLost').setAttribute('stroke-dashoffset', '0');
  document.getElementById('donutFound').setAttribute('stroke-dasharray', `${foundLen} ${circ - foundLen}`);
  document.getElementById('donutFound').setAttribute('stroke-dashoffset', `${-lostLen}`);
  document.getElementById('donutLostPct').textContent  = `${(lostPct  * 100).toFixed(0)}% (${lost})`;
  document.getElementById('donutFoundPct').textContent = `${(foundPct * 100).toFixed(0)}% (${found})`;
 
  // My Items list
  const myList = document.getElementById('myItemsList');
  const noMy   = document.getElementById('noMyItems');
 
  if (!myItems.length) {
    myList.innerHTML = '';
    noMy.style.display = 'block';
  } else {
    noMy.style.display = 'none';
    myList.innerHTML = myItems.slice(0, 5).map(i => `
      <div onclick="openItemModal(${i.id})"
        style="display:flex;align-items:center;gap:10px;padding:10px;border-radius:10px;border:1px solid var(--border);cursor:pointer;background:var(--surface2);transition:all 0.2s;"
        onmouseover="this.style.borderColor='var(--accent)'"
        onmouseout="this.style.borderColor='var(--border)'">
        <div style="width:36px;height:36px;border-radius:8px;overflow:hidden;flex-shrink:0;background:var(--surface);">
          <img src="${i.images?.[0]||''}" style="width:100%;height:100%;object-fit:cover;" onerror="this.style.display='none'">
        </div>
        <div style="flex:1;min-width:0;">
          <div style="font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text);">${escapeHtml(i.title)}</div>
          <div style="font-size:11px;color:var(--text3);">${i.location} · ${new Date(i.date).toLocaleDateString('en-IN',{month:'short',day:'numeric'})}</div>
        </div>
        <span class="badge badge-${i.type}">${i.type}</span>
      </div>
    `).join('');
  }
 
  // Recent activity
  document.getElementById('recentActivity').innerHTML = items.slice(0, 8).map(i => `
    <div style="display:flex;gap:10px;">
      <div class="activity-dot" style="background:${i.type==='lost'?'var(--red)':'var(--green)'};margin-top:5px;"></div>
      <div style="flex:1;">
        <div style="font-size:13px;font-weight:600;color:var(--text);">${escapeHtml(i.title)}</div>
        <div style="font-size:12px;color:var(--text2);">${i.contactName} · ${i.location}</div>
        <div style="font-size:11px;color:var(--text3);margin-top:2px;">${new Date(i.createdAt).toLocaleDateString('en-IN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}</div>
      </div>
      <span class="badge badge-${i.type}" style="align-self:flex-start;">${i.type}</span>
    </div>
  `).join('');
}
 
/* ────────────────────────────────────────────────────────────
   MESSAGES / CHAT
──────────────────────────────────────────────────────────── */
function startChat(itemId, reporterEmail, reporterName) {
  const user = DB.getCurrentUser();
  if (!user) { toggleAuthModal(); return; }
 
  currentChatId = [String(itemId), reporterEmail, user.email].sort().join('|');
  document.getElementById('chatTitle').textContent    = reporterName;
  document.getElementById('chatSubtitle').textContent = `Item #${itemId}`;
  document.getElementById('chatWindow').style.display       = 'block';
  document.getElementById('selectChatState').style.display  = 'none';
  loadChatMsgs(currentChatId);
  document.getElementById('messageInput').focus();
}
 
function loadChatMsgs(chatId) {
  const msgs = DB.getChatMessages(chatId);
  const user = DB.getCurrentUser();
 
  document.getElementById('chatMessages').innerHTML = msgs.map(m => `
    <div class="chat-msg ${m.sender === user.email ? 'own' : ''}">
      <div>
        <div class="chat-bubble">${escapeHtml(m.text)}</div>
        <div class="chat-time" style="text-align:${m.sender === user.email ? 'right' : 'left'}">${m.time}</div>
      </div>
    </div>`).join('');
 
  const c = document.getElementById('chatMessages');
  c.scrollTop = c.scrollHeight;
}
 
function sendMessage() {
  const user = DB.getCurrentUser();
  const text = document.getElementById('messageInput').value.trim();
  if (!text || !currentChatId) return;
 
  DB.addChatMessage(currentChatId, user.email, text);
  document.getElementById('messageInput').value = '';
  loadChatMsgs(currentChatId);
  updateChatList();
}
 
function handleMsgKeypress(e) {
  if (e.key === 'Enter') { e.preventDefault(); sendMessage(); }
}
 
function insertTemplate(t) {
  document.getElementById('messageInput').value = t;
  document.getElementById('messageInput').focus();
}
 
function updateChatList() {
  const user = DB.getCurrentUser();
  if (!user) return;
 
  const msgs   = DB.getMessages();
  const items  = DB.getItems();
  const chatEl = document.getElementById('chatList');
  const noChat = document.getElementById('noChatState');
 
  const chats = Object.keys(msgs)
    .filter(id => id.includes(user.email))
    .map(chatId => {
      const parts   = chatId.split('|');
      const last    = msgs[chatId].slice(-1)[0];
      const itemId  = parts.find(p => !p.includes('@'));
      const item    = items.find(i => String(i.id) === itemId);
      const other   = parts.filter(p => p !== user.email && p.includes('@'))[0] || '';
      return {
        chatId,
        otherEmail: other,
        lastMsg:    last?.text || '...',
        time:       last?.time || '',
        itemTitle:  item?.title || 'Item',
        itemId,
      };
    });
 
  if (!chats.length) {
    chatEl.innerHTML = '';
    noChat.style.display = 'block';
    return;
  }
 
  noChat.style.display = 'none';
  chatEl.innerHTML = chats.map(c => `
    <div onclick="startChatFromList('${c.chatId}','${c.itemTitle}','${c.otherEmail}')"
      style="padding:10px;background:${currentChatId===c.chatId?'var(--accent-soft)':'var(--surface2)'};border:1px solid ${currentChatId===c.chatId?'var(--accent)':'var(--border)'};border-radius:10px;cursor:pointer;transition:all 0.2s;">
      <p style="font-weight:600;font-size:12px;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.itemTitle)}</p>
      <p style="font-size:11px;color:var(--text2);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.lastMsg)}</p>
      <p style="font-size:10px;color:var(--text3);margin-top:3px;">${c.time}</p>
    </div>`).join('');
}
 
function startChatFromList(chatId, title, otherEmail) {
  currentChatId = chatId;
  document.getElementById('chatTitle').textContent    = title;
  document.getElementById('chatSubtitle').textContent = otherEmail;
  document.getElementById('chatWindow').style.display      = 'block';
  document.getElementById('selectChatState').style.display = 'none';
  loadChatMsgs(chatId);
  updateChatList();
}
 
/* ────────────────────────────────────────────────────────────
   MOBILE MENU
──────────────────────────────────────────────────────────── */
function toggleMobileMenu() {
  mobileMenuOpen = !mobileMenuOpen;
  document.getElementById('mobileMenu').classList.toggle('open', mobileMenuOpen);
  const menuIconEl = document.getElementById('menuIcon');
  if (menuIconEl) menuIconEl.innerHTML = mobileMenuOpen ? SVG_ICONS['fa-xmark'] : SVG_ICONS['fa-bars'];
}
 
function closeMobileMenu() {
  mobileMenuOpen = false;
  document.getElementById('mobileMenu').classList.remove('open');
  const mi = document.getElementById('menuIcon'); if(mi) mi.innerHTML = SVG_ICONS['fa-bars'];
}
 
/* ────────────────────────────────────────────────────────────
   TOAST
──────────────────────────────────────────────────────────── */
function showToast(msg, type = 'success') {
  const t    = document.getElementById('toast');
  const icon = document.getElementById('toastIcon');
 
  document.getElementById('toastMessage').textContent = msg;
  const toastIconEl = document.getElementById('toastIcon');
  if (toastIconEl) toastIconEl.innerHTML = type === 'success' ? SVG_ICONS['fa-circle-check'] : SVG_ICONS['fa-circle-exclamation'];
  icon.style.color = type === 'success' ? 'var(--green)' : 'var(--red)';
 
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}
 
/* ────────────────────────────────────────────────────────────
   DATA RESET
──────────────────────────────────────────────────────────── */
function resetAllData() {
  if (!confirm('Reset all listings to fresh Indian demo data? This will clear any items you added.')) return;
  DB.resetItems();
  loadRecentItems();
  updateStats();
  if (document.getElementById('browsePage').classList.contains('active')) applyFilters();
  if (document.getElementById('dashboardPage').classList.contains('active')) renderDashboard();
  showToast('Demo data reset!', 'success');
}
 
/* ────────────────────────────────────────────────────────────
   UTILITIES
──────────────────────────────────────────────────────────── */
function escapeHtml(t) {
  const m = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'": '&#039;' };
  return String(t || '').replace(/[&<>"']/g, c => m[c]);
}
 
/* ────────────────────────────────────────────────────────────
   INIT
──────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  DB.initItems();
  updateUserDisplay();
  loadRecentItems();
  updateStats();
 
  // Character counter for description
  const descEl = document.getElementById('description');
  if (descEl) {
    descEl.addEventListener('input', function () {
      document.getElementById('charCount').textContent = Math.min(this.value.length, 1000);
    });
  }
 
  // Cap date to today
  const dateEl = document.getElementById('date');
  if (dateEl) dateEl.max = new Date().toISOString().split('T')[0];
 
  // Global keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); closeLightbox(); }
  });
});
 