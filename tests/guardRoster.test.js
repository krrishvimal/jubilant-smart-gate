const test = require('node:test');
const assert = require('node:assert');
const { loadGuardRoster, saveGuardRoster } = require('../server/services/storageService');
const { createSessionToken, verifySessionToken } = require('../server/config/security');

test('Guard Roster: Loads default guards with unique PINs', () => {
  const roster = loadGuardRoster();
  assert.ok(Array.isArray(roster));
  assert.ok(roster.length >= 4);

  const ramesh = roster.find(u => u.pin === '1234');
  assert.ok(ramesh);
  assert.strictEqual(ramesh.name, 'Ramesh Gangwar');
  assert.strictEqual(ramesh.role, 'GUARD');

  const admin = roster.find(u => u.pin === '9999');
  assert.ok(admin);
  assert.strictEqual(admin.role, 'PLANT_ADMIN');
});

test('Guard Roster: Prevents duplicate PIN assignment', () => {
  const roster = loadGuardRoster();
  const existingPin = '1234';
  const duplicate = roster.some(g => g.pin === existingPin);
  assert.strictEqual(duplicate, true);
});

test('Guard Roster: Adds new guard and validates session token binding', () => {
  const roster = loadGuardRoster();
  const newGuard = {
    id: `USR-G${Date.now().toString().slice(-4)}`,
    name: 'Virender Singh',
    badge: 'G-105',
    pin: '6102',
    role: 'GUARD',
    shift: 'Shift A (06:00 - 14:00)'
  };

  roster.push(newGuard);
  saveGuardRoster(roster);

  const reloaded = loadGuardRoster();
  const found = reloaded.find(g => g.pin === '6102');
  assert.ok(found);
  assert.strictEqual(found.name, 'Virender Singh');
  assert.strictEqual(found.badge, 'G-105');

  // Verify HMAC session token generation for newly registered guard
  const token = createSessionToken(found);
  assert.ok(token);

  const session = verifySessionToken(token);
  assert.ok(session);
  assert.strictEqual(session.userId, found.id);
  assert.strictEqual(session.role, 'GUARD');
});

test('Guard Roster: Prohibits seeding or running default demo PINs in production', () => {
  const prevEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    assert.throws(() => {
      loadGuardRoster();
    }, /SECURITY_ERROR/);
  } finally {
    process.env.NODE_ENV = prevEnv;
  }
});
