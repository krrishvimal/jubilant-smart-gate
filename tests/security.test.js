/**
 * Unit Tests: Security, PII Masking, and Cryptographic Tamper-Proof Audit
 */
const test = require('node:test');
const assert = require('node:assert');
const { encryptData, decryptData, maskPhoneNumber, maskLicenseNumber } = require('../server/config/security');
const { logAuditEvent, verifyLedgerIntegrity, resetAuditLedger } = require('../server/services/auditService');

test('Security: PII Masking prevents confidential phone/license exposure', () => {
  assert.strictEqual(maskPhoneNumber('7248717954'), '7248****54');
  assert.strictEqual(maskPhoneNumber('9876543210'), '9876****10');
  
  const maskedLicense = maskLicenseNumber('1600 Sambhal');
  assert.strictEqual(maskedLicense, '1600 *******');
});

test('Security: AES-256-GCM symmetric encryption roundtrip', () => {
  const sensitiveAadhaar = '9912-3841-9921';
  const encrypted = encryptData(sensitiveAadhaar);
  
  assert.notStrictEqual(encrypted, sensitiveAadhaar);
  assert.ok(encrypted.includes(':'));

  const decrypted = decryptData(encrypted);
  assert.strictEqual(decrypted, sensitiveAadhaar);
});

test('Security: Cryptographic Audit Ledger maintains valid chain', () => {
  resetAuditLedger();
  logAuditEvent({
    action: 'TEST_ACTION_1',
    vehicleNo: 'GJ16AV7807',
    performedBy: 'GUARD_01',
    role: 'GUARD',
    gateStatus: 'EVALUATING',
    details: { step: 1 }
  });

  logAuditEvent({
    action: 'TEST_ACTION_2',
    vehicleNo: 'GJ16AV7807',
    performedBy: 'GUARD_01',
    role: 'GUARD',
    gateStatus: 'APPROVED',
    details: { step: 2 }
  });

  const integrity = verifyLedgerIntegrity();
  assert.strictEqual(integrity.isValid, true);
  assert.ok(integrity.totalRecords >= 2);
  assert.ok(integrity.latestBlockHash);
});
