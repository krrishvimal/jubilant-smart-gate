/**
 * Unit Tests: Safety Checklist Evaluation & Boom Barrier Safety Interlock
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { evaluateVehicleChecklist, submitGuardApproval } = require('../server/services/gateService');

const testDataDir = path.join(__dirname, '..', 'server', 'data', 'test_data');
const testArrivalsFile = path.join(testDataDir, 'cleared_arrivals.json');
const testBackupFile = path.join(testDataDir, 'cleared_arrivals.json.bak');

// Ensure clean storage state at start of test suite
if (fs.existsSync(testBackupFile)) {
  try { fs.unlinkSync(testBackupFile); } catch (_) {}
}
fs.writeFileSync(testArrivalsFile, '[]', 'utf8');

test('Gate Interlock: Compliant vehicle GJ16AV7807 clears automated checks', async () => {
  const evaluation = await evaluateVehicleChecklist('GJ16AV7807');
  
  // 39 granular checklist items (Sections 1-4, 5.1-5.11, 6.1-6.24)
  assert.strictEqual(evaluation.checklist.length, 39);
  assert.strictEqual(evaluation.criticalFailures.length, 0);
  assert.strictEqual(evaluation.trip.fretronTripNo, '000092731');
  assert.strictEqual(evaluation.trip.material, 'ETHYL ACETATE (FINISHED GOODS)');
  // Barrier remains locked until guard performs mandatory physical frisking
  assert.strictEqual(evaluation.gateDecision, 'PENDING_GUARD_CONFIRMATION');
  assert.strictEqual(evaluation.barrierInterlock.barrierState, 'LOCKED_PREVENT_ENTRY');
});

test('Gate Interlock: HARD LOCK triggered when Fitness is expired', async () => {
  const evaluation = await evaluateVehicleChecklist('UP14BT8899');
  
  assert.strictEqual(evaluation.gateDecision, 'REJECTED_BARRIER_LOCKED');
  assert.strictEqual(evaluation.barrierInterlock.barrierState, 'LOCKED_PREVENT_ENTRY');
  
  // Guard cannot bypass critical failure without override
  const guardAttempt = submitGuardApproval(evaluation.inspectionId, {
    username: 'guard_ramesh',
    role: 'GUARD'
  });

  assert.strictEqual(guardAttempt.success, false);
  assert.match(guardAttempt.error, /BARRIER INTERLOCK ACTIVE/);
});

test('Gate Interlock: HARD LOCK triggered when Driver has NO HAZCHEM endorsement', async () => {
  const evaluation = await evaluateVehicleChecklist('MH04AZ1234');
  
  assert.strictEqual(evaluation.gateDecision, 'REJECTED_BARRIER_LOCKED');
  const hazchemFail = evaluation.criticalFailures.find(f => f.id === '5.4');
  assert.ok(hazchemFail, 'Must flag Row 5.4 HAZCHEM failure');
});

test('Gate Interlock: HARD LOCK triggered when Alcohol / Intoxication is detected', async () => {
  const evaluation = await evaluateVehicleChecklist('GJ16AV7807', {
    alcoholDetected: true // Breathalyzer positive
  });

  assert.strictEqual(evaluation.gateDecision, 'REJECTED_BARRIER_LOCKED');
  const alcoholFail = evaluation.criticalFailures.find(f => f.id === '2');
  assert.ok(alcoholFail, 'Must flag Row 2 Alcohol Intoxication');
  assert.match(alcoholFail.details, /CRITICAL: Intoxication/);
});

test('Gate Interlock: HARD LOCK triggered when Guard flags PPE violation (No Helmet)', async () => {
  const evaluation = await evaluateVehicleChecklist('GJ16AV7807', {
    itemOverrides: {
      '6.24': {
        status: 'FAIL',
        details: 'MANUAL GUARD REJECTION: Driver not wearing mandatory safety helmet / vest'
      }
    }
  });

  assert.strictEqual(evaluation.gateDecision, 'REJECTED_BARRIER_LOCKED');
  const ppeFail = evaluation.criticalFailures.find(f => f.id === '6.24');
  assert.ok(ppeFail, 'Must flag Row 6.24 PPE failure');
});

test('Gate Interlock: Rejects approval when mandatory physical checks are pending (Codex Acceptance Test)', async () => {
  const evaluation = await evaluateVehicleChecklist('GJ16AV7807');
  
  const approval = submitGuardApproval(evaluation.inspectionId, {
    userId: 'USR-G01',
    username: 'guard_ramesh',
    role: 'GUARD'
  }, 'Trying to approve with pending checks');

  assert.strictEqual(approval.success, false);
  assert.match(approval.error, /CANNOT AUTHORIZE ENTRY: .* mandatory physical safety check\(s\) are still pending inspection/);
  assert.ok(approval.pendingChecks.length > 0);
});

test('Gate Interlock: Guard successfully clears compliant vehicle once all physical checks are recorded', async () => {
  const physicalOverrides = {
    '2': { status: 'PASS', details: 'Breathalyzer 0.00% alcohol verified' },
    '3': { status: 'PASS', details: 'Mobile phone secured in gate locker' },
    '4': { status: 'PASS', details: 'Physical frisking completed, no matches/contraband' },
    '6.1': { status: 'PASS', details: 'Bumper profile normal' },
    '6.2': { status: 'PASS', details: 'Safety relief valve present' },
    '6.3': { status: 'PASS', details: 'Physical gauge inspection OK' },
    '6.4': { status: 'PASS', details: 'Pneumatic service & emergency brakes tested OK' },
    '6.5': { status: 'PASS', details: 'Placards present & compliant' },
    '6.6': { status: 'PASS', details: 'Spark arrestor fitted and secured on exhaust' },
    '6.7': { status: 'PASS', details: '10 KG DCP Extinguisher inspected & pressure gauge in green' },
    '6.8': { status: 'PASS', details: 'SCBA checked' },
    '6.9': { status: 'PASS', details: 'Adult assistant confirmed' },
    '6.10': { status: 'PASS', details: 'Ladder structural integrity confirmed' },
    '6.11': { status: 'PASS', details: 'Top seal intact' },
    '6.12': { status: 'PASS', details: 'Zero liquid drips detected under tanker chassis' },
    '6.13': { status: 'PASS', details: 'Self-starter confirmed functional' },
    '6.14': { status: 'PASS', details: 'Valves and pipes intact, no corrosion' },
    '6.15': { status: 'PASS', details: 'Horn and reverse beeper operational' },
    '6.16': { status: 'PASS', details: 'Tyre tread confirmed adequate' },
    '6.17': { status: 'PASS', details: 'Spare wheel and toolkit present' },
    '6.18': { status: 'PASS', details: 'Tail lamps and indicators functional' },
    '6.19': { status: 'PASS', details: 'First aid box intact' },
    '6.20': { status: 'PASS', details: 'Chassis OEM standard' },
    '6.21': { status: 'PASS', details: 'Speed limit 15 km/h briefing acknowledged' },
    '6.22': { status: 'PASS', details: 'Physical in-cab GPS verified active' },
    '6.23': { status: 'PASS', details: 'Wheel chocks verified' },
    '6.24': { status: 'PASS', details: 'Hard hat, safety goggles, reflective vest verified' }
  };

  const evaluation = await evaluateVehicleChecklist('GJ16AV7807', { itemOverrides: physicalOverrides });
  
  const approval = submitGuardApproval(evaluation.inspectionId, {
    userId: 'USR-G01',
    username: 'guard_ramesh',
    role: 'GUARD'
  }, 'All physical checks verified OK');

  assert.strictEqual(approval.success, true);
  assert.strictEqual(approval.gateDecision, 'ENTRY_AUTHORIZED');
  assert.ok(approval.barrierCommand === 'SIMULATED_SHADOW_DECISION' || approval.barrierCommand === 'RAISE_BOOM_BARRIER');
  assert.ok(approval.printedSlipData.slipNumber);
  assert.strictEqual(approval.printedSlipData.trialWatermark, 'TRIAL SHADOW PILOT — NOT AN OFFICIAL ENTRY PASS');
});

test('Gate Interlock: Shadow pilot clearances are isolated from live arrivals with SHADOW_ prefix', async () => {
  const { isArrivalCleared } = require('../server/services/storageService');
  const isShadowKeyCleared = isArrivalCleared('SHADOW_GJ16AV7807_000092731');
  assert.strictEqual(isShadowKeyCleared, true, 'Shadow clearance must be stored under SHADOW_ key');
  
  const isLiveKeyCleared = isArrivalCleared('LIVE_GJ16AV7807_000092731');
  assert.strictEqual(isLiveKeyCleared, false, 'Live arrival must NOT be consumed by shadow pilot run');
});

test('Gate Interlock: Rejects duplicate approval submissions for the same arrival', async () => {
  const physicalOverrides = {
    '2': { status: 'PASS', details: 'Breathalyzer 0.00% alcohol verified' },
    '3': { status: 'PASS', details: 'Mobile phone secured in gate locker' },
    '4': { status: 'PASS', details: 'Physical frisking completed, no matches/contraband' },
    '6.1': { status: 'PASS', details: 'Bumper profile normal' },
    '6.2': { status: 'PASS', details: 'Safety relief valve present' },
    '6.3': { status: 'PASS', details: 'Physical gauge inspection OK' },
    '6.4': { status: 'PASS', details: 'Pneumatic service & emergency brakes tested OK' },
    '6.5': { status: 'PASS', details: 'Placards present & compliant' },
    '6.6': { status: 'PASS', details: 'Spark arrestor fitted and secured on exhaust' },
    '6.7': { status: 'PASS', details: '10 KG DCP Extinguisher inspected & pressure gauge in green' },
    '6.8': { status: 'PASS', details: 'SCBA checked' },
    '6.9': { status: 'PASS', details: 'Adult assistant confirmed' },
    '6.10': { status: 'PASS', details: 'Ladder structural integrity confirmed' },
    '6.11': { status: 'PASS', details: 'Top seal intact' },
    '6.12': { status: 'PASS', details: 'Zero liquid drips detected under tanker chassis' },
    '6.13': { status: 'PASS', details: 'Self-starter confirmed functional' },
    '6.14': { status: 'PASS', details: 'Valves and pipes intact, no corrosion' },
    '6.15': { status: 'PASS', details: 'Horn and reverse beeper operational' },
    '6.16': { status: 'PASS', details: 'Tyre tread confirmed adequate' },
    '6.17': { status: 'PASS', details: 'Spare wheel and toolkit present' },
    '6.18': { status: 'PASS', details: 'Tail lamps and indicators functional' },
    '6.19': { status: 'PASS', details: 'First aid box intact' },
    '6.20': { status: 'PASS', details: 'Chassis OEM standard' },
    '6.21': { status: 'PASS', details: 'Speed limit 15 km/h briefing acknowledged' },
    '6.22': { status: 'PASS', details: 'Physical in-cab GPS verified active' },
    '6.23': { status: 'PASS', details: 'Wheel chocks verified' },
    '6.24': { status: 'PASS', details: 'Hard hat, safety goggles, reflective vest verified' }
  };

  const evaluation2 = await evaluateVehicleChecklist('GJ16AV7807', { itemOverrides: physicalOverrides });
  const duplicateApproval = submitGuardApproval(evaluation2.inspectionId, {
    userId: 'USR-G01',
    username: 'guard_ramesh',
    role: 'GUARD'
  }, 'Second attempt on same arrival');

  assert.strictEqual(duplicateApproval.success, false);
  assert.match(duplicateApproval.error, /ARRIVAL ALREADY AUTHORIZED/);
});

test('Gate Interlock: Halts approval safely if arrival storage file is corrupted', async () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const arrivalsFile = path.join(__dirname, '..', 'server', 'data', 'test_data', 'cleared_arrivals.json');
  
  // Intentionally corrupt the file with invalid JSON syntax
  fs.writeFileSync(arrivalsFile, '{"corrupt_truncated_json: true, [broken', 'utf8');

  const evaluation = await evaluateVehicleChecklist('GJ16AV7807');
  const approval = submitGuardApproval(evaluation.inspectionId, {
    userId: 'USR-G01',
    username: 'guard_ramesh',
    role: 'GUARD'
  }, 'Attempting approval during disk corruption');

  assert.strictEqual(approval.success, false);
  assert.match(approval.error, /STORAGE_INTEGRITY_HALT/);

  // Restore clean file so subsequent tests aren't polluted
  fs.writeFileSync(arrivalsFile, '[]', 'utf8');
});

test('Gate Interlock: Halts approval and demands reconciliation when primary file is corrupt and backup is 1 clearance behind', async () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const { reconcileArrivals, isArrivalCleared } = require('../server/services/storageService');
  const arrivalsFile = path.join(__dirname, '..', 'server', 'data', 'test_data', 'cleared_arrivals.json');
  const backupFile = `${arrivalsFile}.bak`;

  // 1. Setup: Valid backup exists with 1 earlier clearance
  const earlierClearances = ['SHADOW_GJ16AV7807_000092731'];
  fs.writeFileSync(backupFile, JSON.stringify(earlierClearances), 'utf8');

  // 2. Primary arrivals file is corrupted / truncated
  fs.writeFileSync(arrivalsFile, '{"broken_json_truncated_disk_write: true, [unclosed', 'utf8');

  // 3. Attempting approval must halt with STORAGE_INTEGRITY_HALT and demand reconciliation
  const evaluation = await evaluateVehicleChecklist('GJ16AV7807');
  const approval = submitGuardApproval(evaluation.inspectionId, {
    userId: 'USR-G01',
    username: 'guard_ramesh',
    role: 'GUARD'
  }, 'Approval during stale backup corruption state');

  assert.strictEqual(approval.success, false);
  assert.match(approval.error, /STORAGE_INTEGRITY_HALT/);
  assert.match(approval.error, /STORAGE_RECONCILIATION_REQUIRED/);

  // 4. Supervisor executes manual reconciliation of confirmed arrival clearances
  const reconciledClearances = ['SHADOW_GJ16AV7807_000092731', 'SHADOW_UP14BT8899_000092732'];
  const reconciled = reconcileArrivals(reconciledClearances);
  assert.strictEqual(reconciled, true);

  // 5. System safely resumes and knows which arrivals are cleared
  assert.strictEqual(isArrivalCleared('SHADOW_GJ16AV7807_000092731'), true);
  assert.strictEqual(isArrivalCleared('SHADOW_UP14BT8899_000092732'), true);

  // Cleanup
  fs.writeFileSync(arrivalsFile, '[]', 'utf8');
  if (fs.existsSync(backupFile)) {
    fs.unlinkSync(backupFile);
  }
});

test('Gate Interlock: Confirmed failure (expired fitness) stays locked on hold even if manual PASS is attempted', async () => {
  // UP14BT8899 has an official VAHAN-confirmed expired fitness certificate
  const evaluation = await evaluateVehicleChecklist('UP14BT8899', {
    itemOverrides: {
      '5.2': {
        status: 'PASS',
        details: 'Guard attempting to manually clear expired fitness certificate'
      }
    }
  });

  // Verify that the source-confirmed failure remains locked in FAIL status
  const fitnessRow = evaluation.checklist.find(i => i.id === '5.2');
  assert.ok(fitnessRow);
  assert.strictEqual(fitnessRow.status, 'FAIL', 'Source-confirmed expired fitness must NOT be overridden to PASS');
  assert.strictEqual(evaluation.gateDecision, 'REJECTED_BARRIER_LOCKED');

  const approval = submitGuardApproval(evaluation.inspectionId, {
    userId: 'USR-G01',
    username: 'guard_ramesh',
    role: 'GUARD'
  }, 'Attempting approval with locked failure');

  assert.strictEqual(approval.success, false);
  assert.match(approval.error, /BARRIER INTERLOCK ACTIVE/);
});

test('Gate Interlock: Re-evaluating the same manual arrival cannot create a second clearance (stable arrival ID lock)', async () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const arrivalsFile = path.join(__dirname, '..', 'server', 'data', 'test_data', 'cleared_arrivals.json');

  const manualOverrides = {
    '1': { status: 'PASS', details: 'Physical transporter dispatch letter verified' },
    '2': { status: 'PASS', details: 'Breathalyzer 0.00% verified' },
    '3': { status: 'PASS', details: 'Mobile phone secured in locker' },
    '4': { status: 'PASS', details: 'Physical frisking complete' },
    '5.1': { status: 'PASS', details: 'Physical RC book verified' },
    '5.2': { status: 'PASS', details: 'Physical Fitness certificate verified' },
    '5.3': { status: 'PASS', details: 'Physical Driver license verified' },
    '5.4': { status: 'PASS', details: 'Physical HAZCHEM endorsement verified' },
    '5.5': { status: 'PASS', details: 'Physical Insurance verified' },
    '5.6': { status: 'PASS', details: 'Physical TERM card verified' },
    '5.7': { status: 'PASS', details: 'Physical Permit verified' },
    '5.8': { status: 'PASS', details: 'Physical PUC certificate verified' },
    '5.9': { status: 'PASS', details: 'Physical MSDS verified' },
    '5.10': { status: 'PASS', details: 'PESO verified' },
    '5.11': { status: 'PASS', details: 'Cleaning certificate verified' },
    '6.1': { status: 'PASS', details: 'Bumper profile normal' },
    '6.2': { status: 'PASS', details: 'Relief valve OK' },
    '6.3': { status: 'PASS', details: 'Gauges OK' },
    '6.4': { status: 'PASS', details: 'Brakes OK' },
    '6.5': { status: 'PASS', details: 'Placards OK' },
    '6.6': { status: 'PASS', details: 'Spark arrestor fitted' },
    '6.7': { status: 'PASS', details: 'Extinguisher OK' },
    '6.8': { status: 'PASS', details: 'SCBA OK' },
    '6.9': { status: 'PASS', details: 'Assistant OK' },
    '6.10': { status: 'PASS', details: 'Ladder OK' },
    '6.11': { status: 'PASS', details: 'Seal OK' },
    '6.12': { status: 'PASS', details: 'No leaks OK' },
    '6.13': { status: 'PASS', details: 'Self starter OK' },
    '6.14': { status: 'PASS', details: 'Pipes OK' },
    '6.15': { status: 'PASS', details: 'Horn OK' },
    '6.16': { status: 'PASS', details: 'Tyres OK' },
    '6.17': { status: 'PASS', details: 'Spare wheel OK' },
    '6.18': { status: 'PASS', details: 'Lamps OK' },
    '6.19': { status: 'PASS', details: 'First aid OK' },
    '6.20': { status: 'PASS', details: 'Chassis OEM standard' },
    '6.21': { status: 'PASS', details: 'Speed briefing OK' },
    '6.22': { status: 'PASS', details: 'GPS active OK' },
    '6.23': { status: 'PASS', details: 'Chocks OK' },
    '6.24': { status: 'PASS', details: 'PPE OK' }
  };

  // 1. First evaluation of a manual check arrival (without online trip ID)
  const eval1 = await evaluateVehicleChecklist('RJ14GC9999', {
    newArrival: true,
    visionOverrides: { sparkArrestorDetected: true },
    itemOverrides: manualOverrides
  });

  const approval1 = submitGuardApproval(eval1.inspectionId, {
    userId: 'USR-G01',
    username: 'guard_ramesh',
    role: 'GUARD'
  }, 'First gate clearance on physical check');

  assert.strictEqual(approval1.success, true);
  assert.strictEqual(approval1.gateDecision, 'ENTRY_AUTHORIZED');

  // 2. Guard re-evaluates the same vehicle during the same gate visit
  const eval2 = await evaluateVehicleChecklist('RJ14GC9999', {
    visionOverrides: { sparkArrestorDetected: true },
    itemOverrides: manualOverrides
  });

  // Verification: inspectionId is new, but arrivalId is preserved!
  assert.notStrictEqual(eval2.inspectionId, eval1.inspectionId);
  assert.strictEqual(eval2.arrivalId, eval1.arrivalId, 'Stable arrivalId must be reused across rechecks');

  // 3. Attempting to approve the second inspection for this same arrival must be strictly blocked
  const approval2 = submitGuardApproval(eval2.inspectionId, {
    userId: 'USR-G01',
    username: 'guard_ramesh',
    role: 'GUARD'
  }, 'Attempting second clearance on same arrival');

  assert.strictEqual(approval2.success, false);
  assert.match(approval2.error, /ARRIVAL ALREADY AUTHORIZED/);

  // Cleanup
  fs.writeFileSync(arrivalsFile, '[]', 'utf8');
  if (fs.existsSync(`${arrivalsFile}.bak`)) {
    try { fs.unlinkSync(`${arrivalsFile}.bak`); } catch (_) {}
  }
});

test('Gate Interlock: Manual PASS on an already passed row preserves original source details and does not overwrite', async () => {
  // Target Row 5.2 (Fitness Certificate), which is inside PERMITTED_OVERRIDE_ROWS and is verified PASS by VAHAN for GJ16AV7807
  const evaluation = await evaluateVehicleChecklist('GJ16AV7807', {
    itemOverrides: {
      '5.2': {
        status: 'PASS',
        details: 'Attempted guard manual text replacing official VAHAN certificate date'
      }
    }
  });

  const fitnessRow = evaluation.checklist.find(i => i.id === '5.2');
  assert.ok(fitnessRow);
  assert.strictEqual(fitnessRow.status, 'PASS');
  // Original source evidence from VAHAN must be preserved and NOT overwritten!
  assert.match(fitnessRow.details, /Valid up to 2027-11-20/);
  assert.doesNotMatch(fitnessRow.details, /Attempted guard manual text/);
});

test('Gate Interlock: Arrival visit ID persists across server restart, maintaining duplicate lock until explicit return visit', async () => {
  const { clearStorage } = require('../server/services/storageService');
  clearStorage();

  const manualOverrides = {
    '1': { status: 'PASS', details: 'Driver verified' },
    '2': { status: 'PASS', details: 'Alcohol test clear' },
    '3': { status: 'PASS', details: 'No phone' },
    '4': { status: 'PASS', details: 'Frisking done' },
    '5.1': { status: 'PASS', details: 'RC verified' },
    '5.2': { status: 'PASS', details: 'Fitness verified' },
    '5.3': { status: 'PASS', details: 'Insurance verified' },
    '5.4': { status: 'PASS', details: 'Tax verified' },
    '5.5': { status: 'PASS', details: 'DL verified' },
    '5.6': { status: 'PASS', details: 'TERM verified' },
    '5.7': { status: 'PASS', details: 'Permit verified' },
    '5.8': { status: 'PASS', details: 'PUC verified' },
    '5.9': { status: 'PASS', details: 'MSDS verified' },
    '5.10': { status: 'PASS', details: 'PESO verified' },
    '5.11': { status: 'PASS', details: 'Cleaning certificate verified' },
    '6.1': { status: 'PASS', details: 'Bumper profile normal' },
    '6.2': { status: 'PASS', details: 'Relief valve OK' },
    '6.3': { status: 'PASS', details: 'Gauges OK' },
    '6.4': { status: 'PASS', details: 'Brakes OK' },
    '6.5': { status: 'PASS', details: 'Placards OK' },
    '6.6': { status: 'PASS', details: 'Spark arrestor OK' },
    '6.7': { status: 'PASS', details: 'Extinguisher OK' },
    '6.8': { status: 'PASS', details: 'SCBA OK' },
    '6.9': { status: 'PASS', details: 'Assistant OK' },
    '6.10': { status: 'PASS', details: 'Ladder OK' },
    '6.11': { status: 'PASS', details: 'Seal OK' },
    '6.12': { status: 'PASS', details: 'No leaks OK' },
    '6.13': { status: 'PASS', details: 'Self starter OK' },
    '6.14': { status: 'PASS', details: 'Pipes OK' },
    '6.15': { status: 'PASS', details: 'Horn OK' },
    '6.16': { status: 'PASS', details: 'Tyres OK' },
    '6.17': { status: 'PASS', details: 'Spare wheel OK' },
    '6.18': { status: 'PASS', details: 'Lamps OK' },
    '6.19': { status: 'PASS', details: 'First aid OK' },
    '6.20': { status: 'PASS', details: 'Chassis OEM standard' },
    '6.21': { status: 'PASS', details: 'Speed briefing OK' },
    '6.22': { status: 'PASS', details: 'GPS active OK' },
    '6.23': { status: 'PASS', details: 'Chocks OK' },
    '6.24': { status: 'PASS', details: 'PPE OK' }
  };

  // 1. First visit evaluation and clearance
  const evalVisit1 = await evaluateVehicleChecklist('RJ14GC9999', {
    newArrival: true,
    visionOverrides: { sparkArrestorDetected: true },
    itemOverrides: manualOverrides
  });
  const visit1ArrivalId = evalVisit1.arrivalId;
  assert.ok(visit1ArrivalId);

  const approvalVisit1 = submitGuardApproval(evalVisit1.inspectionId, {
    userId: 'USR-G01',
    username: 'guard_ramesh',
    role: 'GUARD'
  }, 'First visit cleared');
  assert.strictEqual(approvalVisit1.success, true);
  assert.strictEqual(approvalVisit1.gateDecision, 'ENTRY_AUTHORIZED');

  // 2. Simulate complete server reboot by clearing require cache and reloading modules
  delete require.cache[require.resolve('../server/services/storageService')];
  delete require.cache[require.resolve('../server/services/gateService')];
  const reloadedGateService = require('../server/services/gateService');

  // After restart, re-evaluating the vehicle without newArrival reloads the persisted visit ID from disk
  const evalPostRestart = await reloadedGateService.evaluateVehicleChecklist('RJ14GC9999', {
    visionOverrides: { sparkArrestorDetected: true },
    itemOverrides: manualOverrides
  });
  assert.strictEqual(evalPostRestart.arrivalId, visit1ArrivalId, 'Visit ID must survive complete server restart');

  // Submitting approval for the same visit after restart must still be blocked by duplicate lock
  const approvalPostRestart = reloadedGateService.submitGuardApproval(evalPostRestart.inspectionId, {
    userId: 'USR-G01',
    username: 'guard_ramesh',
    role: 'GUARD'
  }, 'Post-restart duplicate clearance attempt');
  assert.strictEqual(approvalPostRestart.success, false);
  assert.match(approvalPostRestart.error, /ARRIVAL ALREADY AUTHORIZED/);

  // 3. Legitimate return visit through kiosk (newArrival: true)
  const evalReturnVisit = await reloadedGateService.evaluateVehicleChecklist('RJ14GC9999', {
    newArrival: true,
    visionOverrides: { sparkArrestorDetected: true },
    itemOverrides: manualOverrides
  });
  assert.notStrictEqual(evalReturnVisit.arrivalId, visit1ArrivalId, 'Genuine return visit receives a fresh arrival ID');
  assert.match(evalReturnVisit.arrivalId, /^VISIT-RJ14GC9999-/);

  // Submitting approval for the new return visit succeeds!
  const approvalReturnVisit = reloadedGateService.submitGuardApproval(evalReturnVisit.inspectionId, {
    userId: 'USR-G01',
    username: 'guard_ramesh',
    role: 'GUARD'
  }, 'Return visit gate clearance');
  assert.strictEqual(approvalReturnVisit.success, true);
  assert.strictEqual(approvalReturnVisit.gateDecision, 'ENTRY_AUTHORIZED');

  clearStorage();
});

test('Gate Interlock: Tanker without camera evidence starts placard (6.5), seal (6.11), and chock (6.23) rows in PENDING_GUARD', async () => {
  // RJ14GC9999 evaluated with no camera observations for placard, seal, or wheel chocks
  const evaluation = await evaluateVehicleChecklist('RJ14GC9999', {
    visionOverrides: { sparkArrestorDetected: true }
  });

  const placardRow = evaluation.checklist.find(i => i.id === '6.5');
  const sealRow = evaluation.checklist.find(i => i.id === '6.11');
  const chockRow = evaluation.checklist.find(i => i.id === '6.23');

  assert.strictEqual(placardRow.status, 'PENDING_GUARD');
  assert.match(placardRow.details, /Unable to verify via camera/);

  assert.strictEqual(sealRow.status, 'PENDING_GUARD');
  assert.match(sealRow.details, /Unable to verify via camera/);

  assert.strictEqual(chockRow.status, 'PENDING_GUARD');
  assert.match(chockRow.details, /Unable to verify via camera/);

  // Approval must be rejected while these remain pending
  const approval = submitGuardApproval(evaluation.inspectionId, {
    userId: 'USR-G01',
    username: 'guard_ramesh',
    role: 'GUARD'
  }, 'Attempted clearance with missing camera observations');

  assert.strictEqual(approval.success, false);
  assert.match(approval.error, /mandatory physical safety check\(s\) are still pending inspection/);
});

test('Gate Interlock: Normal kiosk request with no demo flag defaults demo mode to OFF and holds missing camera rows in PENDING_GUARD', async () => {
  // Normal kiosk request without any demo flag (Codex audit requirement: demo mode defaults to OFF)
  const evaluation = await evaluateVehicleChecklist('GJ16AV7807', {
    visionOverrides: { sparkArrestorDetected: true }
  });

  const placardRow = evaluation.checklist.find(i => i.id === '6.5');
  const sealRow = evaluation.checklist.find(i => i.id === '6.11');
  const chockRow = evaluation.checklist.find(i => i.id === '6.23');

  // Because demo mode defaults to OFF on server, normal request must hold missing camera rows as PENDING_GUARD
  assert.strictEqual(placardRow.status, 'PENDING_GUARD');
  assert.match(placardRow.details, /Unable to verify via camera/);

  assert.strictEqual(sealRow.status, 'PENDING_GUARD');
  assert.match(sealRow.details, /Unable to verify via camera/);

  assert.strictEqual(chockRow.status, 'PENDING_GUARD');
  assert.match(chockRow.details, /Unable to verify via camera/);

  // Approval must be rejected while these mandatory physical checks remain pending
  const approval = submitGuardApproval(evaluation.inspectionId, {
    userId: 'USR-G01',
    username: 'guard_ramesh',
    role: 'GUARD'
  }, 'Clearance attempt on normal kiosk request without demo flag');

  assert.strictEqual(approval.success, false);
  assert.match(approval.error, /mandatory physical safety check\(s\) are still pending inspection/);
});

test('Gate Interlock: When demoMode is explicitly enabled, sample plate camera presets detect compliant placards, seals, and chocks', async () => {
  const evaluation = await evaluateVehicleChecklist('GJ16AV7807', {
    demoMode: true
  });

  const placardRow = evaluation.checklist.find(i => i.id === '6.5');
  const sealRow = evaluation.checklist.find(i => i.id === '6.11');
  const chockRow = evaluation.checklist.find(i => i.id === '6.23');

  assert.strictEqual(placardRow.status, 'PASS');
  assert.strictEqual(sealRow.status, 'PASS');
  assert.strictEqual(chockRow.status, 'PASS');
});

test('Gate Interlock: Switching vehicles isolates inspection state and never carries over overrides or approval to new vehicle', async () => {
  // 1. Tanker A has brake pass override
  const tankerA_Overrides = {
    '6.4': { status: 'PASS', details: 'Tanker A brakes manually tested OK' }
  };
  const evalA = await evaluateVehicleChecklist('GJ16AV7807', { itemOverrides: tankerA_Overrides });
  const brakesA = evalA.checklist.find(i => i.id === '6.4');
  assert.strictEqual(brakesA.status, 'PASS');
  assert.match(brakesA.details, /Tanker A brakes manually tested OK/);

  // 2. Switching to Tanker B with clean/empty overrides
  const tankerB_Overrides = {};
  const evalB = await evaluateVehicleChecklist('RJ14GC9999', { itemOverrides: tankerB_Overrides });
  const brakesB = evalB.checklist.find(i => i.id === '6.4');

  // Tanker B must NOT carry over Tanker A's brake pass
  assert.strictEqual(brakesB.status, 'PENDING_GUARD');
  assert.doesNotMatch(brakesB.details, /Tanker A brakes manually tested OK/);
  assert.match(brakesB.details, /Pending physical brake and emergency brake/);
});

test('Gate Interlock: Acceptance Test - Missing camera evidence produces PENDING_GUARD for both sample plate and ordinary plate, and recorded manual check clears them', async () => {
  const { clearStorage } = require('../server/services/storageService');
  clearStorage();

  const cameraRowIds = ['6.1', '6.5', '6.6', '6.7', '6.11', '6.12', '6.16', '6.20', '6.23', '6.24'];

  // PART 1: Sample tanker (GJ16AV7807) without camera evidence and demo mode OFF (default)
  const evalSampleInitial = await evaluateVehicleChecklist('GJ16AV7807', { newArrival: true });
  for (const rowId of cameraRowIds) {
    const row = evalSampleInitial.checklist.find(i => i.id === rowId);
    assert.ok(row, `Row ${rowId} must be present in checklist`);
    assert.strictEqual(row.status, 'PENDING_GUARD', `Sample tanker row ${rowId} must be PENDING_GUARD when camera evidence is missing`);
    assert.match(row.details, /Unable to verify via camera/, `Row ${rowId} must indicate camera evidence is unavailable`);
  }

  // PART 2: Ordinary tanker (RJ14GC9999) without camera evidence and demo mode OFF (default)
  const evalOrdinaryInitial = await evaluateVehicleChecklist('RJ14GC9999', { newArrival: true });
  for (const rowId of cameraRowIds) {
    const row = evalOrdinaryInitial.checklist.find(i => i.id === rowId);
    assert.ok(row, `Row ${rowId} must be present in checklist`);
    assert.strictEqual(row.status, 'PENDING_GUARD', `Ordinary tanker row ${rowId} must be PENDING_GUARD when camera evidence is missing`);
    assert.match(row.details, /Unable to verify via camera/, `Row ${rowId} must indicate camera evidence is unavailable`);
  }

  // PART 3: Guard records manual observations for sample tanker and submits approval
  const sampleOverrides = {
    '2': { status: 'PASS', details: 'Breathalyzer 0.00% alcohol verified' },
    '3': { status: 'PASS', details: 'Mobile phone secured in gate locker' },
    '4': { status: 'PASS', details: 'Physical frisking completed' },
    '6.1': { status: 'PASS', details: 'Bumper profile normal' },
    '6.2': { status: 'PASS', details: 'Safety relief valve present' },
    '6.3': { status: 'PASS', details: 'Physical gauge inspection OK' },
    '6.4': { status: 'PASS', details: 'Pneumatic service & emergency brakes tested OK' },
    '6.5': { status: 'PASS', details: 'Placards present & compliant' },
    '6.6': { status: 'PASS', details: 'Spark arrestor fitted and secured on exhaust' },
    '6.7': { status: 'PASS', details: '10 KG DCP Extinguisher inspected & pressure gauge in green' },
    '6.8': { status: 'PASS', details: 'SCBA checked' },
    '6.9': { status: 'PASS', details: 'Adult assistant confirmed' },
    '6.10': { status: 'PASS', details: 'Ladder structural integrity confirmed' },
    '6.11': { status: 'PASS', details: 'Top seal intact' },
    '6.12': { status: 'PASS', details: 'Zero liquid drips detected under tanker chassis' },
    '6.13': { status: 'PASS', details: 'Self-starter confirmed functional' },
    '6.14': { status: 'PASS', details: 'Valves and pipes intact, no corrosion' },
    '6.15': { status: 'PASS', details: 'Horn and reverse beeper operational' },
    '6.16': { status: 'PASS', details: 'Tyre tread confirmed adequate' },
    '6.17': { status: 'PASS', details: 'Spare wheel and toolkit present' },
    '6.18': { status: 'PASS', details: 'Tail lamps and indicators functional' },
    '6.19': { status: 'PASS', details: 'First aid box intact' },
    '6.20': { status: 'PASS', details: 'Chassis OEM standard' },
    '6.21': { status: 'PASS', details: 'Speed limit 15 km/h briefing acknowledged' },
    '6.22': { status: 'PASS', details: 'Physical in-cab GPS verified active' },
    '6.23': { status: 'PASS', details: 'Wheel chocks verified' },
    '6.24': { status: 'PASS', details: 'Hard hat, safety goggles, reflective vest verified' }
  };

  const evalSampleChecked = await evaluateVehicleChecklist('GJ16AV7807', { itemOverrides: sampleOverrides });
  const approvalSample = submitGuardApproval(evalSampleChecked.inspectionId, {
    userId: 'USR-G01',
    username: 'guard_ramesh',
    role: 'GUARD'
  }, 'All physical checks verified by guard');

  assert.strictEqual(approvalSample.success, true);
  assert.strictEqual(approvalSample.gateDecision, 'ENTRY_AUTHORIZED');

  // PART 4: Guard records manual observations for ordinary tanker (including statutory paper checks) and submits approval
  const ordinaryOverrides = {
    ...sampleOverrides,
    '1': { status: 'PASS', details: 'Physical transporter dispatch letter verified' },
    '5.1': { status: 'PASS', details: 'Physical RC book verified' },
    '5.2': { status: 'PASS', details: 'Physical Fitness certificate verified' },
    '5.3': { status: 'PASS', details: 'Physical Driver license verified' },
    '5.4': { status: 'PASS', details: 'Physical HAZCHEM endorsement verified' },
    '5.5': { status: 'PASS', details: 'Physical Insurance verified' },
    '5.6': { status: 'PASS', details: 'Physical TERM card verified' },
    '5.7': { status: 'PASS', details: 'Physical Permit verified' },
    '5.8': { status: 'PASS', details: 'Physical PUC certificate verified' },
    '5.9': { status: 'PASS', details: 'Physical MSDS verified' },
    '5.10': { status: 'PASS', details: 'PESO verified' },
    '5.11': { status: 'PASS', details: 'Cleaning certificate verified' },
    '6.22': { status: 'PASS', details: 'Physical GPS verified' }
  };

  const evalOrdinaryChecked = await evaluateVehicleChecklist('RJ14GC9999', { itemOverrides: ordinaryOverrides });
  const approvalOrdinary = submitGuardApproval(evalOrdinaryChecked.inspectionId, {
    userId: 'USR-G01',
    username: 'guard_ramesh',
    role: 'GUARD'
  }, 'All physical and statutory checks verified by guard');

  assert.strictEqual(approvalOrdinary.success, true);
  assert.strictEqual(approvalOrdinary.gateDecision, 'ENTRY_AUTHORIZED');
});

test('Gate Interlock: When demoMode is not active on server, visionOverrides are ignored and camera rows start in PENDING_GUARD until guard records manual check', async () => {
  // Client attempts to inject synthetic camera observations via visionOverrides without server demoMode
  const evaluation = await evaluateVehicleChecklist('GJ16AV7807', {
    demoMode: false,
    visionOverrides: {
      sparkArrestorDetected: true,
      hazchemPlacardDetected: true,
      wheelChocksPresent: true,
      extendedBumperDetected: false
    }
  });

  const sparkRow = evaluation.checklist.find(i => i.id === '6.6');
  const placardRow = evaluation.checklist.find(i => i.id === '6.5');
  const chockRow = evaluation.checklist.find(i => i.id === '6.23');
  const bumperRow = evaluation.checklist.find(i => i.id === '6.1');

  // Because demo mode is server-controlled (off), injected visionOverrides are ignored
  assert.strictEqual(sparkRow.status, 'PENDING_GUARD', 'Spark arrestor must remain PENDING_GUARD, ignoring client visionOverrides');
  assert.strictEqual(placardRow.status, 'PENDING_GUARD', 'Placard must remain PENDING_GUARD, ignoring client visionOverrides');
  assert.strictEqual(chockRow.status, 'PENDING_GUARD', 'Chocks must remain PENDING_GUARD, ignoring client visionOverrides');
  assert.strictEqual(bumperRow.status, 'PENDING_GUARD', 'Bumper must remain PENDING_GUARD, ignoring client visionOverrides');

  // Now, guard records an authentic manual physical observation via itemOverrides
  const evalWithManual = await evaluateVehicleChecklist('GJ16AV7807', {
    itemOverrides: {
      '6.6': { status: 'PASS', details: 'Guard physically inspected spark arrestor mounted on exhaust' }
    }
  });
  const sparkRowManual = evalWithManual.checklist.find(i => i.id === '6.6');
  assert.strictEqual(sparkRowManual.status, 'PASS');
  assert.strictEqual(sparkRowManual.details, 'Guard physically inspected spark arrestor mounted on exhaust');
});

test('Gate Interlock: Shadow pilot clearance produces no physical relay or printer output and carries mandatory trial watermark', async () => {
  const { clearStorage } = require('../server/services/storageService');
  clearStorage();

  // SPY INSTALLATION ORDER (Codex Audit):
  // Install spies on hardwareService first, then load fresh gateService to guarantee
  // that gateService resolves the spied functions at module import and call time.
  const hardwareService = require('../server/services/hardwareService');
  let relayTriggered = false;
  let printerTriggered = false;
  
  const origTrigger = hardwareService.triggerBarrierOpen;
  const origPrint = hardwareService.printPhysicalGatePass;
  hardwareService.triggerBarrierOpen = () => { relayTriggered = true; };
  hardwareService.printPhysicalGatePass = () => { printerTriggered = true; };

  delete require.cache[require.resolve('../server/services/gateService')];
  const freshGateService = require('../server/services/gateService');

  try {
    const physicalOverrides = {
      '2': { status: 'PASS', details: 'Breathalyzer 0.00% verified' },
      '3': { status: 'PASS', details: 'Mobile phone secured' },
      '4': { status: 'PASS', details: 'Frisking done' },
      '6.1': { status: 'PASS', details: 'Bumper normal' },
      '6.2': { status: 'PASS', details: 'Relief valve OK' },
      '6.3': { status: 'PASS', details: 'Gauges OK' },
      '6.4': { status: 'PASS', details: 'Brakes OK' },
      '6.5': { status: 'PASS', details: 'Placards OK' },
      '6.6': { status: 'PASS', details: 'Spark arrestor OK' },
      '6.7': { status: 'PASS', details: 'Extinguisher OK' },
      '6.8': { status: 'PASS', details: 'SCBA OK' },
      '6.9': { status: 'PASS', details: 'Assistant OK' },
      '6.10': { status: 'PASS', details: 'Ladder OK' },
      '6.11': { status: 'PASS', details: 'Seal OK' },
      '6.12': { status: 'PASS', details: 'No leaks' },
      '6.13': { status: 'PASS', details: 'Self starter OK' },
      '6.14': { status: 'PASS', details: 'Pipes OK' },
      '6.15': { status: 'PASS', details: 'Horn OK' },
      '6.16': { status: 'PASS', details: 'Tyres OK' },
      '6.17': { status: 'PASS', details: 'Spare wheel OK' },
      '6.18': { status: 'PASS', details: 'Lamps OK' },
      '6.19': { status: 'PASS', details: 'First aid OK' },
      '6.20': { status: 'PASS', details: 'Chassis standard' },
      '6.21': { status: 'PASS', details: 'Speed briefing OK' },
      '6.22': { status: 'PASS', details: 'GPS active' },
      '6.23': { status: 'PASS', details: 'Chocks OK' },
      '6.24': { status: 'PASS', details: 'PPE OK' }
    };

    const evaluation = await freshGateService.evaluateVehicleChecklist('GJ16AV7807', {
      newArrival: true,
      itemOverrides: physicalOverrides
    });

    const approval = freshGateService.submitGuardApproval(evaluation.inspectionId, {
      userId: 'USR-G01',
      username: 'guard_ramesh',
      role: 'GUARD'
    }, 'Witnessed shadow test clearance');

    assert.strictEqual(approval.success, true);
    assert.strictEqual(approval.gateDecision, 'ENTRY_AUTHORIZED');
    // Confirm zero physical relay or printer output
    assert.strictEqual(relayTriggered, false, 'Physical boom barrier relay MUST NOT be triggered in shadow mode');
    assert.strictEqual(printerTriggered, false, 'Physical thermal printer MUST NOT be triggered in shadow mode');

    // Confirm shadow simulation flags & watermark
    assert.strictEqual(approval.barrierCommand, 'SIMULATED_SHADOW_DECISION');
    assert.strictEqual(approval.barrierFeedback, 'SIMULATED_DECISION_NO_GATE_COMMAND_SENT');
    assert.strictEqual(approval.printedSlipData.trialWatermark, 'TRIAL SHADOW PILOT — NOT AN OFFICIAL ENTRY PASS');
    assert.strictEqual(approval.printedSlipData.warningNotice, 'PHYSICAL PAPER PASS WITH AUTHORIZED SIGNATURE MANDATORY FOR PLANT ENTRY');
  } finally {
    hardwareService.triggerBarrierOpen = origTrigger;
    hardwareService.printPhysicalGatePass = origPrint;
    delete require.cache[require.resolve('../server/services/gateService')];
    require('../server/services/gateService');
  }
});
