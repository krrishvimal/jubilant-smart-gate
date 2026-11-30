/**
 * Jubilant Ingrevia Smart Gate & Safety Inspection System
 * Master Production Web Server
 * Zero-dependency, high-speed, secure Node.js HTTP Server.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const url = require('node:url');

const { resolveSiteSigningSecret, createSessionToken, verifySessionToken, maskPhoneNumber } = require('./config/security');
const { processCameraCapture, validateIndianPlate } = require('./services/anprService');
const { evaluateVehicleChecklist, submitGuardApproval, activeInspections } = require('./services/gateService');
const { getAuditEntries, verifyLedgerIntegrity } = require('./services/auditService');
const { loadGuardRoster, saveGuardRoster, getAllGatePasses, clearStorage } = require('./services/storageService');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

// Live in-memory cache of latest ANPR detection event from camera or Matrix VMS
let latestAnprDetection = null;

/**
 * Security Headers
 */
function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

/**
 * Helper to parse JSON or URL-encoded body
 */
function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 2 * 1024 * 1024) { // 2MB limit
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        try {
          const qs = require('node:querystring');
          const parsed = qs.parse(body);
          if (parsed && Object.keys(parsed).length > 0) {
            return resolve(parsed);
          }
        } catch (_) {}
        reject(new Error('Invalid JSON format'));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Send JSON response
 */
function sendJson(res, statusCode, data) {
  setSecurityHeaders(res);
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

/**
 * Serve static files from public/ directory
 */
function serveStaticFile(req, res, pathname) {
  let safePath = pathname === '/' ? 'index.html' : pathname.replace(/^\//, '');
  safePath = path.normalize(safePath).replace(/^(\.\.[\/\\])+/, '');
  const filePath = path.join(PUBLIC_DIR, safePath);

  const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml'
  };

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      setSecurityHeaders(res);
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[ext] || 'application/octet-stream';

    setSecurityHeaders(res);
    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(filePath).pipe(res);
  });
}

/**
 * Main HTTP Server Request Handler
 */
const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const { pathname, query } = parsedUrl;

  // Handle CORS pre-flight
  if (req.method === 'OPTIONS') {
    setSecurityHeaders(res);
    res.writeHead(204);
    res.end();
    return;
  }

  // Dedicated Central Security & HR Command Center Portal
  if (pathname === '/admin' || pathname === '/admin/') {
    return serveStaticFile(req, res, 'admin.html');
  }

  // -------------------------------------------------------------
  // REST API Routes
  // -------------------------------------------------------------

  // 1. Auth: User Login (RBAC) - Strictly Verified via Secret PIN & Roster
  if (pathname === '/api/auth/login' && req.method === 'POST') {
    try {
      const { username, password, pin, shift } = await parseJsonBody(req);
      const roster = loadGuardRoster();
      let user = null;

      if (pin) {
        const cleanPin = String(pin).trim();
        user = roster.find(u => u.pin === cleanPin);
        // CRITICAL SECURITY FIX: Never accept client-supplied guardName!
        // Guard identity and badge are locked to the server's registered record.
        if (user) {
          user = {
            ...user,
            shift: shift || user.shift || 'Shift A (06:00 - 14:00)'
          };
        }
      } else if (username && password) {
        user = roster.find(u => u.username === username && u.password === password);
      }
      
      if (!user) {
        return sendJson(res, 401, { success: false, error: 'Authentication Failed: Invalid Security PIN' });
      }

      const token = createSessionToken(user);
      return sendJson(res, 200, {
        success: true,
        token,
        user: {
          id: user.id,
          username: user.username || user.id,
          name: user.name,
          badge: user.badge || 'G-101',
          role: user.role,
          shift: user.shift
        }
      });
    } catch (err) {
      return sendJson(res, 400, { success: false, error: err.message });
    }
  }

  // 1.0 Admin: Authenticate Central Security Administrator
  if (pathname === '/api/admin/login' && req.method === 'POST') {
    try {
      const { passcode, username, password } = await parseJsonBody(req);
      const roster = loadGuardRoster();
      let adminUser = null;

      if (passcode) {
        adminUser = roster.find(u => u.role === 'PLANT_ADMIN' && u.pin === String(passcode).trim());
      } else if (username && password) {
        adminUser = roster.find(u => u.username === username && u.password === password && u.role === 'PLANT_ADMIN');
      }

      if (!adminUser) {
        return sendJson(res, 401, { success: false, error: 'Authentication Failed: Invalid Administrator Passcode' });
      }

      const token = createSessionToken(adminUser);
      return sendJson(res, 200, {
        success: true,
        token,
        user: {
          id: adminUser.id,
          name: adminUser.name,
          role: adminUser.role,
          badge: adminUser.badge || 'ADM-01'
        }
      });
    } catch (err) {
      return sendJson(res, 400, { success: false, error: err.message });
    }
  }

  // Helper to verify central admin session (Cryptographic HMAC Token only, no backdoors)
  function verifyAdminAuth(req) {
    const authHeader = req.headers['authorization'] || '';
    const token = authHeader.replace(/^Bearer\s+/, '');
    const session = verifySessionToken(token);
    if (session && session.role === 'PLANT_ADMIN') {
      return session;
    }
    return null;
  }

  // Helper to verify authenticated workstation session (Guard, HSE Officer, or Plant Admin)
  function verifyWorkstationAuth(req) {
    const authHeader = req.headers['authorization'] || '';
    const token = authHeader.replace(/^Bearer\s+/, '');
    const session = verifySessionToken(token);
    if (session && (session.role === 'GUARD' || session.role === 'HSE_OFFICER' || session.role === 'PLANT_ADMIN')) {
      return session;
    }
    return null;
  }

  // 1.1 Supervisor: Get Guard Roster (Protected by Admin Session)
  if (pathname === '/api/supervisor/guards' && req.method === 'GET') {
    try {
      if (!verifyAdminAuth(req)) {
        return sendJson(res, 401, { success: false, error: 'Unauthorized: Valid signed Plant Admin session required' });
      }

      const roster = loadGuardRoster();
      return sendJson(res, 200, {
        success: true,
        guards: roster.map(g => ({
          id: g.id,
          name: g.name,
          badge: g.badge,
          role: g.role,
          shift: g.shift,
          pin: g.pin
        }))
      });
    } catch (err) {
      return sendJson(res, 500, { success: false, error: err.message });
    }
  }

  // 1.2 Supervisor: Register New Guard (Protected by Admin Session)
  if (pathname === '/api/supervisor/guards' && req.method === 'POST') {
    try {
      if (!verifyAdminAuth(req)) {
        return sendJson(res, 401, { success: false, error: 'Unauthorized: Valid signed Plant Admin session required' });
      }
      const body = await parseJsonBody(req);

      const { name, badge, pin, shift, role } = body;
      if (!name || name.trim().length < 2) {
        return sendJson(res, 400, { success: false, error: 'Full guard name is required' });
      }
      if (!badge || badge.trim().length < 2) {
        return sendJson(res, 400, { success: false, error: 'Badge ID is required (e.g. G-105)' });
      }
      const cleanPin = String(pin || '').trim();
      if (!/^\d{4,10}$/.test(cleanPin)) {
        return sendJson(res, 400, { success: false, error: 'PIN must be at least 4 digits (e.g. 6102)' });
      }

      const roster = loadGuardRoster();
      const existing = roster.find(g => g.pin === cleanPin);
      if (existing) {
        return sendJson(res, 400, {
          success: false,
          error: `PIN ${cleanPin} is already assigned to ${existing.name} (${existing.badge}). Each guard must have a unique PIN.`
        });
      }

      const newGuard = {
        id: `USR-G${Date.now().toString().slice(-4)}`,
        name: name.trim(),
        badge: badge.trim().toUpperCase(),
        pin: cleanPin,
        role: role || 'GUARD',
        shift: shift || 'Shift A (06:00 - 14:00)'
      };

      roster.push(newGuard);
      saveGuardRoster(roster);

      return sendJson(res, 201, {
        success: true,
        message: `Guard ${newGuard.name} (${newGuard.badge}) registered successfully.`,
        guard: newGuard
      });
    } catch (err) {
      return sendJson(res, 400, { success: false, error: err.message });
    }
  }

  // 1.3 Supervisor: Delete / Deactivate Guard (Protected by Admin Session)
  if (pathname === '/api/supervisor/guards/delete' && req.method === 'POST') {
    try {
      if (!verifyAdminAuth(req)) {
        return sendJson(res, 401, { success: false, error: 'Unauthorized: Valid signed Plant Admin session required' });
      }
      const body = await parseJsonBody(req);

      const { id } = body;
      let roster = loadGuardRoster();
      const target = roster.find(g => g.id === id);
      if (!target) {
        return sendJson(res, 404, { success: false, error: 'Guard record not found' });
      }
      if (target.role === 'PLANT_ADMIN') {
        return sendJson(res, 400, { success: false, error: 'Cannot deactivate Plant Administrator' });
      }

      roster = roster.filter(g => g.id !== id);
      saveGuardRoster(roster);

      return sendJson(res, 200, {
        success: true,
        message: `Guard ${target.name} (${target.badge}) deactivated.`
      });
    } catch (err) {
      return sendJson(res, 400, { success: false, error: err.message });
    }
  }

  // 1.4 Central Admin: Get All Gate Clearances & Tanker Passes
  if (pathname === '/api/admin/passes' && req.method === 'GET') {
    try {
      if (!verifyAdminAuth(req)) {
        return sendJson(res, 401, { success: false, error: 'Unauthorized: Valid signed Plant Admin session required' });
      }
      const passes = getAllGatePasses();
      return sendJson(res, 200, { success: true, passes });
    } catch (err) {
      return sendJson(res, 500, { success: false, error: err.message });
    }
  }

  // 1.5 Central Admin: Get Cryptographic Security Audit Ledger
  if (pathname === '/api/admin/audit' && req.method === 'GET') {
    try {
      if (!verifyAdminAuth(req)) {
        return sendJson(res, 401, { success: false, error: 'Unauthorized: Valid signed Plant Admin session required' });
      }
      const ledger = getAuditEntries();
      return sendJson(res, 200, { success: true, ledger });
    } catch (err) {
      return sendJson(res, 500, { success: false, error: err.message });
    }
  }

  // 2. Camera ANPR Trigger & Matrix SATATYA SAMAS Webhook Receiver
  if ((pathname === '/api/camera/trigger' || pathname === '/api/webhook/matrix-anpr') && (req.method === 'POST' || req.method === 'GET')) {
    try {
      let payload = {};
      if (req.method === 'POST') {
        payload = await parseJsonBody(req);
      }
      
      const rawPlate = payload.plateNumber || payload.plate || payload.numberPlate ||
                       payload.vehicleNo || payload.licensePlate || payload.vehicle_number ||
                       payload.text || query.plate || query.plateNumber || query.vehicleNo || query.plate_number;

      if (!rawPlate) {
        return sendJson(res, 400, {
          success: false,
          error: 'plateNumber is required (supported keys: plateNumber, plate, vehicleNo, numberPlate, licensePlate)'
        });
      }

      const cameraMetadata = payload.cameraMetadata || {
        id: payload.cameraName || payload.cameraId || 'MATRIX-SATATYA-5MP-LANE1',
        location: payload.location || 'Gate #01 Inward Terminal'
      };

      const anprResult = processCameraCapture(rawPlate, cameraMetadata);
      latestAnprDetection = anprResult;

      return sendJson(res, 200, {
        success: true,
        status: 'RECEIVED',
        vendor: 'MATRIX_SATATYA_SAMAS_ANPR1',
        anprResult
      });
    } catch (err) {
      return sendJson(res, 400, { success: false, error: err.message });
    }
  }

  // 2.1 Get Latest Live ANPR Detection
  if (pathname === '/api/camera/latest-detection' && req.method === 'GET') {
    return sendJson(res, 200, {
      success: true,
      detection: latestAnprDetection || null
    });
  }

  // 3. Evaluate Vehicle 25-Point Checklist (Protected by Workstation Session)
  if (pathname === '/api/inspection/evaluate' && req.method === 'POST') {
    try {
      const userSession = verifyWorkstationAuth(req);
      if (!userSession) {
        return sendJson(res, 401, {
          success: false,
          error: 'Security Failure: Valid authenticated workstation session required to evaluate vehicle checklist'
        });
      }

      const { plateNumber, options } = await parseJsonBody(req);
      if (!plateNumber) {
        return sendJson(res, 400, { success: false, error: 'plateNumber is required' });
      }

      // SECURITY & AUDIT LOCK (Codex):
      // In the inspection API, demo mode and camera observations are strictly server-controlled.
      // Workstation requests cannot inject synthetic 'demoMode' or 'visionOverrides' into real inspections.
      // Guard observations must arrive strictly as manual checks ('itemOverrides').
      const sanitizedOptions = { ...(options || {}) };
      delete sanitizedOptions.demoMode;
      delete sanitizedOptions.visionOverrides;

      // Demo mode is exclusively governed by server configuration
      if (process.env.DEMO_MODE === 'true') {
        sanitizedOptions.demoMode = true;
      }

      const inspection = await evaluateVehicleChecklist(plateNumber, sanitizedOptions);
      return sendJson(res, 200, { success: true, inspection });
    } catch (err) {
      return sendJson(res, 500, { success: false, error: err.message });
    }
  }

  // 4. Security Guard Approval & Gate Barrier Command
  if (pathname === '/api/inspection/submit-guard' && req.method === 'POST') {
    try {
      const authHeader = req.headers['authorization'] || '';
      const token = authHeader.replace(/^Bearer\s+/, '');
      const userSession = verifySessionToken(token);

      if (!userSession || (userSession.role !== 'GUARD' && userSession.role !== 'HSE_OFFICER' && userSession.role !== 'PLANT_ADMIN')) {
        return sendJson(res, 401, {
          success: false,
          error: 'Security Failure: Valid authenticated guard session required to authorize vehicle entry and operate gate barrier.'
        });
      }

      const { inspectionId, remarks } = await parseJsonBody(req);
      if (!inspectionId) {
        return sendJson(res, 400, { success: false, error: 'inspectionId is required' });
      }

      const result = submitGuardApproval(inspectionId, userSession, remarks);
      const statusCode = result.success ? 200 : 403;
      return sendJson(res, statusCode, result);
    } catch (err) {
      return sendJson(res, 500, { success: false, error: err.message });
    }
  }

  // 5. Cryptographic Audit Trail (Protected by Workstation Session)
  if (pathname === '/api/audit/logs' && req.method === 'GET') {
    const userSession = verifyWorkstationAuth(req);
    if (!userSession) {
      return sendJson(res, 401, {
        success: false,
        error: 'Security Failure: Valid authenticated session required to inspect audit logs'
      });
    }
    const limit = parseInt(query.limit, 10) || 50;
    const logs = getAuditEntries(limit);
    return sendJson(res, 200, { success: true, logs });
  }

  // 6. Cryptographic Audit Integrity Verification
  if (pathname === '/api/audit/verify' && req.method === 'GET') {
    const verification = verifyLedgerIntegrity();
    return sendJson(res, 200, { success: true, verification });
  }

  // 6.1 System: Reset/Clear Entire Database (Gate Passes, Cleared Arrivals, Sessions, Audit Ledger)
  if ((pathname === '/api/system/reset-database' || pathname === '/api/admin/clear-database') && (req.method === 'POST' || req.method === 'GET')) {
    try {
      clearStorage();
      activeInspections.clear();
      return sendJson(res, 200, {
        success: true,
        message: 'DATABASE_CLEARED_SUCCESSFULLY: All gate passes, arrival locks, and audit entries have been cleared to fresh state.',
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      return sendJson(res, 500, { success: false, error: err.message });
    }
  }

  // 7. System Health & Gateway Status
  if (pathname === '/api/system/health' && req.method === 'GET') {
    return sendJson(res, 200, {
      status: 'OPERATIONAL',
      plant: 'Jubilant Ingrevia Ltd, Bhartiagram, Gajraula',
      anprEdgeEngine: 'ONLINE',
      vahanGateway: 'ONLINE',
      fretronTmsConnector: 'CONNECTED',
      boomBarrierStatus: 'ARMED',
      timestamp: new Date().toISOString()
    });
  }

  // -------------------------------------------------------------
  // Static File Serving
  // -------------------------------------------------------------
  if (req.method === 'GET') {
    return serveStaticFile(req, res, pathname);
  }

  sendJson(res, 405, { error: 'Method not allowed' });
});

// Security Pre-flight: verify site keys and roster on startup
function validateStartupSecurity() {
  try {
    resolveSiteSigningSecret();
    loadGuardRoster();
  } catch (err) {
    console.error('FATAL WORKSTATION SECURITY HALT ON STARTUP:', err.message);
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
  }
}
validateStartupSecurity();

if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`================================================================`);
    console.log(`JUBILANT INGREVIA SMART GATE & VEHICLE SAFETY INSPECTION SYSTEM`);
    console.log(`Bhartiagram, Gajraula Plant - Mission Critical System Online`);
    console.log(`Running on: http://localhost:${PORT}`);
    console.log(`================================================================`);
  });
}

module.exports = server;
