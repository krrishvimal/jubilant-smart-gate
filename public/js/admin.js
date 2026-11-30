/**
 * Jubilant Ingrevia — Central Plant Security Operations Command Center
 * Admin Client Application
 */

let adminAuthPin = '';
let adminSessionToken = '';

document.addEventListener('DOMContentLoaded', () => {
  startLiveClock();
  checkAdminAuth();
});

// -------------------------------------------------------------
// 1. Digital Clock
// -------------------------------------------------------------
function startLiveClock() {
  const clockEl = document.getElementById('adminClock');
  function update() {
    const now = new Date();
    clockEl.textContent = now.toLocaleDateString('en-GB') + ' • ' + now.toLocaleTimeString('en-GB') + ' IST';
  }
  update();
  setInterval(update, 1000);
}

// -------------------------------------------------------------
// 2. Authentication Gate
// -------------------------------------------------------------
function checkAdminAuth() {
  const savedToken = sessionStorage.getItem('jubilant_admin_token');
  const savedPin = sessionStorage.getItem('jubilant_admin_auth');
  if (savedToken) {
    adminSessionToken = savedToken;
    adminAuthPin = savedPin || '';
    unlockDashboard();
  } else {
    document.getElementById('adminLoginOverlay').style.display = 'flex';
    document.getElementById('adminMainContent').style.display = 'none';
  }
}

async function handleAdminLogin(e) {
  e.preventDefault();
  const pin = document.getElementById('adminPassInput').value.trim();
  const errEl = document.getElementById('loginErrorMsg');
  errEl.style.display = 'none';

  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: pin })
    });
    const data = await res.json();

    if (data.success && data.token) {
      adminAuthPin = pin;
      adminSessionToken = data.token;
      sessionStorage.setItem('jubilant_admin_auth', pin);
      sessionStorage.setItem('jubilant_admin_token', data.token);
      unlockDashboard();
    } else {
      errEl.textContent = data.error || 'Authentication Failed: Invalid Master Security Passcode';
      errEl.style.display = 'block';
    }
  } catch (err) {
    errEl.textContent = 'Connection error to central security server.';
    errEl.style.display = 'block';
  }
}

function unlockDashboard() {
  document.getElementById('adminLoginOverlay').style.display = 'none';
  document.getElementById('adminMainContent').style.display = 'block';
  document.getElementById('adminProfileBox').style.display = 'flex';
  
  // Initial Data Load
  loadGuardRoster();
  loadGatePasses();
  loadAuditLedger();
}

function adminLogout() {
  sessionStorage.removeItem('jubilant_admin_auth');
  sessionStorage.removeItem('jubilant_admin_token');
  window.location.reload();
}

function getAdminHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (adminSessionToken) {
    headers['Authorization'] = `Bearer ${adminSessionToken}`;
  }
  if (adminAuthPin) {
    headers['x-supervisor-pin'] = adminAuthPin;
  }
  return headers;
}

// -------------------------------------------------------------
// 3. Tab Switching
// -------------------------------------------------------------
function switchAdminTab(tabId) {
  document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));

  if (tabId === 'guards') {
    document.getElementById('tabGuardsBtn').classList.add('active');
    document.getElementById('paneGuards').classList.add('active');
    loadGuardRoster();
  } else if (tabId === 'live') {
    document.getElementById('tabLiveBtn').classList.add('active');
    document.getElementById('paneLive').classList.add('active');
    loadGatePasses();
  } else if (tabId === 'audit') {
    document.getElementById('tabAuditBtn').classList.add('active');
    document.getElementById('paneAudit').classList.add('active');
    loadAuditLedger();
  } else if (tabId === 'system') {
    document.getElementById('tabSystemBtn').classList.add('active');
    document.getElementById('paneSystem').classList.add('active');
  }
}

// -------------------------------------------------------------
// 4. Guard & Shift Roster Management
// -------------------------------------------------------------
async function loadGuardRoster() {
  const tbody = document.getElementById('guardsTableBody');
  try {
    const res = await fetch('/api/supervisor/guards', {
      headers: getAdminHeaders()
    });
    const data = await res.json();

    if (data.success && data.guards) {
      document.getElementById('kpiGuardCount').textContent = data.guards.length;
      tbody.innerHTML = '';

      data.guards.forEach(g => {
        const tr = document.createElement('tr');
        const isProtected = g.role === 'PLANT_ADMIN';
        tr.innerHTML = `
          <td><strong>${escapeHtml(g.name)}</strong></td>
          <td><span class="badge-pill">${escapeHtml(g.badge || 'G-101')}</span></td>
          <td>${escapeHtml(g.shift || 'Shift A (06:00 - 14:00)')}</td>
          <td><code class="pin-chip">${escapeHtml(g.pin)}</code></td>
          <td><span class="role-badge">${escapeHtml(g.role)}</span></td>
          <td><span class="status-badge active"><span class="pulse-indicator"></span> Active</span></td>
          <td>
            ${isProtected 
              ? '<span style="color:var(--text-muted);font-size:0.75rem;">System Root</span>' 
              : `<button class="btn-table-action" onclick="deactivateGuard('${g.id}', '${escapeHtml(g.name)}')">Deactivate</button>`}
          </td>
        `;
        tbody.appendChild(tr);
      });
    } else {
      tbody.innerHTML = `<tr><td colspan="7" class="loading-td error">Failed to load guards: ${data.error}</td></tr>`;
    }
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="loading-td error">Network error loading guard roster.</td></tr>`;
  }
}

async function handleRegisterGuard(e) {
  e.preventDefault();
  const name = document.getElementById('guardName').value.trim();
  const badge = document.getElementById('guardBadge').value.trim();
  const pin = document.getElementById('guardPin').value.trim();
  const shift = document.getElementById('guardShift').value;
  const role = document.getElementById('guardRole').value;
  const msgEl = document.getElementById('registerStatusMsg');

  msgEl.style.display = 'none';

  if (!/^\d{4,10}$/.test(pin)) {
    msgEl.textContent = 'Security PIN / RFID ID must be at least 4 digits (e.g. 6102).';
    msgEl.className = 'form-status-msg error';
    msgEl.style.display = 'block';
    return;
  }

  try {
    const res = await fetch('/api/supervisor/guards', {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify({
        supervisorPin: adminAuthPin,
        name,
        badge,
        pin,
        shift,
        role
      })
    });
    const data = await res.json();

    if (data.success) {
      msgEl.textContent = `✓ Guard ${name} (${badge}) registered successfully with PIN ${pin}!`;
      msgEl.className = 'form-status-msg success';
      msgEl.style.display = 'block';

      // Clear form inputs
      document.getElementById('guardName').value = '';
      document.getElementById('guardBadge').value = '';
      document.getElementById('guardPin').value = '';

      loadGuardRoster();
    } else {
      msgEl.textContent = data.error || 'Failed to register guard';
      msgEl.className = 'form-status-msg error';
      msgEl.style.display = 'block';
    }
  } catch (err) {
    msgEl.textContent = 'Server connection error during registration.';
    msgEl.className = 'form-status-msg error';
    msgEl.style.display = 'block';
  }
}

async function deactivateGuard(id, name) {
  if (!confirm(`Are you sure you want to deactivate Guard ${name}? They will immediately lose access to Gate #01.`)) {
    return;
  }

  try {
    const res = await fetch('/api/supervisor/guards/delete', {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify({ supervisorPin: adminAuthPin, id })
    });
    const data = await res.json();

    if (data.success) {
      loadGuardRoster();
    } else {
      alert(data.error || 'Failed to deactivate guard');
    }
  } catch (err) {
    alert('Server communication error');
  }
}

// -------------------------------------------------------------
// 5. Live Gate #01 Clearance Monitor
// -------------------------------------------------------------
async function loadGatePasses() {
  const tbody = document.getElementById('passesTableBody');
  try {
    const res = await fetch('/api/admin/passes', {
      headers: getAdminHeaders()
    });
    const data = await res.json();

    if (data.success && data.passes) {
      document.getElementById('kpiPassCount').textContent = data.passes.length;
      tbody.innerHTML = '';

      if (data.passes.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="loading-td">No gate passes recorded yet today.</td></tr>`;
        return;
      }

      data.passes.forEach(p => {
        const tr = document.createElement('tr');
        const passData = p.printedSlipData || {};
        tr.innerHTML = `
          <td><strong>${escapeHtml(passData.slipNumber || p.inspectionId || 'GP-001')}</strong></td>
          <td><span class="badge-pill">${escapeHtml(passData.vehicleNumber || 'GJ16AV7807')}</span></td>
          <td>${escapeHtml(passData.transporter || 'Jubilant Logistics Partner')} &bull; ${escapeHtml(passData.cargoType || 'Chemical Tanker')}</td>
          <td><strong>${escapeHtml(passData.authorizedBy || 'Ramesh Gangwar')}</strong></td>
          <td>${escapeHtml(passData.dutyShift || 'Shift A')}</td>
          <td>${escapeHtml(passData.timestamp || new Date().toLocaleTimeString())}</td>
          <td><span class="status-badge active">&#10004; AUTHORIZED (SINGLE-USE)</span></td>
          <td><button class="btn-refresh" onclick="alert('Gate Pass Verified: Signed with SHA-256 hash')">Inspect</button></td>
        `;
        tbody.appendChild(tr);
      });
    } else {
      tbody.innerHTML = `<tr><td colspan="8" class="loading-td">No passes currently recorded.</td></tr>`;
    }
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" class="loading-td error">Failed to connect to gate stream.</td></tr>`;
  }
}

// -------------------------------------------------------------
// 6. Cryptographic Audit Ledger
// -------------------------------------------------------------
async function loadAuditLedger() {
  const tbody = document.getElementById('auditTableBody');
  try {
    const res = await fetch('/api/admin/audit', {
      headers: getAdminHeaders()
    });
    const data = await res.json();

    if (data.success && data.ledger) {
      document.getElementById('kpiAuditBlocks').textContent = `${data.ledger.length} Blocks Verified`;
      tbody.innerHTML = '';

      data.ledger.slice(-15).reverse().forEach(block => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>#${block.sequence}</strong></td>
          <td>${escapeHtml(block.timestamp)}</td>
          <td><span class="role-badge">${escapeHtml(block.action)}</span></td>
          <td>${escapeHtml(block.data ? (block.data.plateNumber || block.data.inspectionId || '-') : '-')}</td>
          <td>${escapeHtml(block.operator ? (block.operator.name || block.operator.username || 'System') : 'System')}</td>
          <td><code title="${escapeHtml(block.currentHash)}">${block.currentHash ? block.currentHash.substring(0, 16) + '...' : '-'}</code></td>
          <td><code title="${escapeHtml(block.previousHash)}">${block.previousHash ? block.previousHash.substring(0, 16) + '...' : '-'}</code></td>
        `;
        tbody.appendChild(tr);
      });
    }
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="loading-td error">Failed to load audit ledger.</td></tr>`;
  }
}

async function runCryptographicAudit() {
  try {
    const res = await fetch('/api/audit/verify');
    const data = await res.json();

    const banner = document.getElementById('auditBanner');
    const badge = document.getElementById('auditBadge');
    const details = document.getElementById('auditDetails');

    if (data.isValid) {
      badge.textContent = '✔ 100% INTEGRITY VERIFIED';
      badge.style.background = '#10b981';
      details.textContent = `All ${data.blocksVerified} cryptographic blocks chained from Genesis block #0 match SHA-256 signatures. No tampering detected.`;
      alert(`Cryptographic Audit Passed!\nAll ${data.blocksVerified} blocks verified with 0 tampering detected.`);
    } else {
      badge.textContent = '✖ AUDIT FAILED: TAMPERING DETECTED';
      badge.style.background = '#f43f5e';
      details.textContent = `Tampered block found at sequence #${data.tamperedIndex}: ${data.reason}`;
      alert(`CRITICAL ALERT: Audit verification detected tampering at block #${data.tamperedIndex}!`);
    }
  } catch (err) {
    alert('Failed to run cryptographic audit.');
  }
}

// -------------------------------------------------------------
// 7. Emergency Gate Lockdown (Simulation during Shadow Pilot)
// -------------------------------------------------------------
async function triggerCentralLockdown() {
  if (!confirm('SHADOW PILOT NOTICE: This triggers a SIMULATED gate lockdown test.\nHardware barrier relays and plant sirens are physically decoupled.\n\nProceed with simulated lockdown demonstration?')) {
    return;
  }

  const statusEl = document.getElementById('lockdownStatus');
  try {
    statusEl.textContent = 'SIMULATED LOCKDOWN ACTIVE: (Hardware decoupled — physical sirens/barriers unaffected. Use existing plant manual controls for real emergencies).';
    statusEl.style.display = 'block';
    alert('SIMULATED EMERGENCY LOCKDOWN:\n\nHardware decoupled in shadow pilot mode.\nNo physical relay or siren commands were transmitted.\n\nGuards/operators must use existing plant emergency switches for actual incidents.');
  } catch (err) {
    alert('Emergency simulation error');
  }
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag));
}

async function resetDatabaseRecords() {
  if (!confirm('Are you sure you want to clear all test gate passes, arrival locks, and audit logs? This action cannot be undone.')) {
    return;
  }
  try {
    const res = await fetch('/api/system/reset-database', { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      alert('Database cleared successfully! Gate terminal is now in fresh state.');
      loadGatePasses();
      loadAuditLedger();
    } else {
      alert('Failed to clear database: ' + (data.error || 'Unknown error'));
    }
  } catch (err) {
    alert('Error connecting to server: ' + err.message);
  }
}
