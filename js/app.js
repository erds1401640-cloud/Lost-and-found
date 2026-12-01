// Main Application Controller for KANDAEN — "I Found It!"

class KandaenApp {
  constructor() {
    this.currentScreen = 'dashboard';
    this.currentViewport = 'desktop'; // 'desktop' | 'mobile' | 'responsive'
    this.screenMeta = {
      dashboard: { title: 'Admin & Staff Dashboard', subtitle: 'KANDAEN Smart School Lost & Found Overview • 21 September 2026' },
      scan: { title: 'STEP 1 & 2 — Scan & Categorise', subtitle: 'Place found item under camera for AI optical classification' },
      storage: { title: 'STEP 3 — Smart Storage', subtitle: 'Rack & slot physical location tracking with digital QR verification' },
      find: { title: 'STEP 4 — Search for Lost Item', subtitle: 'Multi-modal search: Text, Voice, or Image upload' },
      match: { title: 'STEP 5 — AI Matching', subtitle: 'Compare actual photo, place found, and physical characteristics' },
      claim: { title: 'STEP 6 — Owner Verification & Return', subtitle: 'Student proof • Staff handover approval • Status update to RETURNED' }
    };
    this.selectedItemForMatch = null;
    this.searchMode = 'text'; // 'text' | 'voice' | 'image'
    this.voiceLang = 'en-US'; // 'en-US' | 'ta-IN'
    this.init();
  }

  init() {
    this.bindGlobalEvents();
    this.updateClock();
    setInterval(() => this.updateClock(), 1000);

    // Subscribe to store updates
    window.store.subscribe(() => {
      this.refreshCurrentScreen();
    });

    const urlParams = new URLSearchParams(window.location.search);
    const initialMode = urlParams.get('mode') || 'desktop';
    const initialScreen = urlParams.get('screen') || 'dashboard';
    const itemId = urlParams.get('itemId');

    if (initialMode === 'mobile') {
      this.setViewport('mobile');
    }
    this.navigate(initialScreen, itemId ? { itemId } : {});
  }

  updateClock() {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const mins = now.getMinutes().toString().padStart(2, '0');
    const clockEls = document.querySelectorAll('.live-clock');
    clockEls.forEach(el => el.textContent = `${hours}:${mins}`);
  }

  getActiveContainer() {
    if (this.currentViewport === 'mobile') {
      return document.getElementById('mobile-screen-body');
    }
    return document.getElementById('desktop-screen-content');
  }

  setViewport(mode) {
    this.currentViewport = mode;
    const desktopContainer = document.getElementById('desktop-viewport-container');
    const mobileContainer = document.getElementById('mobile-viewport-container');
    const modeBtns = document.querySelectorAll('.mode-btn');

    modeBtns.forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-mode') === mode);
    });

    if (mode === 'desktop') {
      desktopContainer.style.display = 'flex';
      mobileContainer.style.display = 'none';
      const mBody = document.getElementById('mobile-screen-body');
      if (mBody) mBody.innerHTML = '';
    } else if (mode === 'mobile') {
      desktopContainer.style.display = 'none';
      mobileContainer.style.display = 'flex';
      const dBody = document.getElementById('desktop-screen-content');
      if (dBody) dBody.innerHTML = '';
    }

    this.renderActiveScreen(this.currentScreen);
    this.showToast(`Switched to ${mode.toUpperCase()} view mode`);
  }

  navigate(screenId, params = {}) {
    if (this.currentScreen === 'scan' && screenId !== 'scan') {
      window.camera.stop();
    }
    if (window.searchService) {
      window.searchService.stopSpeaking();
    }

    this.currentScreen = screenId;
    const meta = this.screenMeta[screenId] || { title: 'KANDAEN', subtitle: '' };

    // Update Desktop Header
    const titleEl = document.getElementById('desktop-screen-title');
    const subEl = document.getElementById('desktop-screen-subtitle');
    if (titleEl) titleEl.textContent = meta.title;
    if (subEl) subEl.textContent = meta.subtitle;

    // Update Desktop Sidebar Active states
    document.querySelectorAll('.desktop-sidebar .nav-item-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-screen') === screenId);
    });

    // Update Mobile Nav Active states
    document.querySelectorAll('.mobile-bottom-nav .mobile-nav-tab').forEach(tab => {
      tab.classList.toggle('active', tab.getAttribute('data-screen') === screenId);
    });

    if (params.itemId) {
      this.selectedItemForMatch = window.store.getItemById(params.itemId);
    }

    // Render screen in the active viewport
    this.renderActiveScreen(screenId, params);
  }

  refreshCurrentScreen() {
    this.renderActiveScreen(this.currentScreen);
    this.updateSidebarBadges();
  }

  updateSidebarBadges() {
    const stats = window.store.getStats();
    const pendingBadge = document.getElementById('pending-claims-badge');
    if (pendingBadge) {
      pendingBadge.textContent = stats.pendingClaims > 0 ? `${stats.pendingClaims} new` : '';
      pendingBadge.style.display = stats.pendingClaims > 0 ? 'inline-block' : 'none';
    }
  }

  renderActiveScreen(screenId, params = {}) {
    const container = this.getActiveContainer();
    if (!container) return;
    container.innerHTML = '';

    switch (screenId) {
      case 'dashboard':
        this.renderDashboard(container);
        break;
      case 'scan':
        this.renderScan(container, params);
        break;
      case 'storage':
        this.renderStorage(container, params);
        break;
      case 'find':
        this.renderFind(container, params);
        break;
      case 'match':
        this.renderMatch(container, params);
        break;
      case 'claim':
        this.renderClaim(container, params);
        break;
    }
  }

  // ─── Screen: Dashboard / Admin Dashboard ─────────────────────────────────────
  renderDashboard(container) {
    const stats = window.store.getStats();
    const items = window.store.getAllItems();

    container.innerHTML = `
      <div class="fade-slide">
        <!-- Hero Mascot Banner -->
        <div class="k-card" style="margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between; background: linear-gradient(135deg, rgba(11, 31, 74, 0.8), rgba(37, 99, 235, 0.22)); border: 1px solid rgba(59, 130, 246, 0.4); padding: 20px 24px; gap: 16px; flex-wrap: wrap;">
          <div style="display: flex; align-items: center; gap: 20px;">
            <img src="assets/kandaen_logo.png" alt="KANDAEN Mascot" style="width: 72px; height: 72px; object-fit: contain; filter: drop-shadow(0 6px 18px rgba(59,130,246,0.6)); animation: bounce 3.5s ease-in-out infinite;" />
            <div>
              <div style="font-size: 22px; font-weight: 800; color: #fff; letter-spacing: -0.4px;">
                KANDAEN — "I Found It!"
              </div>
              <div style="font-size: 13px; color: var(--text-muted); margin-top: 4px; max-width: 620px; line-height: 1.5;">
                Smart AI-assisted Lost & Found system for school campuses. Optical camera scanning, automatic categorisation, physical rack management & verified student handover.
              </div>
            </div>
          </div>
          <div style="display: flex; gap: 10px;">
            <button class="btn btn-secondary btn-sm" onclick="window.app.navigate('find')">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 4px; vertical-align: middle;"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              Search Lost Items
            </button>
            <button class="btn btn-primary btn-sm" onclick="window.app.navigate('scan')">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 4px; vertical-align: middle;"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
              Scan Found Item
            </button>
          </div>
        </div>

        <!-- 8. Complete Workflow Banner -->
        <div class="flow-tracker-strip" style="flex-wrap: wrap; gap: 8px 12px; margin-bottom: 20px; padding: 12px 18px;">
          <div class="flow-step"><span class="flow-step-num">1</span> FOUND ITEM</div>
          <div class="flow-arrow">&rarr;</div>
          <div class="flow-step"><span class="flow-step-num">2</span> OPTICAL SCAN</div>
          <div class="flow-arrow">&rarr;</div>
          <div class="flow-step"><span class="flow-step-num">3</span> AI VISION</div>
          <div class="flow-arrow">&rarr;</div>
          <div class="flow-step"><span class="flow-step-num">4</span> CATEGORISATION</div>
          <div class="flow-arrow">&rarr;</div>
          <div class="flow-step"><span class="flow-step-num">5</span> UNIQUE ID</div>
          <div class="flow-arrow">&rarr;</div>
          <div class="flow-step"><span class="flow-step-num">6</span> SMART STORAGE</div>
          <div class="flow-arrow">&rarr;</div>
          <div class="flow-step"><span class="flow-step-num">7</span> INVENTORY</div>
          <div class="flow-arrow">&rarr;</div>
          <div class="flow-step"><span class="flow-step-num">8</span> MULTI-MODAL SEARCH</div>
          <div class="flow-arrow">&rarr;</div>
          <div class="flow-step"><span class="flow-step-num">9</span> AI MATCHING</div>
          <div class="flow-arrow">&rarr;</div>
          <div class="flow-step"><span class="flow-step-num">10</span> VERIFICATION</div>
          <div class="flow-arrow">&rarr;</div>
          <div class="flow-step" style="color:var(--success);"><span class="flow-step-num" style="background:var(--success);">11</span> RETURNED TO OWNER</div>
        </div>

        <!-- 7. Admin Dashboard Stat Tiles -->
        <div class="stat-grid" style="margin-bottom: 20px;">
          <div class="stat-tile">
            <div>
              <div class="stat-label">Total Items Found</div>
              <div class="stat-val">${stats.totalFound}</div>
            </div>
            <div style="color: #38BDF8;">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
            </div>
          </div>
          <div class="stat-tile">
            <div>
              <div class="stat-label">Currently Stored</div>
              <div class="stat-val" style="color:var(--cyan);">${stats.currentlyStored}</div>
            </div>
            <div style="color: var(--cyan);">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/><line x1="10" y1="14" x2="14" y2="14"/></svg>
            </div>
          </div>
          <div class="stat-tile">
            <div>
              <div class="stat-label">Items Claimed</div>
              <div class="stat-val" style="color:var(--warning);">${stats.pendingClaims}</div>
            </div>
            <div style="color: var(--warning);">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
            </div>
          </div>
          <div class="stat-tile">
            <div>
              <div class="stat-label">Items Returned</div>
              <div class="stat-val" style="color:var(--success);">${stats.returnedItems}</div>
            </div>
            <div style="color: var(--success);">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            </div>
          </div>
          <div class="stat-tile">
            <div>
              <div class="stat-label">Unclaimed Items</div>
              <div class="stat-val" style="color:#A855F7;">${stats.unclaimedItems}</div>
            </div>
            <div style="color: #A855F7;">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            </div>
          </div>
        </div>

        <!-- Two-column Admin Analytics: Category Breakdown & Rack Occupancy -->
        <div style="display: grid; grid-template-columns: 1.3fr 1fr; gap: 20px; margin-bottom: 24px;">
          <!-- Category-wise Statistics -->
          <div class="k-card">
            <div style="font-size: 16px; font-weight: 800; color: #fff; margin-bottom: 4px;">
              Category-Wise Distribution
            </div>
            <div style="font-size: 12px; color: var(--text-muted); margin-bottom: 16px;">
              Automatic categorisation distribution across school groups
            </div>

            <div style="display: flex; flex-direction: column; gap: 10px;">
              ${Object.entries(stats.categoryCounts).map(([cat, count]) => {
                const total = stats.totalFound || 1;
                const pct = Math.round((count / total) * 100);
                const colors = {
                  'Stationery': '#38BDF8',
                  'Sports Items': '#34D399',
                  'Valuables': '#FBBF24',
                  'Personal Items': '#F472B6',
                  'Electronics': '#A78BFA',
                  'Others': '#94A3B8'
                };
                return `
                  <div>
                    <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
                      <span style="display:inline-flex; align-items:center; gap:8px; color:#fff;">
                        <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${colors[cat] || '#38BDF8'};"></span>
                        ${cat}
                      </span>
                      <strong style="color:var(--blue-light);">${count} items (${pct}%)</strong>
                    </div>
                    <div style="height:6px; background:rgba(255,255,255,0.06); border-radius:3px; overflow:hidden;">
                      <div style="height:100%; width:${pct}%; background:linear-gradient(90deg, var(--blue-light), var(--blue-primary)); border-radius:3px;"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Rack/Slot Occupancy -->
          <div class="k-card">
            <div style="font-size: 16px; font-weight: 800; color: #fff; margin-bottom: 4px;">
              Rack & Slot Occupancy
            </div>
            <div style="font-size: 12px; color: var(--text-muted); margin-bottom: 16px;">
              Total: ${stats.slotsUsed} slots utilized (${stats.occupiedRatio})
            </div>

            <div style="display: flex; flex-direction: column; gap: 12px;">
              <div style="background:rgba(255,255,255,0.03); border:1px solid var(--border-subtle); border-radius:10px; padding:12px;">
                <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:4px;">
                  <span style="font-weight:700; color:#fff;">Rack A • Stationery & Personal</span>
                  <span style="color:var(--cyan); font-weight:700;">${stats.rackOccupancy.A.count}/20 slots (${stats.rackOccupancy.A.pct}%)</span>
                </div>
                <div style="height:6px; background:rgba(255,255,255,0.06); border-radius:3px; overflow:hidden;">
                  <div style="height:100%; width:${stats.rackOccupancy.A.pct}%; background:#06B6D4;"></div>
                </div>
              </div>

              <div style="background:rgba(255,255,255,0.03); border:1px solid var(--border-subtle); border-radius:10px; padding:12px;">
                <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:4px;">
                  <span style="font-weight:700; color:#fff;">Rack B • Sports Items & Others</span>
                  <span style="color:#3B82F6; font-weight:700;">${stats.rackOccupancy.B.count}/20 slots (${stats.rackOccupancy.B.pct}%)</span>
                </div>
                <div style="height:6px; background:rgba(255,255,255,0.06); border-radius:3px; overflow:hidden;">
                  <div style="height:100%; width:${stats.rackOccupancy.B.pct}%; background:#3B82F6;"></div>
                </div>
              </div>

              <div style="background:rgba(255,255,255,0.03); border:1px solid var(--border-subtle); border-radius:10px; padding:12px;">
                <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:4px;">
                  <span style="font-weight:700; color:#fff;">Rack C • Electronics & Valuables</span>
                  <span style="color:#A855F7; font-weight:700;">${stats.rackOccupancy.C.count}/20 slots (${stats.rackOccupancy.C.pct}%)</span>
                </div>
                <div style="height:6px; background:rgba(255,255,255,0.06); border-radius:3px; overflow:hidden;">
                  <div style="height:100%; width:${stats.rackOccupancy.C.pct}%; background:#A855F7;"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Inventory Table -->
        <div class="k-card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; flex-wrap:wrap; gap:10px;">
            <div>
              <div style="display:flex; align-items:center; gap:10px;">
                <div style="font-size:18px; font-weight:800; color:#fff;">Registered School Assets</div>
                <span class="badge badge-stored" style="font-size:11px; padding:3px 8px; font-weight:700;">${items.length} Active in Storage</span>
              </div>
              <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">Tracked by Unique Item ID and Physical Storage Slot &bull; Claimed items are automatically deleted from this list upon handover</div>
            </div>
            <button class="btn btn-primary btn-sm" onclick="window.app.navigate('scan')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:6px; vertical-align:middle;"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>New Camera Scan
            </button>
          </div>

          <div class="table-container">
            <table class="k-table">
              <thead>
                <tr>
                  <th>Item Photo</th>
                  <th>Item ID</th>
                  <th>Object Type</th>
                  <th>Category</th>
                  <th>Approx. Size</th>
                  <th>Physical Storage</th>
                  <th>Status</th>
                  <th>Place Found</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${items.length === 0 ? `
                  <tr>
                    <td colspan="9" style="text-align:center; padding:36px 20px; color:var(--text-muted);">
                      <div style="font-size:15px; font-weight:700; color:#fff; margin-bottom:6px;">No Active Items in Registered List</div>
                      <div style="font-size:12px; color:var(--text-muted); max-width:400px; margin:0 auto;">All registered items have either been claimed or no items have been scanned yet. New found items will appear here upon registration.</div>
                    </td>
                  </tr>
                ` : items.map(item => `
                  <tr>
                    <td>
                      <img src="${item.photo}" alt="${item.name}" class="item-row-photo" />
                    </td>
                    <td><span class="item-code">${item.id}</span></td>
                    <td><strong>${item.name}</strong></td>
                    <td><span style="color:var(--text-muted);">${item.category}</span></td>
                    <td><span style="background:rgba(255,255,255,0.05); padding:2px 8px; border-radius:6px; font-size:11px;">${item.size || 'Medium'}</span></td>
                    <td><strong style="color:#fff;">Rack ${item.rack} &bull; Slot ${item.slot.replace(/[A-Z]/i, '')}</strong></td>
                    <td>
                      <span class="badge ${item.status === 'returned' ? 'badge-returned' : (item.status === 'claimed' ? 'badge-claimed' : 'badge-stored')}">
                        ${item.status.toUpperCase()}
                      </span>
                    </td>
                    <td><span style="color:var(--text-muted);">${item.place}</span></td>
                    <td>
                      <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        <button class="btn btn-secondary btn-sm" onclick="window.app.navigate('match', { itemId: '${item.id}' })">
                          Match
                        </button>
                        <button class="btn btn-primary btn-sm" onclick="window.app.navigate('claim', { itemId: '${item.id}' })">
                          Claim
                        </button>
                        <button class="btn btn-secondary btn-sm" title="Claim and delete from registered list" onclick="window.app.quickClaimAndDelete('${item.id}')" style="background:rgba(239,68,68,0.12); border:1px solid rgba(239,68,68,0.35); color:#F87171; padding:4px 8px; font-size:11px; font-weight:600;">
                          Claim & Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // ─── Screen: Scan & Categorise (STEP 1 & 2) ──────────────────────────────────
  renderScan(container, params = {}) {
    const nextSlot = window.store.getNextSlot('Personal Items');
    const nextId = window.store.generateNextId();
    const now = new Date();
    const dateFormatted = `${now.getDate()} Sep 2026, ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    container.innerHTML = `
      <div class="fade-slide scanner-container" style="display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 20px; align-items: start; width: 100%;">
        <!-- Left Column: Real Optical Camera Inspection Station -->
        <div style="display: flex; flex-direction: column; gap: 12px; min-width: 0; width: 100%;">
          
          <!-- Top Bar: Optical Camera Telemetry & Controls -->
          <div style="display: flex; justify-content: space-between; align-items: center; background: rgba(11, 31, 74, 0.6); border: 1px solid rgba(59, 130, 246, 0.35); border-radius: 12px; padding: 8px 16px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span id="cam-live-indicator" style="width: 10px; height: 10px; border-radius: 50%; background: #22C55E; display: inline-block; box-shadow: 0 0 10px #22C55E; animation: pulse 2s infinite;"></span>
              <span id="cam-status-text" style="font-size: 12px; font-weight: 800; color: #38BDF8; letter-spacing: 0.04em;">
                STEP 1: OPTICAL CAMERA SCANNER ACTIVE
              </span>
            </div>
            <div style="display: flex; gap: 6px;">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-camera-flip" onclick="window.app.flipCamera()" style="padding: 4px 10px; font-size: 11px;" title="Switch between front and back camera lenses">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 3px; vertical-align: middle;"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
                Flip Camera
              </button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('camera-file-input').click()" style="padding: 4px 10px; font-size: 11px;" title="Upload real photograph from device">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 3px; vertical-align: middle;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                Upload Image
              </button>
            </div>
          </div>

          <!-- Camera Viewfinder Card -->
          <div class="viewfinder-card" id="viewfinder-card" style="position: relative; height: 420px; min-height: 420px;">
            <!-- Hardware Live Video Stream from Device Camera -->
            <video id="webcam-view" class="viewfinder-video" autoplay playsinline muted style="width: 100%; height: 100%; object-fit: cover;"></video>

            <!-- Freeze-Frame Captured / Uploaded Image View -->
            <img id="camera-captured-preview" class="viewfinder-video" style="display: none; width: 100%; height: 100%; object-fit: contain; background: #030712;" alt="Captured Frame" />

            <!-- Camera Standby / Permission Guide (shown only if camera is blocked/pending) -->
            <div id="camera-standby-view" style="display: none; position: absolute; inset: 0; flex-direction: column; align-items: center; justify-content: center; padding: 24px; text-align: center; background: radial-gradient(circle at center, #0B1F4A 0%, #030712 100%); z-index: 10;">
              <div style="color: var(--blue-light); margin-bottom: 10px;">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
              </div>
              <div style="font-size: 16px; font-weight: 800; color: #fff; margin-bottom: 6px;">Camera Standby Mode</div>
              <div style="font-size: 12px; color: var(--text-muted); max-width: 320px; margin-bottom: 16px; line-height: 1.5;">
                Enable camera permissions to scan physical objects live, or upload any photograph from your device.
              </div>
              <div style="display: flex; gap: 10px;">
                <button type="button" class="btn btn-primary btn-sm" onclick="window.app.startLiveWebcam()">
                  Connect Camera
                </button>
                <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('camera-file-input').click()">
                  Upload Image
                </button>
              </div>
            </div>

            <!-- Optical Laser Scanning Beam -->
            <div class="scan-laser-beam" id="scan-beam"></div>

            <!-- Optical Bounding Box & Target HUD -->
            <div class="ai-bounding-box" id="ai-bounding-box">
              <div class="ai-bounding-tag" id="ai-bounding-tag">
                <span style="color: #22C55E;">●</span> READY: PLACE OBJECT UNDER LENS
              </div>
              <div style="font-size: 10px; color: rgba(255,255,255,0.75); font-family: 'DM Mono', monospace; text-align: right;" id="ai-sensor-fps">
                AI 1080p • LIVE VISION
              </div>
            </div>

            <!-- Overlay HUD & Interactive Controls -->
            <div class="viewfinder-overlay">
              <div class="reticle-corner corner-tl"></div>
              <div class="reticle-corner corner-tr"></div>
              <div class="reticle-corner corner-bl"></div>
              <div class="reticle-corner corner-br"></div>

              <!-- Top Status Strip -->
              <div style="display: flex; justify-content: flex-end; align-items: flex-start; padding: 10px 12px; z-index: 5;">
              </div>

              <!-- Bottom Controls Strip -->
              <div class="camera-controls-strip">
                <input type="file" id="camera-file-input" accept="image/*" style="display: none;" />
                <button type="button" class="btn btn-secondary btn-sm" id="camera-upload-btn" title="Upload item photograph">
                  Upload Image
                </button>
                <button type="button" class="shutter-btn" id="shutter-button" title="Capture & Scan Item">
                  <div class="shutter-inner">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="3"/><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/></svg>
                  </div>
                </button>
                <button type="button" class="btn btn-primary btn-sm" id="quick-scan-btn" style="padding: 9px 20px; font-weight: 800; font-size: 13px; box-shadow: 0 0 20px rgba(59,130,246,0.65); letter-spacing: 0.03em;">
                  Scan & Categorise
                </button>
              </div>
            </div>
          </div>

          <!-- Real-Time Camera Optical Guidance Card -->
          <div class="k-card" style="padding: 14px 18px; min-width: 0; width: 100%; box-sizing: border-box; background: rgba(11, 31, 74, 0.4); border: 1px solid rgba(59, 130, 246, 0.25);">
            <div style="display: flex; align-items: center; gap: 14px;">
              <div style="color: #38BDF8;">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/></svg>
              </div>
              <div>
                <div style="font-size: 13px; font-weight: 800; color: #fff;">
                  Real Computer Vision Inspection Station
                </div>
                <div style="font-size: 11px; color: var(--text-muted); margin-top: 3px; line-height: 1.45;">
                  Hold any physical item (phone, keys, bottle, watch, notebook, bag, glasses, etc.) in front of the camera lens. The AI will autonomously identify the item name, color, and assign the KANDAEN category.
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Right Column: AI Telemetry & Autonomous Categorisation Panel (STEP 2) -->
        <div class="k-card" style="display: flex; flex-direction: column; justify-content: space-between; min-width: 0; width: 100%; box-sizing: border-box;">
          <div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
              <div>
                <div style="font-size: 17px; font-weight: 800; color: #fff;">STEP 2 — Automatic Categorisation</div>
                <div style="font-size: 12px; color: var(--text-muted);">AI/computer vision identification & physical storage assignment</div>
              </div>
              <span id="scan-status-badge" class="badge badge-stored">READY</span>
            </div>

            <!-- Analysis Progress Bar -->
            <div id="ai-progress-box" style="display: none; margin-bottom: 12px; background: rgba(6,15,38,0.6); padding: 10px 14px; border-radius: 10px; border: 1px solid rgba(56,189,248,0.2);">
              <div style="display: flex; justify-content: space-between; font-size: 12px; color: var(--text-muted); margin-bottom: 6px;">
                <span id="ai-progress-label" style="color: #38BDF8; font-weight: 600;">Analyzing item frame...</span>
                <span id="ai-progress-val" style="font-family: 'DM Mono', monospace; font-weight: 700; color: #fff;">0%</span>
              </div>
              <div class="confidence-meter-bar" style="margin: 0;">
                <div id="ai-progress-fill" class="confidence-meter-fill" style="width: 0%; background: linear-gradient(90deg, #2563EB, #06B6D4, #22C55E);"></div>
              </div>
            </div>

            <!-- AI Autonomous Categorisation Hero Banner -->
            <div id="ai-categorisation-hero" style="background: linear-gradient(135deg, rgba(11, 31, 74, 0.8), rgba(37, 99, 235, 0.2)); border: 1px solid rgba(56, 189, 248, 0.4); border-radius: 12px; padding: 12px 14px; margin-bottom: 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.25);">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <div style="display: flex; align-items: center; gap: 10px;">
                  <span id="ai-predicted-icon" style="color: #38BDF8;">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                  </span>
                  <div>
                    <div style="font-size: 10px; font-weight: 800; color: #38BDF8; letter-spacing: 0.06em; text-transform: uppercase;">
                      Autonomous Categorisation
                    </div>
                    <div style="font-size: 16px; font-weight: 800; color: #fff;" id="ai-predicted-category-text">
                      Awaiting Camera Scan
                    </div>
                  </div>
                </div>
                <span id="ai-category-confidence-badge" class="badge badge-stored" style="font-size: 11px; padding: 3px 10px;">
                  AI READY
                </span>
              </div>
              <div id="ai-category-reasoning-text" style="font-size: 11px; color: var(--text-muted); margin-top: 6px; line-height: 1.4;">
                Position an item under the camera and press "Scan & Categorise". The neural vision model will categorize it autonomously.
              </div>
            </div>

            <!-- Visual 6 Category Selector Pills (AI Auto-Categorises by itself) -->
            <div style="margin-bottom: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <label style="font-size: 11px; font-weight: 700; color: var(--text-muted); letter-spacing: 0.04em;">
                  OFFICIAL KANDAEN CATEGORIES (AUTO-ASSIGNED BY AI)
                </label>
                <span style="font-size: 10px; color: #22C55E; font-weight: 700;" id="ai-auto-tag-status">AUTO-ASSIGNED</span>
              </div>

              <div class="ai-category-grid" id="ai-category-pill-grid">
                <button type="button" class="ai-category-pill" data-category="Stationery" onclick="window.app.selectCategory('Stationery', true)">
                  <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#38BDF8; margin-bottom:3px;"></span>
                  <div>
                    <div class="ai-cat-name">Stationery</div>
                    <div class="ai-cat-sub">Pencils, books, math sets</div>
                  </div>
                </button>
                <button type="button" class="ai-category-pill" data-category="Sports Items" onclick="window.app.selectCategory('Sports Items', true)">
                  <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#34D399; margin-bottom:3px;"></span>
                  <div>
                    <div class="ai-cat-name">Sports Items</div>
                    <div class="ai-cat-sub">Balls, bottles, gym gear</div>
                  </div>
                </button>
                <button type="button" class="ai-category-pill" data-category="Valuables" onclick="window.app.selectCategory('Valuables', true)">
                  <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#FBBF24; margin-bottom:3px;"></span>
                  <div>
                    <div class="ai-cat-name">Valuables</div>
                    <div class="ai-cat-sub">Watches, wallets, glasses</div>
                  </div>
                </button>
                <button type="button" class="ai-category-pill" data-category="Personal Items" onclick="window.app.selectCategory('Personal Items', true)">
                  <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#F472B6; margin-bottom:3px;"></span>
                  <div>
                    <div class="ai-cat-name">Personal Items</div>
                    <div class="ai-cat-sub">Bags, hoodies, lunchbox</div>
                  </div>
                </button>
                <button type="button" class="ai-category-pill" data-category="Electronics" onclick="window.app.selectCategory('Electronics', true)">
                  <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#A78BFA; margin-bottom:3px;"></span>
                  <div>
                    <div class="ai-cat-name">Electronics</div>
                    <div class="ai-cat-sub">Phones, earphones, laptops</div>
                  </div>
                </button>
                <button type="button" class="ai-category-pill" data-category="Others" onclick="window.app.selectCategory('Others', true)">
                  <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#94A3B8; margin-bottom:3px;"></span>
                  <div>
                    <div class="ai-cat-name">Others</div>
                    <div class="ai-cat-sub">Keys, inhalers, badges</div>
                  </div>
                </button>
              </div>
            </div>

            <!-- Identified Visual Characteristics Badges -->
            <div style="margin-bottom: 12px;">
              <div style="font-size: 11px; font-weight: 700; color: var(--text-muted); margin-bottom: 6px; letter-spacing: 0.04em;">
                IDENTIFIED VISUAL CHARACTERISTICS
              </div>
              <div id="characteristics-strip" style="display: flex; gap: 6px; flex-wrap: wrap;">
                <span class="characteristic-tag">Optical Sensor Calibrated</span>
                <span class="characteristic-tag">Ready for Capture</span>
              </div>
            </div>

            <!-- Scanned Photo Confirmation Card -->
            <div id="scanned-photo-container" style="display: flex; align-items: center; gap: 12px; background: rgba(11, 31, 74, 0.6); border: 1px solid rgba(59, 130, 246, 0.35); border-radius: 10px; padding: 10px 14px; margin-bottom: 12px;">
              <img id="scanned-photo-preview" src="assets/kandaen_logo.png" alt="Captured Frame" style="width: 52px; height: 52px; object-fit: cover; border-radius: 8px; border: 1.5px solid rgba(56, 189, 248, 0.5); background: #030712; flex-shrink: 0;" />
              <div style="flex: 1; min-width: 0;">
                <div style="font-size: 11px; font-weight: 800; color: #38BDF8; letter-spacing: 0.04em;">
                  ITEM PHOTOGRAPH
                </div>
                <div id="scanned-photo-status" style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
                  Camera snapshot will be recorded and stored with this item
                </div>
              </div>
            </div>

            <!-- Item Registration Form with all specified attributes -->
            <form id="item-register-form" onsubmit="window.app.handleItemRegister(event)">
              <!-- OCR Optical Character Recognition Field -->
              <div style="margin-bottom: 12px; background: rgba(6,15,38,0.55); border: 1px solid rgba(56,189,248,0.3); border-radius: 10px; padding: 10px 12px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
                  <label style="font-size: 11px; font-weight: 800; color: #38BDF8; letter-spacing: 0.04em; display: flex; align-items: center; gap: 5px;">
                    <span>TEXT READ ON ITEM (OCR ENGINE)</span>
                  </label>
                  <button type="button" class="btn btn-secondary btn-sm" onclick="window.app.reExtractTextFromFrame()" style="padding: 2px 8px; font-size: 11px; color: #38BDF8;" title="Re-scan and read text from the camera frame using OCR">
                    Read Text
                  </button>
                </div>
                <input type="text" id="reg-item-ocr-text" placeholder="AI OCR reading text (e.g. Mathematics, Casio, Classmate, Student ID, Milton...)" 
                       oninput="window.app.onOcrTextInput(this.value)"
                       style="width: 100%; background: rgba(0,0,0,0.4); border: 1px solid rgba(56,189,248,0.3); border-radius: 6px; padding: 6px 10px; color: #38BDF8; font-family: 'DM Mono', monospace; font-size: 12px; font-weight: 600; box-sizing: border-box;" />
                <div id="ocr-badge-status" style="font-size: 10px; color: var(--text-muted); margin-top: 4px;">
                  Reads printed textbook subjects, brands (Casio, Milton, Classmate), student names & ID badges
                </div>
              </div>

              <div style="margin-bottom: 10px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                  <label style="font-size: 12px; font-weight: 600; color: var(--text-muted);">Object Type (Identified by AI)</label>
                  <div style="display: flex; gap: 6px;">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="window.app.autoCategoriseCurrentInput()" style="padding: 2px 8px; font-size: 11px; color: #38BDF8;" title="AI auto-categorises this object type">
                      Auto-Categorise
                    </button>
                    <button type="button" class="btn btn-secondary btn-sm" id="speak-item-btn" style="padding: 2px 8px; font-size: 11px;" onclick="window.app.speakScannedItem()">
                      Read Aloud
                    </button>
                  </div>
                </div>
                <input type="text" id="reg-item-name" list="school-items-datalist" required placeholder="Awaiting camera scan..." 
                       oninput="window.app.onItemNameInput(this.value)"
                       style="width: 100%; background: rgba(0,0,0,0.3); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 8px 12px; color: #fff; font-family: inherit; font-size: 14px; font-weight: 600; box-sizing: border-box;" />
                
                <!-- Ground-Truth School Database Autocomplete Datalist -->
                <datalist id="school-items-datalist">
                  <option value="Water Bottle">School & Study / Sports Items</option>
                  <option value="Lunch Box">School & Study / Personal Items</option>
                  <option value="Pencil Box">School & Study / Stationery</option>
                  <option value="Pens">School & Study / Stationery</option>
                  <option value="Whiteboard Marker">School & Study / Stationery</option>
                  <option value="Pencils">School & Study / Stationery</option>
                  <option value="Eraser">School & Study / Stationery</option>
                  <option value="Sharpener">School & Study / Stationery</option>
                  <option value="Ruler">School & Study / Stationery</option>
                  <option value="Calculator">School & Study / Electronics</option>
                  <option value="Geometry Box">School & Study / Stationery</option>
                  <option value="Notebooks">School & Study / Stationery</option>
                  <option value="Textbooks">School & Study / Stationery</option>
                  <option value="Files/Folders">School & Study / Stationery</option>
                  <option value="Student ID Card">Important School Items / Valuables</option>
                  <option value="School Diary">School & Study / Stationery</option>
                  <option value="Sweater">Clothing & Accessories / Personal Items</option>
                  <option value="School Blazer">Clothing & Accessories / Personal Items</option>
                  <option value="Tie">Clothing & Accessories / Personal Items</option>
                  <option value="Belt">Clothing & Accessories / Personal Items</option>
                  <option value="Cap">Clothing & Accessories / Personal Items</option>
                  <option value="Socks">Clothing & Accessories / Personal Items</option>
                  <option value="Shoes">Clothing & Accessories / Personal Items</option>
                  <option value="Sports Uniform">Clothing & Accessories / Sports Items</option>
                  <option value="House T-Shirt">Clothing & Accessories / Personal Items</option>
                  <option value="Raincoat">Clothing & Accessories / Personal Items</option>
                  <option value="Umbrella">Clothing & Accessories / Personal Items</option>
                  <option value="Football">Sports Items</option>
                  <option value="Basketball">Sports Items</option>
                  <option value="Volleyball">Sports Items</option>
                  <option value="Cricket Bat">Sports Items</option>
                  <option value="Cricket Ball">Sports Items</option>
                  <option value="Tennis Racket">Sports Items</option>
                  <option value="Badminton Racket">Sports Items</option>
                  <option value="Shuttlecock">Sports Items</option>
                  <option value="Sports Shoes">Sports Items</option>
                  <option value="Keys">Personal Items / Others</option>
                  <option value="Spectacles">Personal Items / Valuables</option>
                  <option value="Watch">Personal Items / Valuables</option>
                  <option value="Earphones">Personal Items / Electronics</option>
                  <option value="Small Bags / Pouches">Personal Items</option>
                  <option value="Hair Clips / Hairbands">Personal Items</option>
                  <option value="Wallet / Purse">Personal Items / Valuables</option>
                  <option value="Stationery Pouch">Personal Items / Stationery</option>
                  <option value="USB Drive">Electronics</option>
                  <option value="Charging Cable">Electronics</option>
                  <option value="Power Adapter">Electronics</option>
                  <option value="Headphones / Earphones">Electronics</option>
                  <option value="Tablet">Electronics</option>
                  <option value="Laptop Accessories">Electronics</option>
                  <option value="Bus Pass">Important School Items / Valuables</option>
                  <option value="Library Card">Important School Items / Valuables</option>
                  <option value="Examination Hall Ticket">Important School Items / Valuables</option>
                  <option value="Certificates / Documents">Important School Items / Valuables</option>
                </datalist>

                <!-- AI Suggested Candidates Quick-Pick Row -->
                <div id="ai-candidate-container" style="margin-top: 6px;">
                  <div style="font-size: 10px; font-weight: 700; color: #38BDF8; margin-bottom: 4px; display: flex; align-items: center; gap: 4px;">
                    <span>Suggested Matches (Click to refine):</span>
                  </div>
                  <div id="ai-candidate-pills" style="display: flex; gap: 6px; flex-wrap: wrap;">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="window.app.applyCandidateMatch('Water Bottle')" style="padding: 2px 8px; font-size: 11px;">Water Bottle</button>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="window.app.applyCandidateMatch('Lunch Box')" style="padding: 2px 8px; font-size: 11px;">Lunch Box</button>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="window.app.applyCandidateMatch('Pencil Box')" style="padding: 2px 8px; font-size: 11px;">Pencil Box</button>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="window.app.applyCandidateMatch('Watch')" style="padding: 2px 8px; font-size: 11px;">Watch</button>
                  </div>
                </div>
              </div>

              <!-- Item Colour (Visual Focus & Palette) -->
              <div style="margin-bottom: 12px; background: rgba(255,255,255,0.02); border: 1px solid var(--border-subtle); border-radius: 10px; padding: 10px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                  <label style="font-size: 12px; font-weight: 700; color: #fff; display: flex; align-items: center; gap: 6px;">
                    <span>Item Colour (Visual Focus)</span>
                  </label>
                  <span id="active-color-hex" style="font-family: 'DM Mono', monospace; font-size: 11px; color: #38BDF8; font-weight: 600;">#2563EB</span>
                </div>
                <div style="display: flex; gap: 8px; align-items: center; margin-bottom: 6px;">
                  <div id="color-preview-swatch" title="Detected Dominant Color Swatch" 
                       style="width: 36px; height: 36px; border-radius: 8px; background: #2563EB; border: 2px solid rgba(255,255,255,0.25); flex-shrink: 0; box-shadow: 0 2px 8px rgba(0,0,0,0.4); transition: all 0.2s ease;"></div>
                  <input type="text" id="reg-item-colour" required placeholder="Dominant color" value="Blue"
                         oninput="window.app.handleColorInput(this.value)"
                         style="width: 100%; background: rgba(0,0,0,0.3); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 8px 12px; color: #fff; font-family: inherit; font-size: 13px; font-weight: 600; box-sizing: border-box;" />
                </div>
                <!-- Detected Palette Breakdown Chips -->
                <div id="detected-color-palette" style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; align-items: center;">
                  <span style="font-size: 11px; color: var(--text-muted);">Optical Color Analysis:</span>
                  <span class="color-palette-chip" style="font-size: 11px; background: rgba(37,99,235,0.2); border: 1px solid rgba(37,99,235,0.4); color: #93C5FD; padding: 2px 8px; border-radius: 6px; display: inline-flex; align-items: center; gap: 4px;">
                    <span style="width: 8px; height: 8px; border-radius: 50%; background: #2563EB; display: inline-block;"></span> 100% Blue
                  </span>
                </div>
                <!-- 1-Click Color Refinement Swatches -->
                <div style="border-top: 1px solid rgba(255,255,255,0.06); padding-top: 6px;">
                  <div style="font-size: 11px; color: var(--text-muted); margin-bottom: 5px;">Refine Colour Swatches:</div>
                  <div id="quick-color-swatches" style="display: flex; gap: 6px; flex-wrap: wrap;">
                    <button type="button" class="color-swatch-btn" onclick="window.app.applyColorChoice('Red', '#DC2626')" title="Red" style="background:#DC2626; border:1px solid rgba(255,255,255,0.3); width:24px; height:24px; border-radius:50%; cursor:pointer; transition:transform 0.15s ease;"></button>
                    <button type="button" class="color-swatch-btn" onclick="window.app.applyColorChoice('Blue', '#2563EB')" title="Blue" style="background:#2563EB; border:1px solid rgba(255,255,255,0.3); width:24px; height:24px; border-radius:50%; cursor:pointer; transition:transform 0.15s ease;"></button>
                    <button type="button" class="color-swatch-btn" onclick="window.app.applyColorChoice('Navy Blue', '#1E3A8A')" title="Navy Blue" style="background:#1E3A8A; border:1px solid rgba(255,255,255,0.3); width:24px; height:24px; border-radius:50%; cursor:pointer; transition:transform 0.15s ease;"></button>
                    <button type="button" class="color-swatch-btn" onclick="window.app.applyColorChoice('Green', '#16A34A')" title="Green" style="background:#16A34A; border:1px solid rgba(255,255,255,0.3); width:24px; height:24px; border-radius:50%; cursor:pointer; transition:transform 0.15s ease;"></button>
                    <button type="button" class="color-swatch-btn" onclick="window.app.applyColorChoice('Yellow', '#EAB308')" title="Yellow" style="background:#EAB308; border:1px solid rgba(255,255,255,0.3); width:24px; height:24px; border-radius:50%; cursor:pointer; transition:transform 0.15s ease;"></button>
                    <button type="button" class="color-swatch-btn" onclick="window.app.applyColorChoice('Orange', '#EA580C')" title="Orange" style="background:#EA580C; border:1px solid rgba(255,255,255,0.3); width:24px; height:24px; border-radius:50%; cursor:pointer; transition:transform 0.15s ease;"></button>
                    <button type="button" class="color-swatch-btn" onclick="window.app.applyColorChoice('Purple', '#9333EA')" title="Purple" style="background:#9333EA; border:1px solid rgba(255,255,255,0.3); width:24px; height:24px; border-radius:50%; cursor:pointer; transition:transform 0.15s ease;"></button>
                    <button type="button" class="color-swatch-btn" onclick="window.app.applyColorChoice('Pink', '#EC4899')" title="Pink" style="background:#EC4899; border:1px solid rgba(255,255,255,0.3); width:24px; height:24px; border-radius:50%; cursor:pointer; transition:transform 0.15s ease;"></button>
                    <button type="button" class="color-swatch-btn" onclick="window.app.applyColorChoice('Black', '#111827')" title="Black" style="background:#111827; border:1px solid rgba(255,255,255,0.3); width:24px; height:24px; border-radius:50%; cursor:pointer; transition:transform 0.15s ease;"></button>
                    <button type="button" class="color-swatch-btn" onclick="window.app.applyColorChoice('White', '#F8FAFC')" title="White" style="background:#F8FAFC; border:1px solid rgba(255,255,255,0.3); width:24px; height:24px; border-radius:50%; cursor:pointer; transition:transform 0.15s ease;"></button>
                    <button type="button" class="color-swatch-btn" onclick="window.app.applyColorChoice('Silver', '#9CA3AF')" title="Silver" style="background:#9CA3AF; border:1px solid rgba(255,255,255,0.3); width:24px; height:24px; border-radius:50%; cursor:pointer; transition:transform 0.15s ease;"></button>
                    <button type="button" class="color-swatch-btn" onclick="window.app.applyColorChoice('Brown', '#78350F')" title="Brown" style="background:#78350F; border:1px solid rgba(255,255,255,0.3); width:24px; height:24px; border-radius:50%; cursor:pointer; transition:transform 0.15s ease;"></button>
                  </div>
                </div>
              </div>

              <!-- Founder Location Prompt Section -->
              <div id="place-found-container" style="margin-bottom: 12px; background: rgba(56, 189, 248, 0.04); border: 1.5px dashed rgba(56, 189, 248, 0.35); border-radius: 10px; padding: 12px; transition: all 0.3s ease;">
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
                  <label style="font-size: 12px; font-weight: 700; color: #38BDF8; display: flex; align-items: center; gap: 6px;">
                    <span>Where was this item found?</span>
                    <span style="font-size: 10px; background: rgba(56, 189, 248, 0.18); padding: 1px 6px; border-radius: 4px; color: #BAE6FD;">Founder Response</span>
                  </label>
                  <span style="font-size: 11px; color: var(--text-muted);">Select or type location</span>
                </div>
                <input type="text" id="reg-item-place" list="campus-locations" required placeholder="Type or click campus location below (e.g. Basketball Court)..." 
                       style="width: 100%; background: rgba(0,0,0,0.35); border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 8px; padding: 9px 12px; color: #fff; font-family: inherit; font-size: 13px; font-weight: 600; box-sizing: border-box;" />
                <datalist id="campus-locations">
                  <option value="Canteen" />
                  <option value="Chemistry Lab" />
                  <option value="Physics Lab" />
                  <option value="Biology Lab" />
                  <option value="Computer Lab" />
                  <option value="Mathematics Classroom" />
                  <option value="Classroom 9-A" />
                  <option value="Classroom 9-B" />
                  <option value="Classroom 10-A" />
                  <option value="Classroom 10-B" />
                  <option value="Classroom 11-A" />
                  <option value="Classroom 11-B" />
                  <option value="Classroom 12-A" />
                  <option value="Classroom 12-B" />
                  <option value="Library" />
                  <option value="Basketball Court" />
                  <option value="Volleyball Court" />
                  <option value="Sports Ground" />
                  <option value="Auditorium" />
                  <option value="Staff Room" />
                  <option value="Art Room" />
                  <option value="Music Room" />
                  <option value="Sick Bay" />
                  <option value="Main Corridor" />
                  <option value="Cycle Stand" />
                </datalist>
                <!-- Quick Campus Location Chips -->
                <div style="margin-top: 8px;">
                  <div style="font-size: 11px; color: #94A3B8; margin-bottom: 5px;">Frequent Locations:</div>
                  <div id="quick-location-chips" style="display: flex; gap: 5px; flex-wrap: wrap;">
                    <button type="button" class="btn btn-secondary btn-sm loc-chip" onclick="window.app.applyLocationChoice('Canteen')" style="padding: 2px 8px; font-size: 11px;">Canteen</button>
                    <button type="button" class="btn btn-secondary btn-sm loc-chip" onclick="window.app.applyLocationChoice('Basketball Court')" style="padding: 2px 8px; font-size: 11px;">Basketball Court</button>
                    <button type="button" class="btn btn-secondary btn-sm loc-chip" onclick="window.app.applyLocationChoice('Chemistry Lab')" style="padding: 2px 8px; font-size: 11px;">Chemistry Lab</button>
                    <button type="button" class="btn btn-secondary btn-sm loc-chip" onclick="window.app.applyLocationChoice('Physics Lab')" style="padding: 2px 8px; font-size: 11px;">Physics Lab</button>
                    <button type="button" class="btn btn-secondary btn-sm loc-chip" onclick="window.app.applyLocationChoice('Library')" style="padding: 2px 8px; font-size: 11px;">Library</button>
                    <button type="button" class="btn btn-secondary btn-sm loc-chip" onclick="window.app.applyLocationChoice('Classroom 10-A')" style="padding: 2px 8px; font-size: 11px;">Classroom 10-A</button>
                    <button type="button" class="btn btn-secondary btn-sm loc-chip" onclick="window.app.applyLocationChoice('Sports Ground')" style="padding: 2px 8px; font-size: 11px;">Sports Ground</button>
                    <button type="button" class="btn btn-secondary btn-sm loc-chip" onclick="window.app.applyLocationChoice('Computer Lab')" style="padding: 2px 8px; font-size: 11px;">Computer Lab</button>
                    <button type="button" class="btn btn-secondary btn-sm loc-chip" onclick="window.app.applyLocationChoice('Main Corridor')" style="padding: 2px 8px; font-size: 11px;">Main Corridor</button>
                    <button type="button" class="btn btn-secondary btn-sm loc-chip" onclick="window.app.applyLocationChoice('Cycle Stand')" style="padding: 2px 8px; font-size: 11px;">Cycle Stand</button>
                  </div>
                </div>
              </div>

              <!-- Visible Auto Date & Time & Approximate Size -->
              <div style="display: grid; grid-template-columns: 1.2fr 1fr; gap: 10px; margin-bottom: 10px;">
                <div>
                  <label style="display: block; font-size: 12px; font-weight: 600; color: var(--text-muted); margin-bottom: 4px;">
                    Date & Time Found (Auto-Recorded)
                  </label>
                  <input type="text" id="reg-item-datetime" readonly value="${new Date().toLocaleString('en-US', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}" 
                         style="width: 100%; background: rgba(255,255,255,0.04); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 8px 12px; color: #38BDF8; font-family: 'DM Mono', monospace; font-size: 12px; font-weight: 700; box-sizing: border-box;" />
                </div>
                <div>
                  <label style="display: block; font-size: 12px; font-weight: 600; color: var(--text-muted); margin-bottom: 4px;">Approximate Size</label>
                  <select id="reg-item-size" style="width: 100%; background: rgba(11,31,74,0.9); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 8px 12px; color: #fff; font-family: inherit; font-size: 13px; box-sizing: border-box;">
                    <option value="Small">Small (Pocket/Pouch/Keys)</option>
                    <option value="Medium" selected>Medium (Bottle/Book/Shoes)</option>
                    <option value="Large">Large (Backpack/Jacket)</option>
                  </select>
                </div>
              </div>

              <div style="display: grid; grid-template-columns: 1.2fr 1fr; gap: 10px; margin-bottom: 10px;">
                <div>
                  <label style="display: block; font-size: 12px; font-weight: 600; color: var(--text-muted); margin-bottom: 4px;">KANDAEN Category (Synced)</label>
                  <select id="reg-item-category" onchange="window.app.selectCategory(this.value, true)" style="width: 100%; background: rgba(11,31,74,0.9); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 8px 12px; color: #fff; font-family: inherit; font-size: 13px; font-weight: 600; box-sizing: border-box;">
                    <option value="Stationery">Stationery</option>
                    <option value="Sports Items">Sports Items</option>
                    <option value="Valuables">Valuables</option>
                    <option value="Personal Items" selected>Personal Items</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Others">Others</option>
                  </select>
                </div>
                <div>
                  <label style="display: block; font-size: 12px; font-weight: 600; color: var(--text-muted); margin-bottom: 4px;">Assigned Storage Slot</label>
                  <input type="text" id="reg-item-slot" readonly value="Rack ${nextSlot.rack} → Slot ${nextSlot.slot.replace(/[A-Z]/i, '')}" 
                         style="width: 100%; background: rgba(255,255,255,0.04); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 8px 12px; color: #38BDF8; font-family: 'DM Mono', monospace; font-size: 13px; font-weight: 700; box-sizing: border-box;" />
                </div>
              </div>

              <div style="margin-bottom: 10px;">
                <label style="display: block; font-size: 12px; font-weight: 600; color: var(--text-muted); margin-bottom: 4px;">Generated Unique Item ID</label>
                <input type="text" id="reg-item-id" readonly value="${nextId}" 
                       style="width: 100%; background: rgba(255,255,255,0.04); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 8px 12px; color: var(--blue-light); font-family: 'DM Mono', monospace; font-size: 13px; font-weight: 700; box-sizing: border-box;" />
              </div>

              <div style="margin-bottom: 12px;">
                <label style="display: block; font-size: 12px; font-weight: 600; color: var(--text-muted); margin-bottom: 4px;">Visual Characteristics & Description</label>
                <textarea id="reg-item-description" rows="2" placeholder="Item characteristics detected by AI..." 
                          style="width: 100%; background: rgba(0,0,0,0.3); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 8px 12px; color: #fff; font-family: inherit; font-size: 12px; resize: none; box-sizing: border-box;"></textarea>
              </div>

              <input type="hidden" id="reg-item-photo" value="" />

              <button type="submit" class="btn btn-primary" style="width: 100%; padding: 12px; font-weight: 700;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                Confirm & Assign Smart Storage &rarr;
              </button>
            </form>
          </div>
        </div>
      </div>
    `;

    this.bindScanEvents();
  }

  bindScanEvents() {
    const uploadBtn = document.getElementById('camera-upload-btn');
    const fileInput = document.getElementById('camera-file-input');
    const shutterBtn = document.getElementById('shutter-button');
    const quickScanBtn = document.getElementById('quick-scan-btn');
    const viewfinderCard = document.getElementById('viewfinder-card');

    if (uploadBtn && fileInput) {
      uploadBtn.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', async (e) => {
        if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          const dataUrl = await window.camera.readFileAsDataURL(file);
          this.handleImageUploaded(dataUrl, file.name);
        }
      });
    }

    if (shutterBtn) {
      shutterBtn.addEventListener('click', () => this.performScanSequence());
    }

    if (quickScanBtn) {
      quickScanBtn.addEventListener('click', () => this.performScanSequence());
    }

    if (viewfinderCard) {
      viewfinderCard.addEventListener('dragover', (e) => {
        e.preventDefault();
        viewfinderCard.style.borderColor = '#22C55E';
      });
      viewfinderCard.addEventListener('dragleave', () => {
        viewfinderCard.style.borderColor = 'rgba(59, 130, 246, 0.4)';
      });
      viewfinderCard.addEventListener('drop', async (e) => {
        e.preventDefault();
        viewfinderCard.style.borderColor = 'rgba(59, 130, 246, 0.4)';
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          const file = e.dataTransfer.files[0];
          const dataUrl = await window.camera.readFileAsDataURL(file);
          this.handleImageUploaded(dataUrl, file.name);
        }
      });
    }

    // Automatically start the real live camera on load
    this.startLiveWebcam();
  }

  async startLiveWebcam() {
    const videoEl = document.getElementById('webcam-view');
    const previewImg = document.getElementById('camera-captured-preview');
    const standbyView = document.getElementById('camera-standby-view');
    const statusText = document.getElementById('cam-status-text');

    if (previewImg) previewImg.style.display = 'none';
    if (videoEl) videoEl.style.display = 'block';

    const ok = await window.camera.start(videoEl, (msg) => {
      this.showToast(msg);
      if (standbyView) standbyView.style.display = 'flex';
      if (videoEl) videoEl.style.display = 'none';
    });

    if (ok) {
      if (standbyView) standbyView.style.display = 'none';
      if (videoEl) videoEl.style.display = 'block';
      if (statusText) statusText.textContent = '● LIVE OPTICAL CAMERA ACTIVE • READY TO SCAN';
      
      // Real-time HUD object detector loop while camera is active
      if (this._webcamTrackingInterval) clearInterval(this._webcamTrackingInterval);
      this._webcamTrackingInterval = setInterval(async () => {
        if (!videoEl || videoEl.readyState < 2 || this._isScanning) return;
        const pred = await window.aiScanner.quickClassifyStream(videoEl);
        if (pred) {
          const tag = document.getElementById('ai-bounding-tag');
          if (tag) {
            tag.innerHTML = `<span style="color:#22C55E;">●</span> DETECTED: ${pred.name} (${pred.confidence}%)`;
          }
        }
      }, 600);
    }
  }

  async flipCamera() {
    const videoEl = document.getElementById('webcam-view');
    this.showToast('Switching camera lens...');
    const ok = await window.camera.toggleFacingMode(videoEl, (msg) => this.showToast(msg));
    if (ok) {
      this.showToast(`Camera active: ${window.camera.facingMode === 'user' ? 'Front' : 'Back'} lens`);
    }
  }

  handleImageUploaded(dataUrl, fileName = '') {
    const videoEl = document.getElementById('webcam-view');
    const previewImg = document.getElementById('camera-captured-preview');
    const standbyView = document.getElementById('camera-standby-view');

    if (videoEl) videoEl.style.display = 'none';
    if (standbyView) standbyView.style.display = 'none';
    if (previewImg) {
      previewImg.src = dataUrl;
      previewImg.style.display = 'block';
    }

    const tag = document.getElementById('ai-bounding-tag');
    if (tag) {
      tag.innerHTML = `<span style="color:#38BDF8;">●</span> PHOTO LOADED${fileName ? ': ' + fileName.slice(0, 16) : ''}`;
    }
    this.uploadedPhoto = dataUrl;
    this.showToast(`Custom image loaded. Initiating AI scan...`);
    return this.performScanSequence(null, fileName);
  }

  // Autonomous AI Categorisation & UI Binding
  selectCategory(category, isUserManual = false, confidence = null, reasoning = null, icon = null) {
    const catColors = {
      'Stationery': '#3B82F6',
      'Sports Items': '#10B981',
      'Valuables': '#F59E0B',
      'Personal Items': '#8B5CF6',
      'Electronics': '#EC4899',
      'Others': '#64748B'
    };
    const chosenConfidence = confidence || (isUserManual ? 99 : 96);
    const chosenReasoning = reasoning || (isUserManual 
      ? `Staff member designated this item as ${category}.`
      : `AI neural model classified this object as ${category} based on optical characteristics.`
    );

    // Update Category Pills Grid
    document.querySelectorAll('#ai-category-pill-grid .ai-category-pill').forEach(pill => {
      const isMatch = pill.getAttribute('data-category') === category;
      pill.classList.toggle('ai-selected', isMatch);
      if (isMatch) this.flashInput(pill);
    });

    // Update AI Hero Banner
    const iconEl = document.getElementById('ai-predicted-icon');
    const textEl = document.getElementById('ai-predicted-category-text');
    const confBadge = document.getElementById('ai-category-confidence-badge');
    const reasonEl = document.getElementById('ai-category-reasoning-text');
    const statusTag = document.getElementById('ai-auto-tag-status');

    if (iconEl) {
      const dotColor = catColors[category] || '#38BDF8';
      iconEl.innerHTML = `<span style="display:inline-block; width:12px; height:12px; border-radius:50%; background:${dotColor}; vertical-align:middle;"></span>`;
    }
    if (textEl) textEl.textContent = category;
    if (confBadge) confBadge.textContent = `${chosenConfidence}% CONFIDENCE`;
    if (reasonEl) reasonEl.textContent = chosenReasoning;
    if (statusTag) {
      statusTag.textContent = isUserManual ? 'STAFF OVERRIDE' : 'AI AUTO-CATEGORISED';
      statusTag.style.color = isUserManual ? '#F59E0B' : '#22C55E';
    }

    // Sync dropdown form field
    const catSelect = document.getElementById('reg-item-category');
    if (catSelect && catSelect.value !== category) {
      catSelect.value = category;
    }

    // Assign Smart Storage slot based on category (Rack A, B, or C)
    const nextSlot = window.store.getNextSlot(category);
    const slotInput = document.getElementById('reg-item-slot');
    if (slotInput) {
      slotInput.value = `Rack ${nextSlot.rack} → Slot ${nextSlot.slot.replace(/[A-Z]/i, '')}`;
      this.flashInput(slotInput);
    }
  }

  autoCategoriseCurrentInput() {
    const nameInput = document.getElementById('reg-item-name');
    const descInput = document.getElementById('reg-item-description');
    const text = `${nameInput ? nameInput.value : ''} ${descInput ? descInput.value : ''}`;
    
    if (!text.trim()) {
      this.showToast('Enter an item name or description first.');
      return;
    }

    const classification = window.aiScanner.classifyCategoryByText(text);
    this.selectCategory(classification.category, false, classification.confidence, classification.reasoning, classification.icon);
    this.showToast(`AI Auto-Categorised as: ${classification.category} (${classification.confidence}% confidence)`);

    if (window.camera) {
      window.camera.playSuccessChime();
    }
  }

  onItemNameInput(name) {
    if (this._inputDebounce) clearTimeout(this._inputDebounce);
    this._inputDebounce = setTimeout(() => {
      if (name && name.length >= 3) {
        const classification = window.aiScanner.classifyCategoryByText(name);
        this.selectCategory(classification.category, false, classification.confidence, classification.reasoning, classification.icon);
      }
    }, 450);
  }

  async performScanSequence(sampleId = null, fileName = '') {
    if (this._isScanning) return;
    this._isScanning = true;

    const statusBadge = document.getElementById('scan-status-badge');
    const progressBox = document.getElementById('ai-progress-box');
    const progressLabel = document.getElementById('ai-progress-label');
    const progressVal = document.getElementById('ai-progress-val');
    const progressFill = document.getElementById('ai-progress-fill');
    const boundingBox = document.getElementById('ai-bounding-box');
    const boundingTag = document.getElementById('ai-bounding-tag');
    const videoEl = document.getElementById('webcam-view');
    const previewImg = document.getElementById('camera-captured-preview');

    let photoSrc = null;
    let sourceElement = null;

    // Capture natural frame directly from live webcam feed
    if (videoEl && videoEl.videoWidth > 0 && videoEl.style.display !== 'none') {
      photoSrc = await window.camera.captureFrame(videoEl);
      sourceElement = videoEl;
      if (previewImg && photoSrc) {
        previewImg.src = photoSrc;
        previewImg.style.display = 'block';
        videoEl.style.display = 'none';
        // After scan completes, return to live feed
        setTimeout(() => {
          if (!this._isScanning && videoEl) {
            videoEl.style.display = 'block';
            previewImg.style.display = 'none';
          }
        }, 3000);
      }
    } else if (this.uploadedPhoto) {
      photoSrc = this.uploadedPhoto;
      sourceElement = previewImg;
    } else if (previewImg && previewImg.src) {
      photoSrc = previewImg.src;
      sourceElement = previewImg;
    }

    if (boundingBox) boundingBox.classList.add('scanning');
    if (progressBox) progressBox.style.display = 'block';
    if (statusBadge) {
      statusBadge.textContent = 'ANALYZING...';
      statusBadge.className = 'badge badge-claimed';
    }

    const result = await window.aiScanner.analyze(photoSrc, (label, pct) => {
      if (progressLabel) progressLabel.textContent = label;
      if (progressVal) progressVal.textContent = `${pct}%`;
      if (progressFill) progressFill.style.width = `${pct}%`;
      if (boundingTag) boundingTag.innerHTML = `<span style="color:#38BDF8; font-weight:700;">Scanning</span> ${pct}%: ${label.split(':')[0]}`;
    }, null, fileName, sourceElement);

    this.lastScannedResult = result;
    this._isScanning = false;
    this.lastCapturedPhoto = result.photo || photoSrc || this.uploadedPhoto;

    this.updateScanResultUI(result, photoSrc);
  }

  updateScanResultUI(result, photoSrc = null) {
    if (!result) return;
    this.lastScannedResult = result;
    if (photoSrc || result.photo) {
      this.lastCapturedPhoto = result.photo || photoSrc;
    }

    const statusBadge = document.getElementById('scan-status-badge');
    const progressBox = document.getElementById('ai-progress-box');
    const boundingBox = document.getElementById('ai-bounding-box');
    const boundingTag = document.getElementById('ai-bounding-tag');

    // Fill form and apply highlight animations
    const nameInput = document.getElementById('reg-item-name');
    const colourInput = document.getElementById('reg-item-colour');
    const sizeSelect = document.getElementById('reg-item-size');
    const placeInput = document.getElementById('reg-item-place');
    const idInput = document.getElementById('reg-item-id');
    const photoInput = document.getElementById('reg-item-photo');
    const descInput = document.getElementById('reg-item-description');

    if (nameInput) { nameInput.value = result.name; this.flashInput(nameInput); }
    if (colourInput) { colourInput.value = result.colour; this.flashInput(colourInput); }
    if (sizeSelect) { sizeSelect.value = result.size || 'Medium'; this.flashInput(sizeSelect); }

    // Auto-record Date & Time Found
    const datetimeInput = document.getElementById('reg-item-datetime');
    if (datetimeInput) {
      const nowFormatted = new Date().toLocaleString('en-US', { 
        day: '2-digit', month: 'short', year: 'numeric', 
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true 
      });
      datetimeInput.value = nowFormatted;
      this.flashInput(datetimeInput);
    }

    // Update Visual Color Swatch & Detected Palette Breakdown
    const swatchEl = document.getElementById('color-preview-swatch');
    const hexEl = document.getElementById('active-color-hex');
    const paletteEl = document.getElementById('detected-color-palette');
    const activeHex = result.colorHex || '#2563EB';

    if (swatchEl) swatchEl.style.backgroundColor = activeHex;
    if (hexEl) hexEl.textContent = activeHex;

    if (paletteEl && result.colorPalette && result.colorPalette.length > 0) {
      paletteEl.innerHTML = `
        <span style="font-size: 11px; color: var(--text-muted);">Optical Color Analysis:</span>
        ${result.colorPalette.map(p => `
          <button type="button" class="color-palette-chip" onclick="window.app.applyColorChoice('${p.name}', '${p.hex}')" title="Click to refine to ${p.name}"
                style="font-size: 11px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.18); color: #fff; padding: 2px 8px; border-radius: 6px; display: inline-flex; align-items: center; gap: 5px; cursor: pointer; transition: transform 0.15s ease;">
            <span style="width: 8px; height: 8px; border-radius: 50%; background: ${p.hex}; display: inline-block;"></span> ${p.pct}% ${p.name}
          </button>
        `).join('')}
      `;
    }

    // Founder Location Prompt: highlight & prompt location
    const placeContainer = document.getElementById('place-found-container');
    if (placeInput) {
      if (result.place && result.place !== 'Campus Grounds' && result.place !== 'Camera Scanning Station') { 
        placeInput.value = result.place; 
      } else {
        placeInput.value = '';
        placeInput.placeholder = 'Please specify or select campus location where found...';
        setTimeout(() => { placeInput.focus(); }, 400);
      }
      this.flashInput(placeInput);
    }
    if (placeContainer) {
      placeContainer.style.borderColor = '#38BDF8';
      placeContainer.style.boxShadow = '0 0 16px rgba(56, 189, 248, 0.3)';
      setTimeout(() => {
        if (placeContainer) placeContainer.style.boxShadow = 'none';
      }, 3000);
    }

    if (idInput) { idInput.value = result.id; this.flashInput(idInput); }
    if (photoInput) photoInput.value = this.lastCapturedPhoto || result.photo || photoSrc || '';
    if (descInput) { descInput.value = result.description; this.flashInput(descInput); }

    // Update Scanned Photo Confirmation Card
    const photoPreviewEl = document.getElementById('scanned-photo-preview');
    const photoStatusEl = document.getElementById('scanned-photo-status');
    if (photoPreviewEl && this.lastCapturedPhoto) {
      photoPreviewEl.src = this.lastCapturedPhoto;
    }
    if (photoStatusEl) {
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      photoStatusEl.innerHTML = `<span style="color:#38BDF8; font-weight:700;">Verified Optical Capture:</span> Camera snapshot recorded (${timeStr}) • Assigned to ${result.id}`;
      photoStatusEl.style.color = '#E2E8F0';
    }

    // Update OCR Text input and status
    const ocrInput = document.getElementById('reg-item-ocr-text');
    const ocrStatus = document.getElementById('ocr-badge-status');
    if (ocrInput) {
      ocrInput.value = result.ocrText || '';
      if (result.ocrText) this.flashInput(ocrInput);
    }
    if (ocrStatus) {
      if (result.ocrMatchedKeyword) {
        ocrStatus.innerHTML = `<span style="color:#22C55E; font-weight:700;">✓ Text Matched by OCR:</span> "${result.ocrMatchedKeyword.toUpperCase()}" on item surface`;
      } else if (result.ocrText) {
        ocrStatus.innerHTML = `<span style="color:#38BDF8; font-weight:700;">OCR Text Detected:</span> "${result.ocrText.slice(0, 32)}..."`;
      } else {
        ocrStatus.textContent = 'No printed text detected on item surface; classified via optical neural vision';
      }
    }

    // Populate Candidate Pills with top candidates
    const candidatePillsContainer = document.getElementById('ai-candidate-pills');
    if (candidatePillsContainer && result.candidates && result.candidates.length > 0) {
      candidatePillsContainer.innerHTML = result.candidates.map((cand, idx) => `
        <button type="button" class="btn btn-secondary btn-sm" 
                onclick="window.app.applyCandidateMatch('${cand.replace(/'/g, "\\'")}')" 
                style="padding: 2px 8px; font-size: 11px; ${idx === 0 ? 'border-color: #38BDF8; color: #38BDF8; font-weight: 700;' : ''}">
          ${idx === 0 ? 'Top Match: ' : ''}${cand}
        </button>
      `).join('');
    }

    // Execute Autonomous AI Categorisation
    this.selectCategory(
      result.category, 
      false, 
      result.categoryConfidence, 
      result.categoryReasoning, 
      result.categoryIcon
    );

    const charStrip = document.getElementById('characteristics-strip');
    if (charStrip && result.characteristics) {
      charStrip.innerHTML = result.characteristics.map(c => `
        <span class="characteristic-tag">✓ ${c}</span>
      `).join('');
    }

    if (boundingBox) boundingBox.classList.remove('scanning');
    if (boundingTag) {
      boundingTag.innerHTML = `
        <span style="color:#22C55E;">✓</span> ${result.confidence}% ${result.name.toUpperCase()}
        <span style="margin-left: 6px; display: inline-flex; align-items: center; gap: 4px; font-size: 10px; background: rgba(0,0,0,0.65); padding: 1px 6px; border-radius: 4px;">
          <span style="width: 8px; height: 8px; border-radius: 50%; background: ${activeHex};"></span>
          ${result.colour}
        </span>
      `;
    }
    if (statusBadge) {
      statusBadge.textContent = `${result.confidence}% MATCH`;
      statusBadge.className = 'badge badge-stored';
    }
    if (progressBox) {
      setTimeout(() => { progressBox.style.display = 'none'; }, 900);
    }

    // Voice announcement via speech synthesis with emphasis on color and location
    if (window.searchService) {
      const announcement = `Item recognized: ${result.name}. Dominant color: ${result.colour}. Categorised as: ${result.category} by Kandaen AI. Stored in Rack ${result.rack}, Slot ${result.slot.replace(/[A-Z]/i, '')}. Where was this item found? Please specify the location.`;
      window.searchService.speakText(announcement, this.voiceLang || 'en-US');
    }

    this.showToast(`AI Identified: "${result.name}" (${result.colour}) → ${result.category} • Rack ${result.rack} Slot ${result.slot.replace(/[A-Z]/i, '')}`);
  }

  applyCandidateMatch(itemName) {
    const nameInput = document.getElementById('reg-item-name');
    const colorInput = document.getElementById('reg-item-colour');
    const currentColor = colorInput ? colorInput.value : '';
    const formatted = currentColor && currentColor !== 'Black' ? `${currentColor} ${itemName}` : itemName;
    
    if (nameInput) {
      nameInput.value = formatted;
      this.flashInput(nameInput);
    }
    const classification = window.aiScanner.classifyCategoryByText(itemName);
    this.selectCategory(classification.category, false, classification.confidence, classification.reasoning, classification.icon);
    
    // Update size & description & characteristics if available in database
    const dbItem = window.aiScanner.findDatabaseItemByName(itemName);
    if (dbItem) {
      const sizeSelect = document.getElementById('reg-item-size');
      if (sizeSelect && dbItem.size) {
        sizeSelect.value = dbItem.size;
        this.flashInput(sizeSelect);
      }
      const descInput = document.getElementById('reg-item-description');
      if (descInput) {
        descInput.value = `Identified specifically as "${dbItem.name}" from ${dbItem.group}. Visual characteristics: ${dbItem.characteristics.join(', ')}.`;
        this.flashInput(descInput);
      }
      const charStrip = document.getElementById('characteristics-strip');
      if (charStrip && dbItem.characteristics) {
        charStrip.innerHTML = [
          `✓ Specific Match: ${dbItem.name}`,
          `✓ ${dbItem.group}`,
          ...dbItem.characteristics.slice(0, 3).map(c => `✓ ${c}`)
        ].map(c => `<span class="characteristic-tag">${c}</span>`).join('');
      }
      const boundingTag = document.getElementById('ai-bounding-tag');
      if (boundingTag) {
        const currentColor = document.getElementById('reg-item-colour')?.value || 'Detected';
        const currentHex = document.getElementById('active-color-hex')?.textContent || '#2563EB';
        boundingTag.innerHTML = `
          <span style="color:#22C55E;">✓</span> SPECIFIC: ${dbItem.name.toUpperCase()}
          <span style="margin-left: 6px; display: inline-flex; align-items: center; gap: 4px; font-size: 10px; background: rgba(0,0,0,0.65); padding: 1px 6px; border-radius: 4px;">
            <span style="width: 8px; height: 8px; border-radius: 50%; background: ${currentHex};"></span>
            ${currentColor}
          </span>
        `;
      }
    }
    this.showToast(`AI Match Applied: "${itemName}" → ${classification.category}`);
  }

  // 1-Click Color Refinement & Title Synchronization
  applyColorChoice(colorName, hex) {
    const colourInput = document.getElementById('reg-item-colour');
    const swatchEl = document.getElementById('color-preview-swatch');
    const hexEl = document.getElementById('active-color-hex');
    const nameInput = document.getElementById('reg-item-name');
    const boundingTag = document.getElementById('ai-bounding-tag');
    const charStrip = document.getElementById('characteristics-strip');

    if (colourInput) {
      colourInput.value = colorName;
      this.flashInput(colourInput);
    }
    if (swatchEl) swatchEl.style.backgroundColor = hex;
    if (hexEl) hexEl.textContent = hex;

    // Dynamically update the Item Title with color prefix
    if (nameInput && nameInput.value) {
      const KNOWN_COLORS = [
        'Red', 'Maroon', 'Orange', 'Yellow', 'Gold', 'Green', 'Lime', 'Teal',
        'Sky Blue', 'Blue', 'Navy Blue', 'Purple', 'Pink', 'Brown', 'Black',
        'Dark Grey', 'Silver', 'White'
      ];
      let baseName = nameInput.value.trim();
      for (const col of KNOWN_COLORS) {
        const re = new RegExp(`^${col}\\s+`, 'i');
        if (re.test(baseName)) {
          baseName = baseName.replace(re, '');
          break;
        }
      }
      nameInput.value = `${colorName} ${baseName}`;
      this.flashInput(nameInput);
    }

    // Update characteristics tags
    if (charStrip) {
      const tags = Array.from(charStrip.querySelectorAll('.characteristic-tag'));
      let replaced = false;
      tags.forEach(t => {
        if (t.textContent.includes('Color Finish') || t.textContent.includes('Exterior') || t.textContent.includes('Finish')) {
          t.textContent = `✓ ${colorName} Color Finish`;
          replaced = true;
        }
      });
      if (!replaced) {
        const newTag = document.createElement('span');
        newTag.className = 'characteristic-tag';
        newTag.textContent = `✓ ${colorName} Color Finish`;
        charStrip.appendChild(newTag);
      }
    }

    // Update bounding reticle tag
    if (boundingTag && nameInput) {
      boundingTag.innerHTML = `
        <span style="color:#22C55E;">✓</span> ${nameInput.value.toUpperCase()}
        <span style="margin-left: 6px; display: inline-flex; align-items: center; gap: 4px; font-size: 10px; background: rgba(0,0,0,0.65); padding: 1px 6px; border-radius: 4px;">
          <span style="width: 8px; height: 8px; border-radius: 50%; background: ${hex};"></span>
          ${colorName}
        </span>
      `;
    }

    if (this.lastScannedResult) {
      this.lastScannedResult.colour = colorName;
      this.lastScannedResult.colorHex = hex;
      if (nameInput) this.lastScannedResult.name = nameInput.value;
    }

    this.showToast(`Color updated to: ${colorName}`);
  }

  // Handle manual typing in color field
  handleColorInput(colorVal) {
    if (!colorVal) return;
    const COLOR_MAP = {
      'red': '#DC2626', 'maroon': '#7F1D1D', 'orange': '#EA580C', 'yellow': '#EAB308',
      'gold': '#D97706', 'green': '#16A34A', 'lime': '#84CC16', 'teal': '#0D9488',
      'sky blue': '#38BDF8', 'blue': '#2563EB', 'navy': '#1E3A8A', 'navy blue': '#1E3A8A',
      'purple': '#9333EA', 'pink': '#EC4899', 'brown': '#78350F', 'black': '#111827',
      'dark grey': '#4B5563', 'grey': '#9CA3AF', 'gray': '#9CA3AF', 'silver': '#9CA3AF', 'white': '#F8FAFC'
    };
    const hex = COLOR_MAP[colorVal.trim().toLowerCase()] || '#38BDF8';
    const swatchEl = document.getElementById('color-preview-swatch');
    const hexEl = document.getElementById('active-color-hex');
    if (swatchEl) swatchEl.style.backgroundColor = hex;
    if (hexEl) hexEl.textContent = hex;
  }

  // 1-Click Campus Location Selection
  applyLocationChoice(locationName) {
    const placeInput = document.getElementById('reg-item-place');
    if (placeInput) {
      placeInput.value = locationName;
      this.flashInput(placeInput);
    }
    const chips = document.querySelectorAll('#quick-location-chips .loc-chip');
    chips.forEach(c => {
      if (c.textContent.includes(locationName)) {
        c.style.borderColor = '#38BDF8';
        c.style.color = '#38BDF8';
        c.style.fontWeight = '700';
      } else {
        c.style.borderColor = '';
        c.style.color = '';
        c.style.fontWeight = '';
      }
    });
    this.showToast(`Location set: "${locationName}"`);
  }

  onOcrTextInput(text) {
    if (this._ocrDebounce) clearTimeout(this._ocrDebounce);
    this._ocrDebounce = setTimeout(() => {
      if (!text || text.trim().length < 2) return;
      const match = window.aiScanner.matchItemFromOCRText(text);
      if (match) {
        this.applyCandidateMatch(match.item.name);
        const ocrStatus = document.getElementById('ocr-badge-status');
        if (ocrStatus) {
          ocrStatus.innerHTML = `<span style="color:#22C55E; font-weight:700;">✓ Matched from Text:</span> "${match.matchedKeyword}" &rarr; <strong>${match.item.name}</strong> (${match.item.category})`;
        }
        this.showToast(`Text matched: "${match.matchedKeyword}" → ${match.item.name} (${match.item.category})`);
      }
    }, 350);
  }

  async reExtractTextFromFrame() {
    const videoEl = document.getElementById('webcam-view');
    const previewImg = document.getElementById('camera-captured-preview');
    let target = null;
    if (previewImg && previewImg.style.display !== 'none' && previewImg.src) {
      target = previewImg;
    } else if (videoEl && videoEl.videoWidth > 0) {
      target = videoEl;
    }
    if (!target) {
      this.showToast('Please capture a photo or start the camera first.');
      return;
    }

    const ocrStatus = document.getElementById('ocr-badge-status');
    if (ocrStatus) ocrStatus.textContent = 'Running Optical Character Recognition (OCR)...';
    this.showToast('Scanning frame for printed text...');

    const res = await window.aiScanner.extractTextFromImage(target);
    const ocrInput = document.getElementById('reg-item-ocr-text');
    if (ocrInput) {
      ocrInput.value = res.text || '';
      this.flashInput(ocrInput);
    }

    if (res.found && res.text) {
      const match = window.aiScanner.matchItemFromOCRText(res.text);
      if (match) {
        this.applyCandidateMatch(match.item.name);
        if (ocrStatus) {
          ocrStatus.innerHTML = `<span style="color:#22C55E; font-weight:700;">✓ OCR Verified:</span> "${match.matchedKeyword}" &rarr; ${match.item.name}`;
        }
        this.showToast(`OCR Verified: "${match.matchedKeyword}" → ${match.item.name}!`);
      } else {
        if (ocrStatus) ocrStatus.innerHTML = `<span style="color:#38BDF8; font-weight:700;">Read text:</span> "${res.text.slice(0, 30)}..."`;
        this.showToast(`OCR Read: "${res.text.slice(0, 25)}"`);
      }
    } else {
      if (ocrStatus) ocrStatus.textContent = 'No clear printed text detected. Ensure good lighting and hold text flat.';
      this.showToast('No text detected in this frame.');
    }
  }

  handleCategoryChange(category) {
    const nextSlot = window.store.getNextSlot(category);
    const slotInput = document.getElementById('reg-item-slot');
    if (slotInput) {
      slotInput.value = `Rack ${nextSlot.rack} → Slot ${nextSlot.slot.replace(/[A-Z]/i, '')}`;
      this.flashInput(slotInput);
    }
  }

  speakScannedItem() {
    if (!this.lastScannedResult) {
      this.showToast('Please scan an item first to hear the announcement.');
      return;
    }
    const res = this.lastScannedResult;
    const announcement = `Item recognized: ${res.name}. Color: ${res.colour}. Size: ${res.size}. Categorised as: ${res.category}. Stored in Rack ${res.rack}, Slot ${res.slot.replace(/[A-Z]/i, '')}.`;
    if (window.searchService) {
      window.searchService.speakText(announcement, this.voiceLang || 'en-US');
      this.showToast('Playing audio announcement...');
    }
  }

  flashInput(el) {
    if (!el) return;
    el.classList.remove('field-highlight-flash');
    void el.offsetWidth;
    el.classList.add('field-highlight-flash');
  }

  handleItemRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-item-name').value;
    const colour = document.getElementById('reg-item-colour').value;
    const colorHex = document.getElementById('active-color-hex')?.textContent || '#2563EB';
    const datetime = document.getElementById('reg-item-datetime')?.value || new Date().toLocaleString('en-US', { 
      day: '2-digit', month: 'short', year: 'numeric', 
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true 
    });
    const category = document.getElementById('reg-item-category').value;
    const size = document.getElementById('reg-item-size').value;
    const place = document.getElementById('reg-item-place').value || 'Campus Grounds';
    const id = document.getElementById('reg-item-id').value;
    const slotStr = document.getElementById('reg-item-slot').value;
    const description = document.getElementById('reg-item-description').value;

    // Guaranteed: Store it with the actual picture taken during scanning
    let photo = document.getElementById('reg-item-photo')?.value || this.lastCapturedPhoto || this.uploadedPhoto;

    // Safety fallback: if user didn't hit scan first, grab immediate live camera frame
    if (!photo) {
      const videoEl = document.getElementById('webcam-view');
      if (videoEl && videoEl.videoWidth > 0) {
        photo = window.camera.captureFrame(videoEl);
        this.lastCapturedPhoto = photo;
      }
    }

    // Default fallback image if camera was not available
    if (!photo) {
      photo = 'https://images.unsplash.com/photo-1584473457406-6240486418e9?w=800';
    }

    let rack = 'B', slot = 'B03';
    const match = slotStr.match(/Rack\s+([A-C]).*?Slot\s+(\d+)/i);
    if (match) {
      rack = match[1];
      slot = `${rack}${match[2].padStart(2, '0')}`;
    }

    const added = window.store.addItem({
      id,
      name,
      colour,
      colorHex,
      colorPalette: this.lastScannedResult?.colorPalette || [{ name: colour, hex: colorHex, pct: 100 }],
      datetime,
      category,
      size,
      place,
      rack,
      slot,
      photo,
      description,
      confidence: this.lastScannedResult?.confidence || 95
    });

    if (window.camera) {
      window.camera.playSuccessChime();
    }

    this.showToast(`Item ${added.id} registered! Stored with scanned photo in Rack ${added.rack} Slot ${added.slot.replace(/[A-Z]/i, '')}`);

    // Transition straight to Smart Storage (Step 3) with the newly stored slot highlighted!
    this.navigate('storage', { selectedRack: added.rack, selectedSlot: added.slot, newItemId: added.id });
  }

  // ─── Screen: Storage (STEP 3) ────────────────────────────────────────────────
  renderStorage(container, params = {}) {
    container.innerHTML = `
      <div class="fade-slide" style="display:grid; grid-template-columns: 1.5fr 1fr; gap:24px;">
        <!-- Left: Rack Grids -->
        <div>
          <div class="k-card" style="margin-bottom:20px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-size:16px; font-weight:800; color:#fff;">STEP 3 — Smart Physical Storage Racks</div>
              <div style="font-size:12px; color:var(--text-muted);">60 physical slots mapped to digital records with QR codes</div>
            </div>
            <div style="display:flex; gap:12px; font-size:11px; font-weight:700;">
              <span style="display:flex; align-items:center; gap:6px; color:#38BDF8;">
                <span style="width:8px; height:8px; border-radius:2px; background:rgba(59,130,246,0.5);"></span> OCCUPIED
              </span>
              <span style="display:flex; align-items:center; gap:6px; color:#F59E0B;">
                <span style="width:8px; height:8px; border-radius:2px; background:rgba(245,158,11,0.5);"></span> CLAIMED
              </span>
              <span style="display:flex; align-items:center; gap:6px; color:var(--text-muted);">
                <span style="width:8px; height:8px; border-radius:2px; background:rgba(255,255,255,0.1);"></span> EMPTY
              </span>
            </div>
          </div>

          <div id="storage-racks-mount"></div>
        </div>

        <!-- Right: Slot Detail Drawer -->
        <div id="storage-slot-detail-mount"></div>
      </div>
    `;

    const racksMount = document.getElementById('storage-racks-mount');
    const detailMount = document.getElementById('storage-slot-detail-mount');

    const rack = params.selectedRack || window.storageGrid.selectedRack || 'B';
    const slot = params.selectedSlot || window.storageGrid.selectedSlot || 'B03';

    window.storageGrid.selectedRack = rack;
    window.storageGrid.selectedSlot = slot;

    window.storageGrid.renderRacks(racksMount, (r, s) => {
      window.storageGrid.renderSlotInspector(detailMount, r, s);
    });

    window.storageGrid.renderSlotInspector(detailMount, rack, slot);
  }

  // ─── Screen: Search (STEP 4) ─────────────────────────────────────────────────
  renderFind(container, params = {}) {
    const isText = this.searchMode === 'text';
    const isVoice = this.searchMode === 'voice';
    const isImage = this.searchMode === 'image';
    const currentQuery = params.query || (this.lastSearchQuery || '');

    container.innerHTML = `
      <div class="fade-slide">
        <!-- Search Toolbar with 3 Official Modalities (Text, Voice, Image) -->
        <div class="k-card" style="margin-bottom:24px; border:1px solid rgba(59,130,246,0.35);">
          <!-- Modality Tabs -->
          <div style="display:flex; gap:8px; border-bottom:1px solid var(--border-subtle); padding-bottom:14px; margin-bottom:18px; flex-wrap:wrap;">
            <button class="btn ${isText ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="window.app.switchSearchMode('text')" style="display:flex; align-items:center; gap:6px;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"></rect><path d="M6 8h.001M10 8h.001M14 8h.001M18 8h.001M6 12h.001M10 12h.001M14 12h.001M18 12h.001M7 16h10"></path></svg> <strong>Text Search</strong>
            </button>
            <button class="btn ${isVoice ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="window.app.switchSearchMode('voice')" style="display:flex; align-items:center; gap:6px;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="22"></line></svg> <strong>Voice Search</strong>
            </button>
            <button class="btn ${isImage ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="window.app.switchSearchMode('image')" style="display:flex; align-items:center; gap:6px;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg> <strong>Image Upload & Camera</strong>
            </button>
          </div>

          <!-- ═══════ 1. TEXT SEARCH PANEL ═══════ -->
          ${isText ? `
            <div id="text-search-panel" style="margin-bottom:16px;">
              <div style="display:flex; gap:10px; margin-bottom:12px; position:relative;">
                <div style="flex:1; position:relative;">
                  <input type="text" id="find-search-input" 
                         value="${currentQuery}"
                         placeholder="Type item name, colour, place (e.g. 'Blue water bottle', 'Basketball court', 'LF-0142')..." 
                         style="width:100%; background:rgba(0,0,0,0.45); border:1px solid rgba(59,130,246,0.4); border-radius:12px; padding:14px 44px 14px 18px; color:#fff; font-family:inherit; font-size:15px;" />
                  ${currentQuery ? `
                    <button onclick="window.app.clearSearch()" style="position:absolute; right:12px; top:50%; transform:translateY(-50%); background:none; border:none; color:var(--text-muted); cursor:pointer; font-size:16px;" title="Clear search">✕</button>
                  ` : ''}
                </div>
                <button class="btn btn-primary" onclick="window.app.triggerSearch()" style="padding:0 22px; font-weight:700;">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:6px; vertical-align:middle;"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>Search
                </button>
              </div>

              <!-- Quick Text Query Chips -->
              <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; font-size:12px;">
                <span style="color:var(--text-muted); font-weight:600;">Quick searches:</span>
                <button class="btn btn-secondary btn-sm" onclick="window.app.fillSearch('blue water bottle')">"blue water bottle"</button>
                <button class="btn btn-secondary btn-sm" onclick="window.app.fillSearch('black school backpack')">"black backpack"</button>
                <button class="btn btn-secondary btn-sm" onclick="window.app.fillSearch('wireless earphones')">"wireless earphones"</button>
                <button class="btn btn-secondary btn-sm" onclick="window.app.fillSearch('scientific calculator')">"scientific calculator"</button>
                <button class="btn btn-secondary btn-sm" onclick="window.app.fillSearch('gold wristwatch')">"gold wristwatch"</button>
                <button class="btn btn-secondary btn-sm" onclick="window.app.fillSearch('pencil case')">"pencil case"</button>
              </div>
            </div>
          ` : ''}

          <!-- ═══════ 2. VOICE SEARCH PANEL ═══════ -->
          ${isVoice ? `
            <div id="voice-search-panel" style="margin-bottom:16px;">
              <div style="background:linear-gradient(135deg, rgba(30,58,138,0.25), rgba(15,23,42,0.6)); border:1px solid rgba(56,189,248,0.3); border-radius:16px; padding:20px; text-align:center; margin-bottom:16px;">
                <!-- Language Selector -->
                <div style="display:flex; justify-content:flex-end; gap:6px; margin-bottom:12px;">
                  <button class="btn btn-secondary btn-sm" style="padding:3px 10px; font-size:11px; background:${(this.voiceLang || 'en-US') === 'en-US' ? 'var(--blue-primary)' : 'transparent'};" onclick="window.app.setFindVoiceLang('en-US')">
                    English
                  </button>
                  <button class="btn btn-secondary btn-sm" style="padding:3px 10px; font-size:11px; background:${(this.voiceLang || 'en-US') === 'ta-IN' ? 'var(--blue-primary)' : 'transparent'};" onclick="window.app.setFindVoiceLang('ta-IN')">
                    தமிழ்
                  </button>
                </div>

                <!-- Big Microphone Hub -->
                <div style="display:flex; flex-direction:column; align-items:center; gap:12px; margin-bottom:14px;">
                  <button id="voice-mic-main-btn" onclick="window.app.toggleVoiceSearchListening()" style="width:72px; height:72px; border-radius:50%; background:linear-gradient(135deg, #2563EB, #1D4ED8); border:3px solid #38BDF8; color:#fff; cursor:pointer; display:flex; align-items:center; justify-content:center; box-shadow:0 8px 24px rgba(37,99,235,0.4); transition:all 0.2s;" title="Click to Speak">
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="22"></line></svg>
                  </button>
                  <div id="voice-mic-status-label" style="font-size:13px; font-weight:700; color:#38BDF8;">
                    Click Microphone to Speak
                  </div>
                  <!-- Audio Visualizer Wave -->
                  <div id="voice-wave-mount" class="voice-wave-container" style="display:none;">
                    <div class="voice-wave-bar"></div>
                    <div class="voice-wave-bar"></div>
                    <div class="voice-wave-bar"></div>
                    <div class="voice-wave-bar"></div>
                    <div class="voice-wave-bar"></div>
                  </div>
                </div>

                <!-- Spoken Transcript / Query Bar -->
                <div style="max-width:650px; margin:0 auto 12px; position:relative;">
                  <input type="text" id="find-search-input" 
                         value="${currentQuery}"
                         placeholder="Spoken query transcript (e.g. 'I lost my blue water bottle near the basketball court')..." 
                         style="width:100%; background:rgba(0,0,0,0.5); border:1px solid rgba(56,189,248,0.4); border-radius:12px; padding:12px 42px 12px 16px; color:#fff; font-family:inherit; font-size:14px; text-align:center;" />
                  ${currentQuery ? `
                    <button onclick="window.app.clearSearch()" style="position:absolute; right:12px; top:50%; transform:translateY(-50%); background:none; border:none; color:var(--text-muted); cursor:pointer; font-size:16px;">✕</button>
                  ` : ''}
                </div>

                <div style="display:flex; justify-content:center; gap:8px;">
                  <button class="btn btn-primary btn-sm" onclick="window.app.triggerSearch({ speak: true })">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:6px; vertical-align:middle;"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>Run Spoken Search
                  </button>
                  <button class="btn btn-secondary btn-sm" onclick="window.app.speakCurrentResults()">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:6px; vertical-align:middle;"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>Read Results Aloud
                  </button>
                </div>
              </div>

              <!-- One-Click Spoken Query Presets -->
              <div style="background:rgba(0,0,0,0.25); border-radius:12px; padding:12px 16px;">
                <div style="font-size:12px; font-weight:700; color:var(--text-muted); margin-bottom:8px;">
                  Spoken Natural Language Presets (Click to speak & search):
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <button class="btn btn-secondary btn-sm" onclick="window.app.triggerVoicePreset('I lost my blue water bottle near the basketball court')">
                    "I lost my blue water bottle near the basketball court"
                  </button>
                  <button class="btn btn-secondary btn-sm" onclick="window.app.triggerVoicePreset('Lost my black school backpack in the library')">
                    "Lost my black school backpack in library"
                  </button>
                  <button class="btn btn-secondary btn-sm" onclick="window.app.triggerVoicePreset('Forgot my wireless earphones in the science lab')">
                    "Forgot wireless earphones in science lab"
                  </button>
                  <button class="btn btn-secondary btn-sm" onclick="window.app.triggerVoicePreset('Left my scientific calculator in examination hall')">
                    "Left scientific calculator in exam hall"
                  </button>
                  <button class="btn btn-secondary btn-sm" onclick="window.app.triggerVoicePreset('Lost my gold wristwatch in the gym locker')">
                    "Lost gold wristwatch in gym locker"
                  </button>
                </div>
              </div>
            </div>
          ` : ''}

          <!-- ═══════ 3. IMAGE SEARCH PANEL ═══════ -->
          ${isImage ? `
            <div id="image-search-panel" style="margin-bottom:16px;">
              <!-- Hidden Photo Input -->
              <input type="file" id="search-photo-input" accept="image/*" style="display:none;" />

              <!-- Active Photo Preview Card (if an image is active) -->
              ${this.activePhotoPreview ? `
                <div style="display:flex; gap:18px; align-items:center; background:linear-gradient(135deg, rgba(30,58,138,0.3), rgba(15,23,42,0.7)); border:1px solid rgba(56,189,248,0.4); border-radius:14px; padding:16px; margin-bottom:16px; flex-wrap:wrap;">
                  <div style="width:120px; height:120px; border-radius:12px; overflow:hidden; border:2px solid #38BDF8; background:#000; flex-shrink:0;">
                    <img src="${this.activePhotoPreview}" alt="Searched Lost Item" style="width:100%; height:100%; object-fit:cover;" />
                  </div>
                  <div style="flex:1; min-width:260px;">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                      <div>
                        <div style="font-size:11px; font-weight:800; color:#38BDF8; letter-spacing:0.06em; margin-bottom:2px;">
                          AI OPTICAL DETECTION RESULT
                        </div>
                        <div style="font-size:18px; font-weight:800; color:#fff; margin-bottom:4px;">
                          ${this.activePhotoSearch ? (this.activePhotoSearch.displayName || this.activePhotoSearch.name) : 'Scanned Item'}
                        </div>
                      </div>
                      <button class="btn btn-secondary btn-sm" onclick="window.app.clearActivePhoto()" style="padding:4px 10px; font-size:11px; color:#EF4444;">
                        ✕ Remove Photo
                      </button>
                    </div>

                    <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px; font-size:11px;">
                      <span style="background:rgba(56,189,248,0.15); border:1px solid rgba(56,189,248,0.3); padding:2px 8px; border-radius:6px; color:#38BDF8;">
                        Colour: ${this.activePhotoSearch ? this.activePhotoSearch.colour : 'Detected'}
                      </span>
                      <span style="background:rgba(56,189,248,0.15); border:1px solid rgba(56,189,248,0.3); padding:2px 8px; border-radius:6px; color:#38BDF8;">
                        Category: ${this.activePhotoSearch ? this.activePhotoSearch.category : 'General'}
                      </span>
                      ${this.activePhotoSearch && this.activePhotoSearch.ocrText ? `
                        <span style="background:rgba(16,185,129,0.15); border:1px solid rgba(16,185,129,0.3); padding:2px 8px; border-radius:6px; color:#34D399;">
                          OCR: "${this.activePhotoSearch.ocrText.slice(0, 20)}"
                        </span>
                      ` : ''}
                    </div>

                    <div style="display:flex; gap:8px;">
                      <button class="btn btn-primary btn-sm" onclick="document.getElementById('search-photo-input').click()">
                        Choose Different Photo
                      </button>
                      <button class="btn btn-secondary btn-sm" onclick="window.app.triggerCameraSearchSnapshot()">
                        Snap New Photo
                      </button>
                    </div>
                  </div>
                </div>
              ` : `
                <!-- Upload Drop Zone & Camera Actions -->
                <div style="border:2px dashed rgba(59,130,246,0.4); border-radius:16px; padding:24px 20px; text-align:center; background:rgba(11,31,74,0.3); margin-bottom:16px;">
                  <div style="margin-bottom:8px;">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
                  </div>
                  <div style="font-size:17px; font-weight:800; color:#fff; margin-bottom:4px;">Search by Lost Item Photograph</div>
                  <div style="font-size:13px; color:var(--text-muted); margin:0 auto 16px; max-width:440px; line-height:1.4;">
                    Upload a photograph or snap one with the camera. KANDAEN computer vision will analyze color, shape, and taxonomy to match stored items.
                  </div>
                  <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
                    <button class="btn btn-primary" onclick="document.getElementById('search-photo-input').click()">
                      Upload Image File
                    </button>
                    <button class="btn btn-secondary" onclick="window.app.triggerCameraSearchSnapshot()">
                      Snap with Camera
                    </button>
                  </div>
                </div>
              `}

              <!-- Quick Visual Test Presets -->
              <div style="background:rgba(0,0,0,0.25); border-radius:12px; padding:12px 16px;">
                <div style="font-size:12px; font-weight:700; color:var(--text-muted); margin-bottom:8px;">
                  Instant Visual Test Presets (One-click optical matching test):
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <button class="btn btn-secondary btn-sm" onclick="window.app.triggerImagePreset('bottle')">Test Blue Water Bottle</button>
                  <button class="btn btn-secondary btn-sm" onclick="window.app.triggerImagePreset('backpack')">Test Black Backpack</button>
                  <button class="btn btn-secondary btn-sm" onclick="window.app.triggerImagePreset('earphones')">Test Wireless Earphones</button>
                  <button class="btn btn-secondary btn-sm" onclick="window.app.triggerImagePreset('calculator')">Test Calculator</button>
                  <button class="btn btn-secondary btn-sm" onclick="window.app.triggerImagePreset('watch')">Test Gold Wristwatch</button>
                </div>
              </div>
            </div>
          ` : ''}

          <!-- Category Filter Pills -->
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; font-size:12px; border-top:1px solid var(--border-subtle); padding-top:14px;">
            <span style="color:var(--text-muted); font-weight:600;">Filter by Category:</span>
            <button class="btn btn-secondary btn-sm active-cat" data-cat="all" onclick="window.app.filterByCat('all', this)">All</button>
            <button class="btn btn-secondary btn-sm" data-cat="Sports Items" onclick="window.app.filterByCat('Sports Items', this)"><span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#10B981; margin-right:6px;"></span>Sports Items</button>
            <button class="btn btn-secondary btn-sm" data-cat="Personal Items" onclick="window.app.filterByCat('Personal Items', this)"><span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#8B5CF6; margin-right:6px;"></span>Personal Items</button>
            <button class="btn btn-secondary btn-sm" data-cat="Electronics" onclick="window.app.filterByCat('Electronics', this)"><span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#EC4899; margin-right:6px;"></span>Electronics</button>
            <button class="btn btn-secondary btn-sm" data-cat="Stationery" onclick="window.app.filterByCat('Stationery', this)"><span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#3B82F6; margin-right:6px;"></span>Stationery</button>
            <button class="btn btn-secondary btn-sm" data-cat="Valuables" onclick="window.app.filterByCat('Valuables', this)"><span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#F59E0B; margin-right:6px;"></span>Valuables</button>
          </div>
        </div>

        <!-- Search Results Mount -->
        <div id="find-results-mount"></div>
      </div>
    `;

    // Bind Search Input Listeners (Text & Voice)
    const searchInput = document.getElementById('find-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        this.lastSearchQuery = searchInput.value;
        this.triggerSearch();
      });
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          this.lastSearchQuery = searchInput.value;
          this.triggerSearch({ speak: isVoice });
        }
      });
    }

    // Bind Image File Input Listener
    const photoInput = document.getElementById('search-photo-input');
    if (photoInput) {
      photoInput.addEventListener('change', async (e) => {
        if (e.target.files && e.target.files[0]) {
          await this.handleSearchPhotoUpload(e.target.files[0]);
        }
      });
    }

    // Execute Search with initial criteria
    this.triggerSearch({ photoSearch: this.activePhotoSearch });
  }

  switchSearchMode(mode) {
    this.searchMode = mode;
    if (mode === 'image') {
      this.lastSearchQuery = '';
    } else {
      this.activePhotoSearch = null;
      this.activePhotoPreview = null;
    }
    const container = document.getElementById('desktop-screen-content');
    if (container) {
      this.renderFind(container);
    }
  }

  fillSearch(term, speak = false) {
    const input = document.getElementById('find-search-input');
    if (input) {
      input.value = term;
    }
    this.lastSearchQuery = term;
    this.triggerSearch({ query: term, speak });
  }

  clearSearch() {
    const input = document.getElementById('find-search-input');
    if (input) {
      input.value = '';
    }
    this.lastSearchQuery = '';
    this.activePhotoSearch = null;
    this.activePhotoPreview = null;
    this.triggerSearch();
  }

  setFindVoiceLang(lang) {
    this.voiceLang = lang;
    window.searchService.selectedLang = lang;
    this.showToast(lang === 'ta-IN' ? 'குரல் மொழி: தமிழ்' : 'Voice language: English');
    const container = document.getElementById('desktop-screen-content');
    if (container) this.renderFind(container);
  }

  toggleVoiceSearchListening() {
    const micBtn = document.getElementById('voice-mic-main-btn');
    const statusLabel = document.getElementById('voice-mic-status-label');
    const waveMount = document.getElementById('voice-wave-mount');
    const searchInput = document.getElementById('find-search-input');

    if (window.searchService.isListening) {
      window.searchService.stopVoiceSearch();
      if (micBtn) {
        micBtn.classList.remove('mic-pulsing');
        micBtn.style.background = 'linear-gradient(135deg, #2563EB, #1D4ED8)';
      }
      if (statusLabel) statusLabel.textContent = 'Click Microphone to Speak';
      if (waveMount) waveMount.style.display = 'none';
    } else {
      if (micBtn) {
        micBtn.classList.add('mic-pulsing');
      }
      if (statusLabel) statusLabel.textContent = 'Listening... Speak clearly now: "I lost my..."';
      if (waveMount) waveMount.style.display = 'flex';

      const started = window.searchService.startVoiceSearch(
        (interim) => {
          if (searchInput) searchInput.value = interim;
          if (statusLabel) statusLabel.textContent = `Hearing: "${interim}"...`;
        },
        (finalText) => {
          if (searchInput) searchInput.value = finalText;
          if (micBtn) {
            micBtn.classList.remove('mic-pulsing');
            micBtn.style.background = 'linear-gradient(135deg, #2563EB, #1D4ED8)';
          }
          if (statusLabel) statusLabel.textContent = `Transcribed: "${finalText}"`;
          if (waveMount) waveMount.style.display = 'none';
          this.lastSearchQuery = finalText;
          this.triggerSearch({ query: finalText, speak: true });
          this.showToast(`Voice transcribed: "${finalText}"`);
        },
        (err) => {
          if (micBtn) {
            micBtn.classList.remove('mic-pulsing');
            micBtn.style.background = 'linear-gradient(135deg, #2563EB, #1D4ED8)';
          }
          if (statusLabel) statusLabel.textContent = 'Microphone standby. Use voice presets below.';
          if (waveMount) waveMount.style.display = 'none';
          this.showToast(err);
        }
      );

      if (!started) {
        if (micBtn) micBtn.classList.remove('mic-pulsing');
        if (waveMount) waveMount.style.display = 'none';
      }
    }
  }

  triggerVoicePreset(phrase) {
    const searchInput = document.getElementById('find-search-input');
    const statusLabel = document.getElementById('voice-mic-status-label');
    if (searchInput) searchInput.value = phrase;
    if (statusLabel) statusLabel.textContent = `Spoken Voice Query: "${phrase}"`;
    this.lastSearchQuery = phrase;
    this.showToast(`Spoken: "${phrase}"`);
    this.triggerSearch({ query: phrase, speak: true });
  }

  speakCurrentResults() {
    const results = this.lastSearchResults || [];
    window.searchService.speakSearchResult(results.length, results[0], this.voiceLang || 'en-US');
  }

  filterByCat(cat, btn) {
    this.selectedCategory = cat;
    document.querySelectorAll('[data-cat]').forEach(b => {
      b.style.background = 'rgba(255,255,255,0.07)';
      b.style.borderColor = 'var(--border-subtle)';
    });
    if (btn) {
      btn.style.background = 'var(--blue-primary)';
      btn.style.borderColor = 'var(--blue-light)';
    }
    this.triggerSearch();
  }

  async handleSearchPhotoUpload(file) {
    this.showToast('Analyzing uploaded photo with KANDAEN Computer Vision...');
    this.lastSearchQuery = '';
    const dataUrl = await window.camera.readFileAsDataURL(file);
    const result = await window.aiScanner.analyze(dataUrl, null, null, file.name);
    this.activePhotoSearch = result;
    this.activePhotoPreview = dataUrl;
    this.showToast(`Identified visually: "${result.displayName || result.name}"`);
    const container = document.getElementById('desktop-screen-content');
    if (container) this.renderFind(container);
  }

  triggerImagePreset(key) {
    const presets = {
      bottle: {
        name: 'Water Bottle',
        displayName: 'Blue Water Bottle',
        colour: 'Blue',
        category: 'Sports Items',
        url: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800&h=800&fit=crop&auto=format',
        candidates: ['Water Bottle']
      },
      backpack: {
        name: 'School Backpack',
        displayName: 'Black School Backpack',
        colour: 'Black',
        category: 'Personal Items',
        url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&h=800&fit=crop&auto=format',
        candidates: ['School Backpack']
      },
      earphones: {
        name: 'Wireless Earphones',
        displayName: 'Silver Wireless Earphones',
        colour: 'Silver',
        category: 'Electronics',
        url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&h=800&fit=crop&auto=format',
        candidates: ['Wireless Earphones']
      },
      calculator: {
        name: 'Scientific Calculator',
        displayName: 'Scientific Calculator fx-570',
        colour: 'Black',
        category: 'Electronics',
        url: 'https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?w=800&h=800&fit=crop&auto=format',
        candidates: ['Calculator', 'Scientific Calculator']
      },
      watch: {
        name: 'Gold Wristwatch',
        displayName: 'Analog Gold Wristwatch',
        colour: 'Gold',
        category: 'Valuables',
        url: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800&h=800&fit=crop&auto=format',
        candidates: ['Gold Wristwatch', 'Wristwatch']
      }
    };

    const preset = presets[key];
    if (!preset) return;

    this.lastSearchQuery = '';
    this.activePhotoSearch = preset;
    this.activePhotoPreview = preset.url;
    this.showToast(`Loaded visual test item: "${preset.displayName}"`);
    const container = document.getElementById('desktop-screen-content');
    if (container) this.renderFind(container);
  }

  async triggerCameraSearchSnapshot() {
    this.showToast('Starting camera snapshot for visual search...');
    try {
      if (window.camera.stream && window.camera.activeVideoEl) {
        const snapshot = window.camera.captureFrame(window.camera.activeVideoEl);
        const result = await window.aiScanner.analyze(snapshot);
        this.activePhotoSearch = result;
        this.activePhotoPreview = snapshot;
        const container = document.getElementById('desktop-screen-content');
        if (container) this.renderFind(container);
      } else {
        const photoInput = document.getElementById('search-photo-input');
        if (photoInput) photoInput.click();
      }
    } catch (e) {
      console.warn('Camera snapshot error:', e);
      const photoInput = document.getElementById('search-photo-input');
      if (photoInput) photoInput.click();
    }
  }

  clearActivePhoto() {
    this.activePhotoSearch = null;
    this.activePhotoPreview = null;
    const container = document.getElementById('desktop-screen-content');
    if (container) this.renderFind(container);
  }

  triggerSearch(options = {}) {
    const input = document.getElementById('find-search-input');
    const query = options.query !== undefined ? options.query : (input ? input.value : (this.lastSearchQuery || ''));
    const photoSearch = options.photoSearch !== undefined ? options.photoSearch : (this.activePhotoSearch || null);

    const results = window.searchService.searchItems({
      query,
      category: this.selectedCategory || 'all',
      photoSearch
    });

    this.lastSearchResults = results;
    const mount = document.getElementById('find-results-mount');
    window.searchService.renderResults(mount, results, { query, photoSearch });

    if (options.speak) {
      window.searchService.speakSearchResult(results.length, results[0], this.voiceLang || 'en-US');
    }
  }

  // ─── Screen: Possible Match (STEP 5 & User Specification) ───────────────────
  renderMatch(container, params = {}) {
    const item = params.itemId
      ? window.store.getItemById(params.itemId)
      : (this.selectedItemForMatch || window.store.getAllItems()[0]);

    if (!item) return;
    this.selectedItemForMatch = item;

    const confidence = item.confidence || 91;
    const slotNum = item.slot.replace(/[A-Z]/i, '');

    container.innerHTML = `
      <div class="fade-slide" style="max-width: 980px; margin: 0 auto;">
        <!-- Header Banner matching Section 4 specification -->
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; background:rgba(11,31,74,0.6); border:1px solid var(--border-subtle); border-radius:14px; padding:14px 20px;">
          <div>
            <div style="font-size:18px; font-weight:800; color:#fff; display:flex; align-items:center; gap:8px;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              <span>POSSIBLE MATCH FOUND</span>
            </div>
            <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
              KANDAEN presents possible matches based on optical taxonomy. Ownership is confirmed via staff verification.
            </div>
          </div>
          <div style="background:rgba(56,189,248,0.15); border:1px solid rgba(56,189,248,0.4); color:#38BDF8; font-family:'DM Mono', monospace; font-size:16px; font-weight:800; padding:6px 14px; border-radius:10px;">
            ${confidence}% Possible Match
          </div>
        </div>

        <div class="match-comparison-grid">
          <!-- Left: Actual Photograph of Found Item -->
          <div class="k-card" style="padding:18px;">
            <div style="font-size:11px; font-weight:700; color:var(--text-muted); letter-spacing:0.06em; margin-bottom:10px;">
              [ ACTUAL PHOTO OF FOUND ITEM ]
            </div>

            <div class="match-photo-frame" style="margin-bottom:14px;">
              <img src="${item.photo}" alt="${item.name}" />
              <div style="position:absolute; bottom:12px; left:12px; right:12px; background:rgba(6,15,38,0.88); backdrop-filter:blur(8px); border-radius:10px; padding:8px 14px; display:flex; justify-content:space-between; align-items:center;">
                <span style="font-family:'DM Mono', monospace; font-size:12px; color:var(--blue-light); font-weight:700;">${item.id}</span>
                <span style="font-size:12px; color:#fff;">Rack ${item.rack} &bull; Slot ${slotNum}</span>
              </div>
            </div>

            <div style="font-size:18px; font-weight:800; color:#fff; margin-bottom:4px;">${item.name}</div>
            <div style="font-size:13px; color:var(--text-muted); margin-bottom:14px;">${item.description || 'Verified match item recorded in school lost and found.'}</div>
          </div>

          <!-- Right: Telemetry & Voice Assistance Player -->
          <div class="k-card" style="display:flex; flex-direction:column; justify-content:space-between;">
            <div>
              <!-- Voice Assistance Box (Section 5 Requirement) -->
              <div style="background:linear-gradient(135deg, rgba(37,99,235,0.15), rgba(168,85,247,0.15)); border:1px solid rgba(59,130,246,0.35); border-radius:14px; padding:16px; margin-bottom:20px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                  <div style="font-size:13px; font-weight:800; color:#fff; display:flex; align-items:center; gap:6px;">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="22"></line></svg>
                    <span>Voice Assistance Output</span>
                  </div>
                  <!-- Language Toggle -->
                  <div style="display:flex; gap:4px;">
                    <button class="btn btn-secondary btn-sm" id="voice-lang-en" style="padding:3px 8px; font-size:11px; background:${this.voiceLang === 'en-US' ? 'var(--blue-primary)' : 'transparent'};" onclick="window.app.setVoiceLang('en-US')">
                      English
                    </button>
                    <button class="btn btn-secondary btn-sm" id="voice-lang-ta" style="padding:3px 8px; font-size:11px; background:${this.voiceLang === 'ta-IN' ? 'var(--blue-primary)' : 'transparent'};" onclick="window.app.setVoiceLang('ta-IN')">
                      தமிழ்
                    </button>
                  </div>
                </div>

                <div id="voice-quote-text" style="font-size:12px; color:#E2E8F0; line-height:1.5; font-style:italic; margin-bottom:12px; background:rgba(0,0,0,0.25); padding:10px; border-radius:8px;">
                  "A possible match has been found. Please check the photograph. The item was found at the ${item.place} and is stored in Rack ${item.rack}, Slot ${slotNum}."
                </div>

                <button class="btn btn-primary btn-sm" id="play-tts-btn" style="width:100%; display:flex; align-items:center; justify-content:center; gap:6px;" onclick="window.app.playVoiceAssistance('${item.id}')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
                  <span>Listen Aloud</span>
                </button>
              </div>

              <!-- Item Specifications Matching Section 4 Spec -->
              <div style="background:rgba(255,255,255,0.03); border:1px solid var(--border-subtle); border-radius:12px; padding:16px; margin-bottom:20px; font-size:13px; line-height:1.7;">
                <div><span style="color:var(--text-muted);">Category:</span> <strong style="color:#fff;">${item.category}</strong></div>
                <div><span style="color:var(--text-muted);">Item:</span> <strong style="color:#fff;">${item.name}</strong></div>
                <div><span style="color:var(--text-muted);">Colour:</span> <strong style="color:#fff;">${item.colour}</strong></div>
                <div><span style="color:var(--text-muted);">Approximate Size:</span> <strong style="color:#fff;">${item.size || 'Medium'}</strong></div>
                <div><span style="color:var(--text-muted);">Place Found:</span> <strong style="color:#fff;">${item.place}</strong></div>
                <div><span style="color:var(--text-muted);">Date Found:</span> <strong style="color:#fff;">${item.foundDate}</strong></div>
                <div><span style="color:var(--text-muted);">Stored At:</span> <strong style="color:#38BDF8;">Rack ${item.rack} &rarr; Slot ${slotNum}</strong></div>
                <div><span style="color:var(--text-muted);">Item ID:</span> <strong style="font-family:'DM Mono', monospace; color:var(--blue-light);">${item.id}</strong></div>
              </div>
            </div>

            <!-- Action Buttons Matching Section 4 Specification -->
            <div style="display:flex; gap:12px;">
              <button class="btn btn-secondary" style="flex:1;" onclick="window.app.navigate('find')">
                “Not my item”
              </button>
              <button class="btn btn-primary" style="flex:1.5; padding:14px;" onclick="window.app.navigate('claim', { itemId: '${item.id}' })">
                “This is my item” &rarr;
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  setVoiceLang(lang) {
    this.voiceLang = lang;
    const btnEn = document.getElementById('voice-lang-en');
    const btnTa = document.getElementById('voice-lang-ta');
    const quote = document.getElementById('voice-quote-text');
    const item = this.selectedItemForMatch;
    if (!item) return;

    const slotNum = item.slot.replace(/[A-Z]/i, '');

    if (btnEn) btnEn.style.background = lang === 'en-US' ? 'var(--blue-primary)' : 'transparent';
    if (btnTa) btnTa.style.background = lang === 'ta-IN' ? 'var(--blue-primary)' : 'transparent';

    if (quote) {
      if (lang === 'ta-IN') {
        quote.textContent = `"பொருந்தக்கூடிய பொருள் ஒன்று கண்டறியப்பட்டுள்ளது. தயவுசெய்து புகைப்படத்தை சரிபார்க்கவும். இப்பொருள் ${item.place} பகுதியில் கண்டெடுக்கப்பட்டு, ரேக் ${item.rack}, ஸ்லாட் ${slotNum}-ல் வைக்கப்பட்டுள்ளது."`;
      } else {
        quote.textContent = `"A possible match has been found. Please check the photograph. The item was found at the ${item.place} and is stored in Rack ${item.rack}, Slot ${slotNum}."`;
      }
    }
  }

  playVoiceAssistance(itemId) {
    const item = window.store.getItemById(itemId);
    if (!item) return;

    const btn = document.getElementById('play-tts-btn');
    if (btn) btn.innerHTML = 'Speaking announcement...';

    window.searchService.speakMatchAnnouncement(
      item,
      this.voiceLang || 'en-US',
      () => {
        if (btn) btn.innerHTML = 'Playing Audio...';
      },
      () => {
        if (btn) btn.innerHTML = `
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:6px; vertical-align:middle;"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
          <span>Listen Aloud</span>
        `;
      }
    );
  }

  // ─── Screen: Claim, Owner Verification & Return (STEP 6) ─────────────────────
  renderClaim(container, params = {}) {
    const mount = document.createElement('div');
    mount.id = 'claim-screen-body';
    mount.className = 'fade-slide';
    container.innerHTML = '';
    container.appendChild(mount);

    const targetId = params.itemId || (this.selectedItemForMatch ? this.selectedItemForMatch.id : window.store.getAllItems()[0].id);
    window.claimFlow.renderClaimScreen(mount, targetId);
  }

  // ─── Mobile Shell Rendering ──────────────────────────────────────────────────
  renderMobileScreen(screenId, params = {}) {
    const mobileBody = document.getElementById('mobile-screen-body');
    if (!mobileBody) return;

    mobileBody.innerHTML = '';
    const container = document.createElement('div');
    container.style.padding = '18px';
    mobileBody.appendChild(container);

    this.renderDesktopScreen(screenId, params);
    const content = document.getElementById('desktop-screen-content');
    if (content) {
      mobileBody.innerHTML = content.innerHTML;
    }
  }

  bindGlobalEvents() {
    // Mode Switcher Buttons
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.setViewport(btn.getAttribute('data-mode'));
      });
    });

    // Desktop Nav Items
    document.querySelectorAll('.desktop-sidebar .nav-item-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.navigate(btn.getAttribute('data-screen'));
      });
    });

    // Mobile Nav Items
    document.querySelectorAll('.mobile-bottom-nav .mobile-nav-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        this.navigate(tab.getAttribute('data-screen'));
      });
    });
  }

  showToast(message, duration = 3000) {
    let toast = document.getElementById('kandaen-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'kandaen-toast';
      toast.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        background: rgba(11, 31, 74, 0.96);
        color: #fff;
        border: 1px solid rgba(59, 130, 246, 0.45);
        border-radius: 12px;
        padding: 12px 20px;
        font-size: 13px;
        font-weight: 600;
        box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        backdrop-filter: blur(12px);
        z-index: 9999;
        display: flex;
        align-items: center;
        gap: 10px;
        transition: all 0.3s ease;
        opacity: 0;
        transform: translateY(10px);
      `;
      document.body.appendChild(toast);
    }

    toast.innerHTML = `<span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#38BDF8; flex-shrink:0;"></span> <span>${message}</span>`;
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';

    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
    }, duration);
  }

  loadCurated300() {
    if (window.store && window.store.loadCuratedSeeds) {
      const count = window.store.loadCuratedSeeds(true);
      this.showToast(`Successfully loaded ${count} curated school lost & found records!`);
      this.updateSidebarBadges();
      this.refreshCurrentScreen();
    }
  }

  quickClaimAndDelete(itemId) {
    const item = window.store.getItemById(itemId);
    if (!item) return;
    if (confirm(`Confirm in-person handover: mark "${item.name}" (${item.id}) as claimed and delete from registered list?`)) {
      window.store.submitClaim(itemId, {
        name: 'In-Person Student Claimant',
        studentId: 'Verified at Desk',
        studentClass: 'Desk Handover',
        contact: 'School Office',
        proof: 'Item identified and verified by duty officer'
      });
      this.showToast(`Item ${itemId} claimed and deleted from registered list. Slot released.`);
      this.updateSidebarBadges();
      this.refreshCurrentScreen();
    }
  }

  deleteRegisteredItem(itemId) {
    const item = window.store.getItemById(itemId);
    if (!item) return;
    if (confirm(`Delete "${item.name}" (${item.id}) from the registered list?`)) {
      window.store.deleteFromRegisteredList(itemId);
      this.showToast(`Item ${itemId} deleted from registered list.`);
      this.updateSidebarBadges();
      this.refreshCurrentScreen();
    }
  }

  resetData() {
    if (confirm('Reset KANDAEN database to initial sample items?')) {
      window.store.resetToDefaults();
      this.showToast('Database reset to sample state.');
      this.navigate('dashboard');
    }
  }

  clearAllObjects() {
    if (confirm('Clear all registered objects? This will empty all racks and remove all active items from the database.')) {
      window.store.clearAllItems();
      this.showToast('All registered objects cleared. All racks are now empty.');
      this.updateSidebarBadges();
      this.refreshCurrentScreen();
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.app = new KandaenApp();
});
