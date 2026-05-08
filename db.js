/**
 * db.js — LostFound local database layer
 * Manages all localStorage persistence: items, users, messages.
 */
 
const DB = (() => {
  // ─── Storage Keys ────────────────────────────────────────────────────────
  const KEYS = {
    ITEMS:        'lostFoundItems',
    USERS:        'lostFoundUsers',
    MESSAGES:     'lostFoundMessages',
    CURRENT_USER: 'currentUser',
    THEME:        'lostFoundTheme',
  };
 
  // ─── Mock seed data ───────────────────────────────────────────────────────
  const MOCK_ITEMS = [
    {
      id: 1, type: 'lost', title: 'Black iPhone 14 Pro', category: 'electronics',
      description: 'Lost my black iPhone 14 Pro with a clear case. Has a small crack on the top right corner. Contains important photos and contacts. Last used near a metro station.',
      location: 'Connaught Place, New Delhi', date: '2024-01-15',
      contactName: 'Shubham Jha', contactEmail: 'shubham.jha@email.com', contactPhone: '+91 99999 99999',
      images: ['https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=600&auto=format&fit=crop'],
      createdAt: '2024-01-15T10:30:00',
    },
    {
      id: 2, type: 'found', title: 'Brown Leather Wallet', category: 'bags',
      description: 'Found a brown leather wallet on a park bench near Lodi Garden. Contains several cards and some cash. Has initials "RS" embossed on the front.',
      location: 'Lodi Garden, New Delhi', date: '2024-01-14',
      contactName: 'Akash Verma', contactEmail: 'akash.v@email.com', contactPhone: '',
      images: ['https://images.unsplash.com/photo-1627123424574-724758594e93?w=600&auto=format&fit=crop'],
      createdAt: '2024-01-14T14:20:00',
    },
    {
      id: 3, type: 'lost', title: 'Golden Labrador "Sheru"', category: 'pets',
      description: 'Missing golden labrador named Sheru. He is 3 years old, very friendly, wearing a red collar with ID tag. Last seen near Juhu beach in the evening.',
      location: 'Juhu Beach, Mumbai', date: '2024-01-13',
      contactName: 'Mohit Sharma', contactEmail: 'mohit.s@email.com', contactPhone: '+91 88888 88888',
      images: ['https://images.unsplash.com/photo-1552053831-71594a27632d?w=600&auto=format&fit=crop'],
      createdAt: '2024-01-13T08:15:00',
    },
    {
      id: 4, type: 'found', title: 'Gold Ring with Diamonds', category: 'jewelry',
      description: 'Found a gold ring with small diamond stones near the temple entrance at MG Road. Looks like a wedding band. Please contact with description to claim.',
      location: 'MG Road, Bengaluru', date: '2024-01-12',
      contactName: 'Priya Singh', contactEmail: 'priya.s@email.com', contactPhone: '',
      images: ['https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=600&auto=format&fit=crop'],
      createdAt: '2024-01-12T16:00:00',
    },
    {
      id: 5, type: 'lost', title: 'Blue Denim Jacket', category: 'clothing',
      description: 'Lost my favourite blue denim jacket with custom embroidered patches on the back. Left it at a chai stall near the ghats. Sentimental value.',
      location: 'Dashashwamedh Ghat, Varanasi', date: '2024-01-11',
      contactName: 'Ritu Gupta', contactEmail: 'ritu.g@email.com', contactPhone: '',
      images: ['https://images.unsplash.com/photo-1544441893-675973e31985?w=600&auto=format&fit=crop'],
      createdAt: '2024-01-11T12:00:00',
    },
    {
      id: 6, type: 'found', title: 'Set of Car Keys', category: 'keys',
      description: 'Found a set of car keys with a Maruti fob and a small Ganesh keychain near the market. Found on the footpath outside a vegetable vendor.',
      location: 'New Market, Kolkata', date: '2024-01-10',
      contactName: 'Vikram Patel', contactEmail: 'vikram.p@email.com', contactPhone: '+91 77777 77777',
      images: ['https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=600&auto=format&fit=crop'],
      createdAt: '2024-01-10T09:30:00',
    },
    {
      id: 7, type: 'lost', title: 'Aadhaar Card & PAN Card', category: 'documents',
      description: 'Lost my wallet containing Aadhaar card, PAN card and driving licence near the bus terminal. The wallet is dark blue colour with a zipper.',
      location: 'Majestic Bus Stand, Bengaluru', date: '2024-01-09',
      contactName: 'Deepika Nair', contactEmail: 'deepika.n@email.com', contactPhone: '+91 90000 00000',
      images: ['https://images.unsplash.com/photo-1568219656418-15c329312bf1?w=600&auto=format&fit=crop'],
      createdAt: '2024-01-09T11:00:00',
    },
    {
      id: 8, type: 'found', title: 'Samsung Galaxy Buds', category: 'electronics',
      description: 'Found a Samsung Galaxy Buds case (white) at the food court in Phoenix Mall. The case still has earbuds inside. Left at mall security.',
      location: 'Phoenix Mall, Chennai', date: '2024-01-08',
      contactName: 'Arjun Menon', contactEmail: 'arjun.m@email.com', contactPhone: '+91 91111 11111',
      images: ['https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&auto=format&fit=crop'],
      createdAt: '2024-01-08T15:45:00',
    },
  ];
 
  // ─── Items ────────────────────────────────────────────────────────────────
  function initItems() {
    if (!localStorage.getItem(KEYS.ITEMS)) {
      localStorage.setItem(KEYS.ITEMS, JSON.stringify(MOCK_ITEMS));
    }
  }
 
  function getItems() {
    return JSON.parse(localStorage.getItem(KEYS.ITEMS) || '[]');
  }
 
  function getItemById(id) {
    return getItems().find(i => i.id === id);
  }
 
  function addItem(item) {
    const items = getItems();
    item.id = Date.now();
    item.createdAt = new Date().toISOString();
    items.unshift(item);
    localStorage.setItem(KEYS.ITEMS, JSON.stringify(items));
    return item;
  }
 
  function resetItems() {
    localStorage.removeItem(KEYS.ITEMS);
    initItems();
  }
 
  // ─── Users ────────────────────────────────────────────────────────────────
  function getUsersDB() {
    return JSON.parse(localStorage.getItem(KEYS.USERS) || '{}');
  }
 
  function registerUser(email, password, name) {
    const users = getUsersDB();
    if (users[email]) return { ok: false, error: 'Email already registered' };
    users[email] = { email, password, name };
    localStorage.setItem(KEYS.USERS, JSON.stringify(users));
    return { ok: true };
  }
 
  function loginUser(email, password) {
    const users = getUsersDB();
    if (!users[email] || users[email].password !== password) {
      return { ok: false, error: 'Invalid credentials' };
    }
    return { ok: true, user: { email, name: users[email].name } };
  }
 
  // ─── Current session ──────────────────────────────────────────────────────
  function getCurrentUser() {
    return JSON.parse(localStorage.getItem(KEYS.CURRENT_USER) || 'null');
  }
 
  function setCurrentUser(user) {
    localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
  }
 
  function clearCurrentUser() {
    localStorage.removeItem(KEYS.CURRENT_USER);
  }
 
  // ─── Theme ────────────────────────────────────────────────────────────────
  function getTheme()      { return localStorage.getItem(KEYS.THEME) || 'light'; }
  function setTheme(theme) { localStorage.setItem(KEYS.THEME, theme); }
 
  // ─── Messages ─────────────────────────────────────────────────────────────
  function getMessages() {
    return JSON.parse(localStorage.getItem(KEYS.MESSAGES) || '{}');
  }
 
  function saveMessages(msgs) {
    localStorage.setItem(KEYS.MESSAGES, JSON.stringify(msgs));
  }
 
  function getChatMessages(chatId) {
    return getMessages()[chatId] || [];
  }
 
  function addChatMessage(chatId, sender, text) {
    const msgs = getMessages();
    if (!msgs[chatId]) msgs[chatId] = [];
    msgs[chatId].push({
      sender,
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    saveMessages(msgs);
    return msgs[chatId];
  }
 
  // ─── Public API ───────────────────────────────────────────────────────────
  return {
    // items
    initItems, getItems, getItemById, addItem, resetItems,
    // users
    registerUser, loginUser,
    // session
    getCurrentUser, setCurrentUser, clearCurrentUser,
    // theme
    getTheme, setTheme,
    // messages
    getChatMessages, addChatMessage, getMessages,
  };
})();
 