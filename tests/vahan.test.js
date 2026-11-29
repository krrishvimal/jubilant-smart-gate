/**
 * Unit Tests: Govt. VAHAN & Sarathi Database Adapter
 */
const test = require('node:test');
const assert = require('node:assert');
const { queryVahanDatabase } = require('../server/services/vahanService');

test('VAHAN: Successfully verifies Jubilant slip vehicle GJ16AV-7807', async () => {
  const res = await queryVahanDatabase('GJ16AV7807');
  assert.strictEqual(res.found, true);
  assert.strictEqual(res.ownerName, 'HAR JUG ENTERPRISES');
  assert.strictEqual(res.rc.isValid, true);
  assert.strictEqual(res.fitness.isValid, true);
  assert.strictEqual(res.insurance.isValid, true);
  assert.strictEqual(res.driverLicense.hazchemEndorsement, true);
  assert.strictEqual(res.allStatutoryDocumentsValid, true);
});

test('VAHAN: Correctly detects EXPIRED Fitness on UP14BT8899', async () => {
  const res = await queryVahanDatabase('UP14BT8899');
  assert.strictEqual(res.found, true);
  assert.strictEqual(res.fitness.isValid, false);
  assert.strictEqual(res.fitness.flag, 'FITNESS_EXPIRED_CRITICAL');
  assert.strictEqual(res.allStatutoryDocumentsValid, false);
});

test('VAHAN: Correctly flags driver lacking HAZCHEM endorsement on MH04AZ1234', async () => {
  const res = await queryVahanDatabase('MH04AZ1234');
  assert.strictEqual(res.found, true);
  assert.strictEqual(res.driverLicense.hazchemEndorsement, false);
  assert.strictEqual(res.driverLicense.flag, 'MISSING_HAZCHEM_ENDORSEMENT_CRITICAL');
  assert.strictEqual(res.allStatutoryDocumentsValid, false);
});

test('VAHAN: Correctly flags EXPIRED Insurance on DL01AA5555', async () => {
  const res = await queryVahanDatabase('DL01AA5555');
  assert.strictEqual(res.found, true);
  assert.strictEqual(res.insurance.isValid, false);
  assert.strictEqual(res.insurance.flag, 'INSURANCE_EXPIRED_CRITICAL');
  assert.strictEqual(res.allStatutoryDocumentsValid, false);
});

test('VAHAN: Real tanker without external API record returns UNABLE_TO_VERIFY', async () => {
  const res = await queryVahanDatabase('RJ14GC9999');
  assert.strictEqual(res.found, false);
  assert.strictEqual(res.unableToVerify, true);
  assert.strictEqual(res.rc.status, 'UNABLE_TO_VERIFY');
  assert.strictEqual(res.fitness.flag, 'FITNESS_RECORD_UNABLE_TO_VERIFY');
  assert.strictEqual(res.source, 'UNABLE_TO_VERIFY_NO_ONLINE_RECORD');
});
