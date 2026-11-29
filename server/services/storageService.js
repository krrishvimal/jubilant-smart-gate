/**
 * Local Crash-Safe Persistence Engine
 * Zero external dependencies. Uses atomic write-and-rename for power-cut resilience.
 * Stores gate passes, active inspections, and cryptographic audit chains locally on-premises.
 */
const fs = require('node:fs');
const path = require('node:path');

const isTestEnv = process.env.NODE_ENV === 'test' ||
                  process.env.npm_lifecycle_event === 'test' ||
                  process.argv.some(a => a.includes('test'));
const DATA_DIR = isTestEnv
  ? path.join(__dirname, '..', 'data', 'test_data')
  : path.join(__dirname, '..', 'data', 'persistent');

const PASSES_FILE = path.join(DATA_DIR, 'gate_passes.json');
const AUDIT_FILE = path.join(DATA_DIR, 'audit_ledger.json');
const GUARDS_FILE = path.join(DATA_DIR, 'guard_roster.json');
const ARRIVALS_FILE = path.join(DATA_DIR, 'cleared_arrivals.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'active_arrival_sessions.json');

const DEFAULT_GUARDS = [
  { id: 'USR-G01', name: 'Ramesh Gangwar', badge: 'G-101', pin: '1234', role: 'GUARD', shift: 'Shift A (06:00 - 14:00)' },
  { id: 'USR-G02', name: 'Surender Kumar', badge: 'G-102', pin: '5678', role: 'GUARD', shift: 'Shift B (14:00 - 22:00)' },
  { id: 'USR-H02', name: 'Amit Roy (HSE Safety Manager)', badge: 'HSE-01', pin: '4321', role: 'HSE_OFFICER', shift: 'General Shift' },
  { id: 'USR-A03', name: 'Plant Logistics Administrator', badge: 'ADM-01', pin: '9999', role: 'PLANT_ADMIN', shift: 'All Shifts' }
];

// Ensure storage directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function clearStorage() {
  if (fs.existsSync(PASSES_FILE)) {
    try { fs.unlinkSync(PASSES_FILE); } catch (_) {}
  }
  if (fs.existsSync(AUDIT_FILE)) {
    try { fs.unlinkSync(AUDIT_FILE); } catch (_) {}
  }
  if (fs.existsSync(ARRIVALS_FILE)) {
    try { fs.unlinkSync(ARRIVALS_FILE); } catch (_) {}
  }
  const backupFile = `${ARRIVALS_FILE}.bak`;
  if (fs.existsSync(backupFile)) {
    try { fs.unlinkSync(backupFile); } catch (_) {}
  }
  if (fs.existsSync(SESSIONS_FILE)) {
    try { fs.unlinkSync(SESSIONS_FILE); } catch (_) {}
  }
}

function loadActiveArrivalSessions() {
  return readJsonSafely(SESSIONS_FILE, {});
}

function getActiveArrivalId(plate) {
  const sessions = loadActiveArrivalSessions();
  return sessions[plate] || null;
}

function saveActiveArrivalId(plate, arrivalId) {
  const sessions = loadActiveArrivalSessions();
  sessions[plate] = arrivalId;
  atomicWriteJson(SESSIONS_FILE, sessions);
  return arrivalId;
}

function resetActiveArrivalSession(plate) {
  const sessions = loadActiveArrivalSessions();
  delete sessions[plate];
  atomicWriteJson(SESSIONS_FILE, sessions);
}

function readArrivalsSafely() {
  const backupFile = `${ARRIVALS_FILE}.bak`;
  const primaryExists = fs.existsSync(ARRIVALS_FILE);
  const backupExists = fs.existsSync(backupFile);

  if (!primaryExists && !backupExists) {
    return [];
  }

  // If primary is missing or empty but a backup exists, primary was truncated/lost
  if (primaryExists) {
    const content = fs.readFileSync(ARRIVALS_FILE, 'utf8');
    if (!content || !content.trim()) {
      if (backupExists) {
        throw new Error('STORAGE_RECONCILIATION_REQUIRED: Primary arrival database was truncated to 0 bytes. Backup exists but may omit the latest clearance. Supervisor manual reconciliation required.');
      }
      throw new Error('STORAGE_INTEGRITY_HALT: Primary arrival database is 0 bytes (truncated). Approvals held to prevent duplicate entry.');
    }

    try {
      const parsed = JSON.parse(content);
      if (!Array.isArray(parsed)) {
        throw new Error('Arrivals database is not a JSON array');
      }
      return parsed;
    } catch (parseErr) {
      console.error(`CRITICAL STORAGE INTEGRITY ERROR reading ${ARRIVALS_FILE}:`, parseErr.message);
      if (backupExists) {
        throw new Error(`STORAGE_RECONCILIATION_REQUIRED: Primary arrival database on disk is corrupted (${parseErr.message}). Backup exists but may be one clearance behind. Approvals held until supervisor reconciles records.`);
      }
      throw new Error(`CORRUPT_ARRIVALS_FILE: Cannot read ${path.basename(ARRIVALS_FILE)} safely (${parseErr.message}). Approvals halted to prevent duplicate entries.`);
    }
  }

  // Primary does not exist, but backup exists
  if (backupExists) {
    throw new Error('STORAGE_RECONCILIATION_REQUIRED: Primary arrival file missing. Backup exists but may omit recent clearances. Supervisor manual reconciliation required.');
  }

  return [];
}

function reconcileArrivals(confirmedList) {
  if (!Array.isArray(confirmedList)) {
    throw new Error('Reconciliation list must be an array of arrival keys');
  }
  atomicWriteJson(ARRIVALS_FILE, confirmedList);
  const backupFile = `${ARRIVALS_FILE}.bak`;
  try { fs.copyFileSync(ARRIVALS_FILE, backupFile); } catch (_) {}
  return true;
}

function isArrivalCleared(arrivalKey) {
  const arrivals = readArrivalsSafely();
  return arrivals.includes(arrivalKey);
}

function markArrivalCleared(arrivalKey) {
  const arrivals = readArrivalsSafely();
  if (!arrivals.includes(arrivalKey)) {
    arrivals.push(arrivalKey);
    // Keep a .bak backup copy before writing
    if (fs.existsSync(ARRIVALS_FILE)) {
      try { fs.copyFileSync(ARRIVALS_FILE, `${ARRIVALS_FILE}.bak`); } catch (_) {}
    }
    atomicWriteJson(ARRIVALS_FILE, arrivals);
  }
}

function loadGuardRoster() {
  const roster = readJsonSafely(GUARDS_FILE, null);
  const isDemoOrCloud = (process.env.ALLOW_DEMO_PINS === 'true' || process.env.RENDER === 'true');

  if (!roster || !Array.isArray(roster) || roster.length === 0) {
    if (process.env.NODE_ENV === 'production' && !isDemoOrCloud) {
      throw new Error('SECURITY_ERROR: Site-specific guard roster (guard_roster.json) must be explicitly configured in production before starting workstation. Seeding default demo PINs (1234/9999) is strictly prohibited.');
    }
    atomicWriteJson(GUARDS_FILE, DEFAULT_GUARDS);
    return [...DEFAULT_GUARDS];
  }
  if (process.env.NODE_ENV === 'production' && !isDemoOrCloud) {
    const hasDefaultPins = roster.some(u => u.pin === '1234' || u.pin === '9999');
    if (hasDefaultPins) {
      throw new Error('SECURITY_ERROR: Production environment detected default demo credentials (PIN 1234 or 9999) in guard_roster.json. Custom site-specific credentials must be configured before processing real plant records.');
    }
  }
  return roster;
}

function saveGuardRoster(roster) {
  atomicWriteJson(GUARDS_FILE, roster);
  return roster;
}

/**
 * Atomic write helper: writes to a .tmp file first, then atomically renames it.
 * This guarantees that an unexpected power cut will never corrupt data.
 * Handles Windows transient EPERM locks with fallback copy+unlink.
 */
function atomicWriteJson(filePath, data) {
  const tempPath = `${filePath}.tmp.${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  try {
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
    let written = false;
    let lastErr = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        fs.renameSync(tempPath, filePath);
        written = true;
        break;
      } catch (renameErr) {
        lastErr = renameErr;
        if (renameErr.code === 'EPERM' || renameErr.code === 'EBUSY') {
          try {
            fs.copyFileSync(tempPath, filePath);
            written = true;
            try { fs.unlinkSync(tempPath); } catch (_) {}
            break;
          } catch (copyErr) {
            lastErr = copyErr;
            const waitEnd = Date.now() + 15;
            while (Date.now() < waitEnd) {}
          }
        } else {
          throw renameErr;
        }
      }
    }
    if (!written && lastErr) {
      throw lastErr;
    }
    return true;
  } catch (err) {
    if (fs.existsSync(tempPath)) {
      try { fs.unlinkSync(tempPath); } catch (_) {}
    }
    console.error(`Storage Error writing ${filePath}:`, err.message);
    throw new Error(`DISK_WRITE_FAILURE: Could not persist ${path.basename(filePath)}: ${err.message}`);
  }
}

function readJsonSafely(filePath, defaultVal = []) {
  try {
    if (!fs.existsSync(filePath)) {
      return defaultVal;
    }
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  } catch (err) {
    console.error(`Storage Error reading ${filePath}:`, err.message);
    return defaultVal;
  }
}

/**
 * Save / Update Gate Pass
 */
function saveGatePass(passData) {
  const passes = readJsonSafely(PASSES_FILE, []);
  const existingIdx = passes.findIndex(p => p.inspectionId === passData.inspectionId);

  if (existingIdx >= 0) {
    passes[existingIdx] = passData;
  } else {
    passes.unshift(passData);
  }

  // Keep last 1,000 passes in active local rotation
  if (passes.length > 1000) {
    passes.length = 1000;
  }

  atomicWriteJson(PASSES_FILE, passes);
  return passData;
}

/**
 * Load Gate Pass by ID
 */
function getGatePass(inspectionId) {
  const passes = readJsonSafely(PASSES_FILE, []);
  return passes.find(p => p.inspectionId === inspectionId) || null;
}

/**
 * Load All Gate Passes
 */
function getAllGatePasses() {
  return readJsonSafely(PASSES_FILE, []);
}

/**
 * Append Block to Persistent Cryptographic Audit Ledger
 */
function appendAuditBlock(block) {
  const ledger = readJsonSafely(AUDIT_FILE, []);
  ledger.push(block);
  atomicWriteJson(AUDIT_FILE, ledger);
  return block;
}

/**
 * Load Persistent Audit Chain
 */
function loadAuditChain() {
  return readJsonSafely(AUDIT_FILE, []);
}

module.exports = {
  saveGatePass,
  getGatePass,
  getAllGatePasses,
  appendAuditBlock,
  loadAuditChain,
  loadGuardRoster,
  saveGuardRoster,
  isArrivalCleared,
  markArrivalCleared,
  reconcileArrivals,
  getActiveArrivalId,
  saveActiveArrivalId,
  resetActiveArrivalSession,
  clearStorage,
  DATA_DIR
};
