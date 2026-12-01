// Claim and Return Verification Workflow for KANDAEN

class KandaenClaimFlow {
  constructor() {}

  renderClaimScreen(containerEl, itemId) {
    if (!containerEl) return;
    const item = window.store.getItemById(itemId) || window.store.getAllItems()[0];
    if (!item) return;

    if (item.status === 'returned') {
      this.renderReturnedReceipt(containerEl, item);
      return;
    }

    const isPendingStaff = item.status === 'claimed';
    const slotNum = item.slot.replace(/[A-Z]/i, '');

    containerEl.innerHTML = `
      <div style="max-width: 920px; margin: 0 auto;">
        <!-- Flow Step Header -->
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:20px; padding-bottom:16px; border-bottom:1px solid var(--border-subtle);">
          <div>
            <div style="font-size:20px; font-weight:800; color:#fff;">
              ${isPendingStaff ? 'STEP 6B — Staff Handover Approval' : 'STEP 6A — Owner Verification'}
            </div>
            <div style="font-size:13px; color:var(--text-muted); margin-top:2px;">
              AI only suggests a possible match. Physical verification and staff sign-off prevent incorrect ownership decisions.
            </div>
          </div>
          <span class="badge ${isPendingStaff ? 'badge-claimed' : 'badge-stored'}">
            ${item.status.toUpperCase()}
          </span>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1.3fr; gap:24px;">
          <!-- Item Summary Card -->
          <div class="k-card">
            <div style="font-size:11px; font-weight:700; color:var(--text-muted); letter-spacing:0.06em; margin-bottom:12px;">
              [ ACTUAL PHOTO OF FOUND ITEM ]
            </div>
            <div style="border-radius:12px; overflow:hidden; margin-bottom:14px; height:180px;">
              <img src="${item.photo}" alt="${item.name}" style="width:100%; height:100%; object-fit:cover;" />
            </div>
            <div style="font-size:18px; font-weight:800; color:#fff; margin-bottom:2px;">${item.name}</div>
            <div style="font-family:'DM Mono', monospace; font-size:12px; color:var(--blue-light); margin-bottom:12px;">${item.id}</div>

            <div style="background:rgba(255,255,255,0.03); border:1px solid var(--border-subtle); border-radius:10px; padding:12px; font-size:12px; line-height:1.7; margin-bottom:16px;">
              <div><strong style="color:#94A3B8;">Physical Storage:</strong> <strong style="color:#38BDF8;">Rack ${item.rack} &rarr; Slot ${slotNum}</strong></div>
              <div><strong style="color:#94A3B8;">Category:</strong> ${item.category}</div>
              <div><strong style="color:#94A3B8;">Colour:</strong> ${item.colour}</div>
              <div><strong style="color:#94A3B8;">Approximate Size:</strong> ${item.size || 'Medium'}</div>
              <div><strong style="color:#94A3B8;">Place Found:</strong> ${item.place}</div>
              <div><strong style="color:#94A3B8;">Date Found:</strong> ${item.foundDate}</div>
            </div>

            <button class="btn btn-secondary btn-sm" style="width:100%;" onclick="window.app.navigate('match', { itemId: '${item.id}' })">
              &larr; View Possible Match
            </button>
          </div>

          <!-- Claim Form or Staff Action -->
          <div class="k-card">
            ${isPendingStaff ? this.getStaffVerificationHTML(item) : this.getStudentClaimFormHTML(item)}
          </div>
        </div>
      </div>
    `;
  }

  getStudentClaimFormHTML(item) {
    return `
      <form id="claim-submission-form" onsubmit="window.claimFlow.handleStudentSubmit(event, '${item.id}')">
        <div style="font-size:16px; font-weight:800; color:#fff; margin-bottom:6px;">
          Student Identifying Details
        </div>
        <div style="font-size:12px; color:var(--text-muted); margin-bottom:16px;">
          Provide proof of ownership to initiate staff verification.
        </div>

        <div style="margin-bottom:12px;">
          <label style="display:block; font-size:12px; font-weight:600; color:var(--text-muted); margin-bottom:4px;">Student Full Name *</label>
          <input type="text" id="claim-name" required placeholder="e.g. Ahmad Daniel" 
                 style="width:100%; background:rgba(0,0,0,0.3); border:1px solid var(--border-subtle); border-radius:8px; padding:9px 12px; color:#fff; font-family:inherit; font-size:14px;" />
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px;">
          <div>
            <label style="display:block; font-size:12px; font-weight:600; color:var(--text-muted); margin-bottom:4px;">Student ID *</label>
            <input type="text" id="claim-id" required placeholder="e.g. ST-2024-512" 
                   style="width:100%; background:rgba(0,0,0,0.3); border:1px solid var(--border-subtle); border-radius:8px; padding:9px 12px; color:#fff; font-family:inherit; font-size:14px;" />
          </div>
          <div>
            <label style="display:block; font-size:12px; font-weight:600; color:var(--text-muted); margin-bottom:4px;">Class / Grade *</label>
            <input type="text" id="claim-class" required placeholder="e.g. Form 4 Amanah" 
                   style="width:100%; background:rgba(0,0,0,0.3); border:1px solid var(--border-subtle); border-radius:8px; padding:9px 12px; color:#fff; font-family:inherit; font-size:14px;" />
          </div>
        </div>

        <div style="margin-bottom:12px;">
          <label style="display:block; font-size:12px; font-weight:600; color:var(--text-muted); margin-bottom:4px;">Contact Phone No. *</label>
          <input type="tel" id="claim-phone" required placeholder="e.g. 012-345 6789" 
                 style="width:100%; background:rgba(0,0,0,0.3); border:1px solid var(--border-subtle); border-radius:8px; padding:9px 12px; color:#fff; font-family:inherit; font-size:14px;" />
        </div>

        <div style="margin-bottom:18px;">
          <label style="display:block; font-size:12px; font-weight:600; color:var(--text-muted); margin-bottom:4px;">
            Unique Identifying Detail (Proof of Ownership) *
          </label>
          <textarea id="claim-proof" required rows="3" placeholder="Describe markings, scratches, stickers, unique contents, or serial numbers that only the owner would know..." 
                    style="width:100%; background:rgba(0,0,0,0.3); border:1px solid var(--border-subtle); border-radius:8px; padding:9px 12px; color:#fff; font-family:inherit; font-size:13px; resize:vertical;"></textarea>
        </div>

        <div style="display:flex; align-items:center; gap:8px; margin-bottom:18px; font-size:12px; color:var(--text-muted);">
          <input type="checkbox" required id="claim-declare" style="accent-color:var(--blue-light);" />
          <label for="claim-declare">I solemnly verify that this is my item and information provided is accurate.</label>
        </div>

        <button type="submit" class="btn btn-primary" style="width:100%;">
          Submit Identifying Details for Staff Verification &rarr;
        </button>
      </form>
    `;
  }

  getStaffVerificationHTML(item) {
    const claimant = item.claimant || {};
    return `
      <div>
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:16px;">
          <div style="font-size:16px; font-weight:800; color:#fff;">Staff Approval Gateway</div>
          <span style="font-size:11px; background:rgba(245,158,11,0.2); color:#F59E0B; padding:3px 8px; border-radius:6px; font-weight:700;">
            Awaiting Handover
          </span>
        </div>

        <div style="background:rgba(245,158,11,0.08); border:1px solid rgba(245,158,11,0.25); border-radius:12px; padding:16px; margin-bottom:18px;">
          <div style="font-size:11px; font-weight:700; color:#F59E0B; text-transform:uppercase; margin-bottom:6px;">Claimant Identification</div>
          <div style="font-size:15px; font-weight:800; color:#fff;">${claimant.name || 'Ahmad Daniel'}</div>
          <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
            ID: <strong style="color:#fff;">${claimant.studentId || 'ST-2024-512'}</strong> &bull; Class: <strong style="color:#fff;">${claimant.studentClass || 'Form 4 Amanah'}</strong>
          </div>
          <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
            Contact: <strong style="color:#fff;">${claimant.contact || '012-345 6789'}</strong>
          </div>

          <div style="margin-top:12px; padding-top:10px; border-top:1px dashed rgba(245,158,11,0.25); font-size:12px;">
            <strong style="color:#F59E0B;">Submitted Identifying Detail:</strong>
            <div style="color:#fff; margin-top:4px; font-style:italic;">
              "${claimant.proof || 'Has a small white dinosaur sticker on the lower rim.'}"
            </div>
          </div>
        </div>

        <div style="margin-bottom:16px;">
          <label style="display:block; font-size:12px; font-weight:600; color:var(--text-muted); margin-bottom:4px;">Staff Verification Notes / Handover Sign-off</label>
          <input type="text" id="staff-notes" value="Student presented school ID card. Identifying mark physically confirmed." 
                 style="width:100%; background:rgba(0,0,0,0.3); border:1px solid var(--border-subtle); border-radius:8px; padding:9px 12px; color:#fff; font-family:inherit; font-size:13px;" />
        </div>

        <div style="display:flex; gap:10px;">
          <button class="btn btn-secondary" style="flex:1;" onclick="window.claimFlow.cancelClaim('${item.id}')">
            Reject Claim
          </button>
          <button class="btn btn-success" style="flex:2;" onclick="window.claimFlow.handleStaffVerify('${item.id}')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 6L9 17l-5-5"/></svg>
            Approve & Mark RETURNED
          </button>
        </div>
      </div>
    `;
  }

  handleStudentSubmit(e, itemId) {
    e.preventDefault();
    const claimDetails = {
      name: document.getElementById('claim-name').value,
      studentId: document.getElementById('claim-id').value,
      studentClass: document.getElementById('claim-class').value,
      contact: document.getElementById('claim-phone').value,
      proof: document.getElementById('claim-proof').value,
    };

    window.store.submitClaim(itemId, claimDetails);
    window.app.showToast(`Claim recorded: ${itemId} deleted from registered list & moved to handover approval.`);
    this.renderClaimScreen(document.getElementById('claim-screen-body'), itemId);
  }

  handleStaffVerify(itemId) {
    const notes = document.getElementById('staff-notes') ? document.getElementById('staff-notes').value : 'Verified by staff';
    const returnedItem = window.store.verifyAndReturn(itemId, notes);
    window.app.showToast(`Item ${itemId} handed over & deleted from registered list.`);
    this.renderReturnedReceipt(document.getElementById('claim-screen-body'), returnedItem);
  }

  cancelClaim(itemId) {
    window.store.restoreToRegisteredList(itemId);
    window.app.showToast(`Claim rejected. Item ${itemId} restored to registered list.`);
    window.app.navigate('dashboard');
  }

  renderReturnedReceipt(containerEl, item) {
    const claimant = item.claimant || {};
    const refCode = `RET-2026-${item.id.replace(/\D/g, '') || '0142'}`;
    const qrSvg = window.storageGrid.generateQRCodeSVG(`FINDX-RETURNED:${item.id}:${refCode}`, 130);
    const slotNum = item.slot.replace(/[A-Z]/i, '');

    containerEl.innerHTML = `
      <div style="max-width: 620px; margin: 0 auto;">
        <div style="text-align:center; margin-bottom:20px;">
          <div style="width:52px; height:52px; border-radius:50%; background:rgba(34,197,94,0.15); border:2px solid #22C55E; color:#22C55E; display:flex; align-items:center; justify-content:center; margin:0 auto 10px; font-size:24px;">
            ✓
          </div>
          <div style="font-size:24px; font-weight:800; color:#fff;">Item Returned Successfully!</div>
          <div style="font-size:13px; color:var(--text-muted); margin-top:4px;">
            KANDAEN status: <strong style="color:#22C55E;">CLAIMED & RETURNED</strong>. Deleted from registered list. Slot ${slotNum} released.
          </div>
        </div>

        <div class="handover-receipt print-area" id="receipt-print-target">
          <div class="receipt-header">
            <img src="assets/kandaen_logo.png" alt="KANDAEN Logo" style="width: 52px; height: 52px; object-fit: contain; margin: 0 auto 8px; display: block;" />
            <div style="font-size:20px; font-weight:900; letter-spacing:-0.5px; color:#0B1F4A;">KANDAEN &bull; "I Found It!"</div>
            <div style="font-size:12px; color:#64748B; margin-top:2px;">Official School Lost & Found Return Certificate</div>
            <div style="font-family:'DM Mono', monospace; font-size:12px; font-weight:700; color:#2563EB; margin-top:6px;">
              REF: ${refCode}
            </div>
          </div>

          <div class="receipt-row">
            <span class="receipt-label">Item Name</span>
            <span class="receipt-value">${item.name}</span>
          </div>
          <div class="receipt-row">
            <span class="receipt-label">Item Tracking ID</span>
            <span class="receipt-value">${item.id}</span>
          </div>
          <div class="receipt-row">
            <span class="receipt-label">Category & Size</span>
            <span class="receipt-value">${item.category} &bull; ${item.size || 'Medium'}</span>
          </div>
          <div class="receipt-row">
            <span class="receipt-label">Storage Location</span>
            <span class="receipt-value">Rack ${item.rack} &rarr; Slot ${slotNum}</span>
          </div>
          <div class="receipt-row">
            <span class="receipt-label">Student Name</span>
            <span class="receipt-value">${claimant.name || 'Ahmad Daniel'}</span>
          </div>
          <div class="receipt-row">
            <span class="receipt-label">Student ID</span>
            <span class="receipt-value">${claimant.studentId || 'ST-2024-512'}</span>
          </div>
          <div class="receipt-row">
            <span class="receipt-label">Class / Grade</span>
            <span class="receipt-value">${claimant.studentClass || 'Form 4 Amanah'}</span>
          </div>
          <div class="receipt-row">
            <span class="receipt-label">Handover Date & Time</span>
            <span class="receipt-value">${item.returnedAt || new Date().toLocaleString()}</span>
          </div>
          <div class="receipt-row">
            <span class="receipt-label">Verified Staff Officer</span>
            <span class="receipt-value">${item.verifiedBy || 'Pn. Siti Aisyah'}</span>
          </div>

          <div class="receipt-qr-section">
            ${qrSvg}
            <div style="font-size:11px; font-weight:700; color:#0F172A; margin-top:8px;">Digital Authentication Token</div>
            <div style="font-size:10px; color:#64748B;">Issued under KANDAEN School Asset Handover Protocol</div>
          </div>
        </div>

        <div style="display:flex; gap:12px; margin-top:20px;">
          <button class="btn btn-secondary" style="flex:1;" onclick="window.print()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><path d="M6 14h12v8H6z"/></svg>
            Print / Save Receipt
          </button>
          <button class="btn btn-primary" style="flex:1;" onclick="window.app.navigate('dashboard')">
            Return to Dashboard
          </button>
        </div>
      </div>
    `;
  }
}

window.claimFlow = new KandaenClaimFlow();
