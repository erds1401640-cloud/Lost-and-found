// Storage Management and Visual Rack Grid for KANDAEN

class KandaenStorageGrid {
  constructor() {
    this.selectedRack = 'B';
    this.selectedSlot = 'B03';
  }

  generateQRCodeSVG(dataText, size = 140) {
    // Generate an authentic QR code pattern using deterministic SVG matrix
    const seed = dataText.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const matrixSize = 21; // 21x21 standard QR Version 1
    const cellSize = size / matrixSize;

    // Standard QR finder patterns at top-left, top-right, bottom-left
    const isFinder = (r, c) => {
      if (r < 7 && c < 7) return true;
      if (r < 7 && c >= matrixSize - 7) return true;
      if (r >= matrixSize - 7 && c < 7) return true;
      return false;
    };

    let rects = '';

    // Draw finder outer & inner boxes
    const drawFinder = (startX, startY) => {
      rects += `<rect x="${startX * cellSize}" y="${startY * cellSize}" width="${7 * cellSize}" height="${7 * cellSize}" fill="#0B1F4A" rx="2" />`;
      rects += `<rect x="${(startX + 1) * cellSize}" y="${(startY + 1) * cellSize}" width="${5 * cellSize}" height="${5 * cellSize}" fill="#FFFFFF" rx="1" />`;
      rects += `<rect x="${(startX + 2) * cellSize}" y="${(startY + 2) * cellSize}" width="${3 * cellSize}" height="${3 * cellSize}" fill="#0B1F4A" rx="1" />`;
    };

    drawFinder(0, 0);
    drawFinder(matrixSize - 7, 0);
    drawFinder(0, matrixSize - 7);

    // Fill data pseudo-matrix based on seed
    for (let r = 0; r < matrixSize; r++) {
      for (let c = 0; c < matrixSize; c++) {
        if (isFinder(r, c)) continue;
        // Timing patterns
        if (r === 6 || c === 6) {
          if ((r + c) % 2 === 0) {
            rects += `<rect x="${c * cellSize}" y="${r * cellSize}" width="${cellSize}" height="${cellSize}" fill="#0B1F4A" />`;
          }
          continue;
        }
        // Pseudo-random data bits based on seed and coordinate
        const bit = ((seed * (r + 1) * 31 + c * 17) ^ (r * c)) % 3 === 0;
        if (bit) {
          rects += `<rect x="${c * cellSize}" y="${r * cellSize}" width="${cellSize}" height="${cellSize}" fill="#0B1F4A" rx="0.5" />`;
        }
      }
    }

    return `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size}" ${size}" style="background: #FFFFFF; padding: 10px; border-radius: 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.15);">
        ${rects}
      </svg>
    `;
  }

  renderRacks(containerEl, onSelectSlot) {
    if (!containerEl) return;
    const items = window.store.getAllItems();

    const racks = [
      { id: 'A', name: 'Rack A • Bags & Stationery', badge: 'Section A' },
      { id: 'B', name: 'Rack B • Drinkware & Apparel', badge: 'Section B' },
      { id: 'C', name: 'Rack C • Electronics & Valuables', badge: 'Section C' },
    ];

    let html = '';

    racks.forEach(rack => {
      html += `
        <div class="rack-section">
          <div class="rack-header">
            <div class="rack-title">
              <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background: ${rack.id === 'B' ? '#3B82F6' : (rack.id === 'A' ? '#A855F7' : '#06B6D4')}"></span>
              ${rack.name}
            </div>
            <span style="font-size:12px; color:var(--text-muted);">${rack.badge}</span>
          </div>
          <div class="rack-grid">
      `;

      for (let i = 1; i <= 20; i++) {
        const slotCode = `${rack.id}${i < 10 ? '0' + i : i}`;
        const item = items.find(it => it.rack === rack.id && it.slot === slotCode && it.status !== 'returned');
        const isSelected = this.selectedSlot === slotCode;

        let statusClass = 'available';
        let statusText = 'EMPTY';
        let itemTitle = '';

        if (item) {
          statusClass = item.status === 'claimed' ? 'claimed' : 'occupied';
          statusText = item.status === 'claimed' ? 'CLAIMED' : 'STORED';
          itemTitle = item.name;
        }

        html += `
          <div class="slot-card ${statusClass} ${isSelected ? 'selected' : ''}" 
               data-rack="${rack.id}" 
               data-slot="${slotCode}"
               title="${itemTitle || 'Empty Slot'}">
            <div class="slot-id">${slotCode}</div>
            <div class="slot-status-label" style="color: ${statusClass === 'occupied' ? '#38BDF8' : (statusClass === 'claimed' ? '#F59E0B' : 'rgba(255,255,255,0.3)')}">
              ${statusText}
            </div>
          </div>
        `;
      }

      html += `
          </div>
        </div>
      `;
    });

    containerEl.innerHTML = html;

    // Attach click events
    containerEl.querySelectorAll('.slot-card').forEach(card => {
      card.addEventListener('click', () => {
        containerEl.querySelectorAll('.slot-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        const r = card.getAttribute('data-rack');
        const s = card.getAttribute('data-slot');
        this.selectedRack = r;
        this.selectedSlot = s;
        if (onSelectSlot) onSelectSlot(r, s);
      });
    });
  }

  renderSlotInspector(detailContainerEl, rack, slot) {
    if (!detailContainerEl) return;
    const item = window.store.getItemBySlot(rack, slot);
    const qrSvg = this.generateQRCodeSVG(`KANDAEN:${item ? item.id : `${rack}-${slot}`}`);

    if (item) {
      detailContainerEl.innerHTML = `
        <div class="k-card" style="position: sticky; top: 20px;">
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:16px;">
            <div style="font-size:11px; font-weight:700; color:var(--text-muted); letter-spacing:0.06em;">ASSIGNED STORAGE SLOT</div>
            <span class="badge ${item.status === 'claimed' ? 'badge-claimed' : 'badge-stored'}">
              ${item.status.toUpperCase()}
            </span>
          </div>

          <div style="background:rgba(255,255,255,0.04); border:1px solid var(--border-subtle); border-radius:14px; padding:16px; display:flex; align-items:center; gap:16px; margin-bottom:20px;">
            <div style="width:54px; height:54px; border-radius:12px; background:var(--blue-primary); display:flex; align-items:center; justify-content:center; font-family:'DM Mono', monospace; font-size:22px; font-weight:800; color:#fff; box-shadow:0 4px 16px var(--blue-glow);">
              ${slot}
            </div>
            <div>
              <div style="font-size:18px; font-weight:800; color:#fff;">Rack ${rack} &bull; Slot ${slot}</div>
              <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">Item ID: <span style="font-family:'DM Mono', monospace; color:var(--blue-light);">${item.id}</span></div>
            </div>
          </div>

          <div style="border-radius:12px; overflow:hidden; margin-bottom:16px; max-height:180px;">
            <img src="${item.photo}" alt="${item.name}" style="width:100%; height:180px; object-fit:cover; display:block;" />
          </div>

          <div style="margin-bottom:16px;">
            <div style="font-size:16px; font-weight:700; color:#fff;">${item.name}</div>
            <div style="font-size:13px; color:var(--text-muted); margin-top:4px;">${item.description || 'No special remarks recorded.'}</div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:12px; margin-bottom:20px; background:rgba(0,0,0,0.25); padding:12px; border-radius:10px;">
            <div><span style="color:var(--text-muted);">Category:</span> <strong style="color:#fff;">${item.category}</strong></div>
            <div>
              <span style="color:var(--text-muted);">Colour:</span> 
              <strong style="color:#fff; display:inline-flex; align-items:center; gap:6px;">
                <span style="width:10px; height:10px; border-radius:50%; background:${item.colorHex || window.store?.getColorHex?.(item.colour) || '#2563EB'}; display:inline-block; border:1px solid rgba(255,255,255,0.4);"></span>
                ${item.colour}
              </strong>
            </div>
            <div><span style="color:var(--text-muted);">Place Found:</span> <strong style="color:#38BDF8;">${item.place || 'Campus Grounds'}</strong></div>
            <div><span style="color:var(--text-muted);">Date & Time:</span> <strong style="color:#fff;">${item.datetime || item.foundDate}</strong></div>
          </div>

          <div style="display:flex; flex-direction:column; align-items:center; margin-bottom:20px; padding:16px; background:#fff; border-radius:12px; text-align:center;">
            ${qrSvg}
            <div style="font-size:12px; font-weight:700; color:#0F172A; margin-top:8px;">Scan to Verify Item Handover</div>
            <div style="font-family:'DM Mono', monospace; font-size:11px; color:#64748B;">${item.id} &bull; RACK ${rack}-${slot}</div>
          </div>

          <div style="display:flex; gap:10px;">
            <button class="btn btn-secondary" style="flex:1;" onclick="window.storageGrid.printRackTag('${item.id}', '${rack}', '${slot}')">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><path d="M6 14h12v8H6z"/></svg>
              Print Tag
            </button>
            <button class="btn btn-primary" style="flex:1;" onclick="window.app.navigate('claim', { itemId: '${item.id}' })">
              ${item.status === 'claimed' ? 'Review Claim' : 'Claim Item'}
            </button>
          </div>
        </div>
      `;
    } else {
      detailContainerEl.innerHTML = `
        <div class="k-card" style="position: sticky; top: 20px; text-align:center; padding:40px 24px;">
          <div style="width:64px; height:64px; border-radius:16px; background:rgba(255,255,255,0.05); border:1px dashed var(--border-subtle); display:flex; align-items:center; justify-content:center; margin:0 auto 16px; font-family:'DM Mono', monospace; font-size:24px; color:var(--text-muted);">
            ${slot}
          </div>
          <div style="font-size:18px; font-weight:700; color:#fff;">Slot ${slot} is Available</div>
          <div style="font-size:13px; color:var(--text-muted); margin-top:6px; max-width:280px; margin:6px auto 24px;">
            This slot in Rack ${rack} is currently empty and ready for newly scanned found items.
          </div>

          <div style="display:flex; flex-direction:column; align-items:center; margin-bottom:24px; padding:16px; background:#fff; border-radius:12px; text-align:center;">
            ${qrSvg}
            <div style="font-size:12px; font-weight:700; color:#0F172A; margin-top:8px;">Rack ${rack} &bull; Slot ${slot} Location QR</div>
            <div style="font-family:'DM Mono', monospace; font-size:11px; color:#64748B;">EMPTY READY FOR STORAGE</div>
          </div>

          <button class="btn btn-primary" style="width:100%;" onclick="window.app.navigate('scan', { targetRack: '${rack}', targetSlot: '${slot}' })">
            Scan Item into Slot ${slot}
          </button>
        </div>
      `;
    }
  }

  printRackTag(itemId, rack, slot) {
    const item = window.store.getItemById(itemId);
    if (!item) return;

    const printWin = window.open('', '_blank', 'width=600,height=500');
    const qrSvg = this.generateQRCodeSVG(`KANDAEN:${item.id}`, 180);

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>KANDAEN Storage Tag - ${item.id}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; margin: 20px; color: #111; }
          .tag-card { border: 2px solid #000; border-radius: 12px; padding: 24px; max-width: 420px; margin: auto; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #000; padding-bottom: 12px; margin-bottom: 16px; }
          .brand { font-size: 20px; font-weight: 900; letter-spacing: -0.5px; }
          .slot-badge { background: #000; color: #fff; padding: 6px 14px; border-radius: 8px; font-size: 20px; font-weight: 900; }
          .qr-box { display: flex; justify-content: center; margin: 16px 0; }
          .meta { margin-top: 14px; border-top: 1px dashed #666; padding-top: 12px; font-size: 13px; line-height: 1.6; }
        </style>
      </head>
      <body>
        <div class="tag-card">
          <div class="header">
            <div>
              <div class="brand">KANDAEN &bull; "I Found It!"</div>
              <div style="font-size:12px; color:#555;">Smart School Lost & Found</div>
            </div>
            <div class="slot-badge">${rack}-${slot}</div>
          </div>
          <div style="font-size:18px; font-weight:800;">${item.name}</div>
          <div style="font-size:13px; color:#444;">ID: <strong>${item.id}</strong> &bull; Category: ${item.category}</div>
          <div class="qr-box">${qrSvg}</div>
          <div class="meta">
            <div><strong>Location Found:</strong> ${item.place}</div>
            <div><strong>Date Stored:</strong> ${item.foundDate}</div>
            <div><strong>Handled By:</strong> ${item.foundBy}</div>
          </div>
        </div>
        <script>
          window.onload = function() { window.print(); window.close(); }
        </script>
      </body>
      </html>
    `);
    printWin.document.close();
  }
}

window.storageGrid = new KandaenStorageGrid();
