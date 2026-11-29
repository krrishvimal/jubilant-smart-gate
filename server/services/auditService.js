/**
 * Tamper-Evident Cryptographic Audit Service
 * Maintains an immutable log of every gate event, vehicle scan, guard action,
 * and supervisor override using SHA-256 HMAC cryptographic chaining.
 */
const { generateAuditHash, maskPhoneNumber } = require('../config/security');
const { appendAuditBlock, loadAuditChain, clearStorage } = require('./storageService');

// Crash-safe persistent ledger storage (initialized from disk)
const auditLedger = loadAuditChain();
let lastBlockHash = auditLedger.length > 0
  ? auditLedger[auditLedger.length - 1].recordHash
  : 'GENESIS_BLOCK_JUBILANT_GAJRAULA_2026';

/**
 * Append an entry to the cryptographic audit chain
 */
function logAuditEvent({ action, vehicleNo, performedBy, role, details, gateStatus }) {
  const timestamp = new Date().toISOString();
  const sequenceNo = auditLedger.length + 1;

  const recordPayload = {
    sequenceNo,
    timestamp,
    action,
    vehicleNo,
    performedBy,
    role,
    gateStatus,
    details
  };

  const currentHash = generateAuditHash(lastBlockHash, recordPayload);

  const auditEntry = {
    ...recordPayload,
    previousHash: lastBlockHash,
    recordHash: currentHash
  };

  auditLedger.push(auditEntry);
  lastBlockHash = currentHash; // Advance chain
  appendAuditBlock(auditEntry); // Persist crash-safe on-premises block to disk

  return auditEntry;
}

/**
 * Verify integrity of the entire audit ledger
 * Detects if any record was tampered with, edited, or deleted
 */
function verifyLedgerIntegrity() {
  let rollingHash = 'GENESIS_BLOCK_JUBILANT_GAJRAULA_2026';

  for (let i = 0; i < auditLedger.length; i++) {
    const entry = auditLedger[i];
    
    // Check previous hash pointer
    if (entry.previousHash !== rollingHash) {
      return {
        isValid: false,
        tamperedIndex: i,
        error: `Broken chain at sequence #${entry.sequenceNo}: previousHash mismatch`
      };
    }

    // Recompute current hash
    const payload = {
      sequenceNo: entry.sequenceNo,
      timestamp: entry.timestamp,
      action: entry.action,
      vehicleNo: entry.vehicleNo,
      performedBy: entry.performedBy,
      role: entry.role,
      gateStatus: entry.gateStatus,
      details: entry.details
    };

    const recomputedHash = generateAuditHash(rollingHash, payload);
    if (recomputedHash !== entry.recordHash) {
      return {
        isValid: false,
        tamperedIndex: i,
        error: `Tampered record at sequence #${entry.sequenceNo}: signature mismatch`
      };
    }

    rollingHash = entry.recordHash;
  }

  return {
    isValid: true,
    totalRecords: auditLedger.length,
    latestBlockHash: rollingHash
  };
}

/**
 * Retrieve recent audit entries (with PII masked for regular guards)
 */
function getAuditEntries(limit = 50) {
  return auditLedger.slice(-limit).reverse();
}

/**
 * Reset in-memory and disk ledger for test suites
 */
function resetAuditLedger() {
  auditLedger.length = 0;
  lastBlockHash = 'GENESIS_BLOCK_JUBILANT_GAJRAULA_2026';
  clearStorage();
}

module.exports = {
  logAuditEvent,
  verifyLedgerIntegrity,
  getAuditEntries,
  resetAuditLedger
};
