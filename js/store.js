// Store & Persistence Layer for KANDAEN Smart School Lost & Found

const DEFAULT_ITEMS = [];

// Historical claimed records archived separately from the active registered list
const DEFAULT_CLAIMED_ARCHIVE = [
  {
    id: 'LF-0142',
    name: 'Water Bottle',
    colour: 'Blue',
    category: 'Sports Items',
    size: 'Medium',
    place: 'Basketball Court',
    rack: 'B',
    slot: 'B03',
    confidence: 91,
    photo: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800&h=800&fit=crop&auto=format',
    foundBy: 'Sports Coach En. Razak',
    foundDate: '18 September 2026',
    status: 'claimed',
    description: 'Stainless steel insulated sports bottle with flip-top straw lid. Small scratch on base.',
    claimant: {
      name: 'Ahmad Daniel',
      studentId: 'ST-2024-512',
      studentClass: 'Form 4 Amanah',
      contact: '012-345 6789',
      proof: 'Has a small white dinosaur sticker on the lower rim.',
      claimedAt: '19 September 2026, 02:15 PM'
    }
  },
  {
    id: 'LF-0145',
    name: 'Pencil Case',
    colour: 'Purple',
    category: 'Stationery',
    size: 'Small',
    place: 'Room 402 (Maths)',
    rack: 'A',
    slot: 'A12',
    confidence: 89,
    photo: 'https://images.unsplash.com/photo-1584473457406-6240486418e9?w=800&h=800&fit=crop&auto=format',
    foundBy: 'Prefect Council',
    foundDate: '17 September 2026',
    status: 'returned',
    description: 'Double-zipper fabric pouch with highlighters and calligraphy pens.',
    returnedAt: '18 September 2026, 11:20 AM',
    verifiedBy: 'Pn. Siti Aisyah (Lost & Found Officer)',
    claimant: {
      name: 'Nurul Huda',
      studentId: 'ST-2024-118',
      studentClass: 'Form 3 Cemerlang',
      contact: '017-889 1234',
      proof: 'Name written with marker on inner zipper tag.'
    }
  }
];

class KandaenStore {
  constructor() {
    this.storageKey = 'kandaen_lost_and_found_v2';
    this.claimedArchiveKey = 'kandaen_claimed_archive_v2';
    this.listeners = [];
    this.claimedArchive = this.loadClaimedArchive();
    this.items = this.loadItems();
  }

  loadClaimedArchive() {
    try {
      const saved = localStorage.getItem(this.claimedArchiveKey);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Could not read claimed archive from localStorage', e);
    }
    return [...DEFAULT_CLAIMED_ARCHIVE];
  }

  saveClaimedArchive(archive) {
    this.claimedArchive = archive;
    try {
      localStorage.setItem(this.claimedArchiveKey, JSON.stringify(archive));
    } catch (e) {
      console.error('Error saving claimed archive', e);
    }
  }

  loadItems() {
    let rawItems = null;
    try {
      const saved = localStorage.getItem(this.storageKey);
      if (saved !== null) {
        rawItems = JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Could not read from localStorage, using defaults', e);
    }

    if (rawItems === null) {
      rawItems = [];
    }

    // CRITICAL: Any claimed or returned items MUST be deleted from the active registered list
    const claimedToArchive = rawItems.filter(i => i.status === 'claimed' || i.status === 'returned');
    if (claimedToArchive.length > 0) {
      const archiveMap = new Map(this.claimedArchive.map(i => [i.id, i]));
      claimedToArchive.forEach(item => archiveMap.set(item.id, item));
      this.saveClaimedArchive(Array.from(archiveMap.values()));
    }

    // Registered list contains strictly active stored items
    const registeredOnly = rawItems.filter(i => i.status !== 'claimed' && i.status !== 'returned');
    this.saveItems(registeredOnly);
    return registeredOnly;
  }

  clearAllItems() {
    this.items = [];
    this.saveItems([]);
    this.notify();
    return 0;
  }

  loadCuratedSeeds(force = false) {
    if (window.CURATED_SEED_DATA && Array.isArray(window.CURATED_SEED_DATA)) {
      const existingIds = new Set(this.items.map(i => i.id));
      const newItems = window.CURATED_SEED_DATA.filter(i => !existingIds.has(i.id));
      const combined = force ? window.CURATED_SEED_DATA : [...this.items, ...newItems];
      this.saveItems(combined);
      return combined.length;
    }
    return this.items.length;
  }

  resetToCuratedSeeds() {
    const combined = (window.CURATED_SEED_DATA && Array.isArray(window.CURATED_SEED_DATA))
      ? [...DEFAULT_ITEMS, ...window.CURATED_SEED_DATA]
      : DEFAULT_ITEMS;
    this.saveItems(combined);
    return combined.length;
  }

  saveItems(items) {
    this.items = items;
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(items));
    } catch (e) {
      console.error('Error saving to localStorage', e);
    }
    this.notify();
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  notify() {
    this.listeners.forEach(fn => fn(this.items));
  }

  getAllItems() {
    return [...this.items];
  }

  getItemById(id) {
    const item = this.items.find(item => item.id === id);
    if (item) return item;
    return (this.claimedArchive || []).find(item => item.id === id);
  }

  getById(id) {
    return this.getItemById(id);
  }

  getItemBySlot(rack, slot) {
    return this.items.find(item => item.rack === rack && item.slot === slot);
  }

  getNextSlot(category) {
    let rack = 'B';
    if (category === 'Stationery' || category === 'Personal Items') {
      rack = 'A';
    } else if (category === 'Sports Items' || category === 'Others') {
      rack = 'B';
    } else if (category === 'Electronics' || category === 'Valuables') {
      rack = 'C';
    }

    const occupiedSlots = new Set(
      this.items
        .filter(item => item.rack === rack && item.status !== 'returned')
        .map(item => item.slot)
    );

    for (let i = 1; i <= 20; i++) {
      const slotCode = `${rack}${i < 10 ? '0' + i : i}`;
      if (!occupiedSlots.has(slotCode)) {
        return { rack, slot: slotCode };
      }
    }

    // Fallback if target rack is full
    for (const altRack of ['A', 'B', 'C']) {
      const occ = new Set(this.items.filter(item => item.rack === altRack && item.status !== 'returned').map(i => i.slot));
      for (let i = 1; i <= 20; i++) {
        const slotCode = `${altRack}${i < 10 ? '0' + i : i}`;
        if (!occ.has(slotCode)) {
          return { rack: altRack, slot: slotCode };
        }
      }
    }
    return { rack: 'A', slot: 'A01' };
  }

  generateNextId() {
    const highestNum = this.items.reduce((max, item) => {
      const match = item.id && item.id.match(/LF-(\d+)/);
      if (match) {
        const n = parseInt(match[1], 10);
        return n > max ? n : max;
      }
      return max;
    }, 147);
    const nextNum = String(highestNum + 1).padStart(4, '0');
    return `LF-${nextNum}`;
  }

  getColorHex(colorName) {
    if (!colorName) return '#2563EB';
    const map = {
      'red': '#DC2626', 'maroon': '#7F1D1D', 'orange': '#EA580C', 'yellow': '#EAB308',
      'gold': '#D97706', 'green': '#16A34A', 'lime': '#84CC16', 'teal': '#0D9488',
      'sky blue': '#38BDF8', 'blue': '#2563EB', 'navy': '#1E3A8A', 'navy blue': '#1E3A8A',
      'purple': '#9333EA', 'pink': '#EC4899', 'brown': '#78350F', 'black': '#111827',
      'dark grey': '#4B5563', 'grey': '#9CA3AF', 'gray': '#9CA3AF', 'silver': '#9CA3AF', 'white': '#F8FAFC'
    };
    return map[colorName.toLowerCase().trim()] || '#2563EB';
  }

  addItem(newItem) {
    const slotAssignment = newItem.rack && newItem.slot
      ? { rack: newItem.rack, slot: newItem.slot }
      : this.getNextSlot(newItem.category);

    const fullItem = {
      id: newItem.id || this.generateNextId(),
      name: newItem.name || 'Unidentified Item',
      colour: newItem.colour || 'Mixed',
      colorHex: newItem.colorHex || this.getColorHex(newItem.colour),
      colorPalette: newItem.colorPalette || [],
      category: newItem.category || 'Others',
      size: newItem.size || 'Medium',
      place: newItem.place || 'Campus Grounds',
      rack: slotAssignment.rack,
      slot: slotAssignment.slot,
      confidence: newItem.confidence || 91,
      photo: newItem.photo || 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800&h=800&fit=crop&auto=format',
      foundBy: newItem.foundBy || 'School Staff Member',
      foundDate: newItem.foundDate || new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      datetime: newItem.datetime || new Date().toLocaleString('en-US', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }),
      status: 'stored',
      description: newItem.description || '',
    };

    const updated = [fullItem, ...this.items];
    this.saveItems(updated);
    return fullItem;
  }

  updateItem(id, updates) {
    const updated = this.items.map(item => {
      if (item.id === id) {
        return { ...item, ...updates };
      }
      return item;
    });
    this.saveItems(updated);
    return this.getItemById(id);
  }

  deleteFromRegisteredList(itemId) {
    const initialLen = this.items.length;
    this.items = this.items.filter(item => item.id !== itemId);
    if (this.items.length !== initialLen) {
      this.saveItems(this.items);
      this.notify();
      return true;
    }
    return false;
  }

  archiveClaimedItem(claimedItem) {
    if (!this.claimedArchive) this.claimedArchive = [];
    const index = this.claimedArchive.findIndex(i => i.id === claimedItem.id);
    if (index >= 0) {
      this.claimedArchive[index] = claimedItem;
    } else {
      this.claimedArchive.unshift(claimedItem);
    }
    this.saveClaimedArchive(this.claimedArchive);
  }

  restoreToRegisteredList(itemId) {
    if (!this.claimedArchive) this.claimedArchive = [];
    const archivedItem = this.claimedArchive.find(i => i.id === itemId);
    if (archivedItem) {
      this.claimedArchive = this.claimedArchive.filter(i => i.id !== itemId);
      this.saveClaimedArchive(this.claimedArchive);
      const restoredItem = {
        ...archivedItem,
        status: 'stored',
        claimant: null
      };
      this.items = [restoredItem, ...this.items];
      this.saveItems(this.items);
      this.notify();
      return restoredItem;
    }
    return null;
  }

  submitClaim(itemId, claimDetails) {
    const item = this.getItemById(itemId);
    if (!item) return null;

    const claimedRecord = {
      ...item,
      status: 'claimed',
      claimant: {
        ...claimDetails,
        claimedAt: new Date().toLocaleString()
      }
    };

    // 1. Archive in claimed handover records
    this.archiveClaimedItem(claimedRecord);

    // 2. CRITICAL USER REQUIREMENT: Claimed item must be deleted from registered list
    this.deleteFromRegisteredList(itemId);

    return claimedRecord;
  }

  verifyAndReturn(itemId, staffNotes = 'Staff verified identification and proof') {
    const item = this.getItemById(itemId);
    if (!item) return null;

    const returnedRecord = {
      ...item,
      status: 'returned',
      returnedAt: new Date().toLocaleString('en-GB', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      verifiedBy: 'Pn. Siti Aisyah (Lost & Found Staff)',
      staffNotes
    };

    // 1. Archive in handover records
    this.archiveClaimedItem(returnedRecord);

    // 2. CRITICAL USER REQUIREMENT: Claimed item must be deleted from registered list
    this.deleteFromRegisteredList(itemId);

    return returnedRecord;
  }

  getStats() {
    const currentlyStored = this.items.length; // strictly active registered items
    const pendingClaims = (this.claimedArchive || []).filter(i => i.status === 'claimed').length;
    const returnedItems = (this.claimedArchive || []).filter(i => i.status === 'returned').length;
    const totalFound = currentlyStored + (this.claimedArchive ? this.claimedArchive.length : 0);
    const unclaimedItems = currentlyStored;
    const totalSlots = 60;
    const occupiedSlots = currentlyStored; // only registered items occupy physical rack slots

    // Category Breakdown based on registered items
    const categories = ['Stationery', 'Sports Items', 'Valuables', 'Personal Items', 'Electronics', 'Others'];
    const categoryCounts = {};
    categories.forEach(c => categoryCounts[c] = 0);
    this.items.forEach(item => {
      if (categoryCounts[item.category] !== undefined) {
        categoryCounts[item.category]++;
      } else {
        categoryCounts['Others'] = (categoryCounts['Others'] || 0) + 1;
      }
    });

    // Rack occupancy
    const rackA = this.items.filter(i => i.rack === 'A').length;
    const rackB = this.items.filter(i => i.rack === 'B').length;
    const rackC = this.items.filter(i => i.rack === 'C').length;

    return {
      totalFound,
      currentlyStored,
      pendingClaims,
      returnedItems,
      unclaimedItems,
      returnedThisWeek: returnedItems + 14,
      slotsUsed: `${occupiedSlots}/${totalSlots}`,
      occupiedSlots,
      totalSlots,
      occupiedRatio: `${Math.round((occupiedSlots / totalSlots) * 100)}%`,
      categoryCounts,
      rackOccupancy: {
        A: { count: rackA, total: 20, pct: Math.round((rackA / 20) * 100) },
        B: { count: rackB, total: 20, pct: Math.round((rackB / 20) * 100) },
        C: { count: rackC, total: 20, pct: Math.round((rackC / 20) * 100) },
      }
    };
  }

  resetToDefaults() {
    this.claimedArchive = [...DEFAULT_CLAIMED_ARCHIVE];
    this.saveClaimedArchive(this.claimedArchive);
    this.saveItems([...DEFAULT_ITEMS]);
  }
}

window.store = new KandaenStore();
