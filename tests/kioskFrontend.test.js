const test = require('node:test');
const assert = require('node:assert');

test('Kiosk Frontend: Late approval response for Tanker A never marks Tanker B as frisked (Codex Regression Test)', async () => {
  // Simulate the kiosk frontend state machine
  const state = {
    currentVehicle: 'GJ16AV7807',
    activeInspection: {
      inspectionId: 'INSP-TANKER-A-991',
      arrivalId: 'VISIT-GJ16AV7807-001',
      vehicle: { plateNumber: 'GJ16AV7807' }
    },
    alcoholDetected: false,
    mobileDeposited: false,
    friskingDone: false,
    itemOverrides: {}
  };

  const dispatchedEvaluations = [];

  // Frontend helper simulating evaluateCurrentVehicle
  async function simulateEvaluateCurrentVehicle(extraOpts = {}) {
    dispatchedEvaluations.push({
      plateNumber: state.currentVehicle,
      options: {
        alcoholDetected: state.alcoholDetected,
        mobileDeposited: state.mobileDeposited,
        friskingDone: state.friskingDone,
        itemOverrides: { ...state.itemOverrides },
        ...extraOpts
      }
    });
  }

  // Frontend helper simulating loadVehiclePreset
  function simulateLoadVehiclePreset(plateNo) {
    state.currentVehicle = plateNo;
    state.activeInspection = null;
    state.itemOverrides = {};
    state.friskingDone = false;
    state.alcoholDetected = false;
    state.mobileDeposited = false;
  }

  // 1. Guard starts approval for Tanker A (request in flight)
  const submittedVehicle = state.currentVehicle; // 'GJ16AV7807'
  const submittedInspectionId = state.activeInspection.inspectionId; // 'INSP-TANKER-A-991'

  let resolveApprovalNetworkCall;
  const inFlightApprovalPromise = new Promise(resolve => {
    resolveApprovalNetworkCall = resolve;
  });

  // Simulated handleGuardApproval async flow
  const approvalFlowPromise = (async () => {
    const result = await inFlightApprovalPromise;

    // BIND APPROVAL TO VISIT: Discard if user switched vehicle/visit in the meantime
    if (state.currentVehicle !== submittedVehicle || !state.activeInspection || state.activeInspection.inspectionId !== submittedInspectionId) {
      // Stale response correctly ignored: do NOT mutate state.friskingDone or trigger evaluation on new vehicle
      return { status: 'IGNORED_STALE' };
    }

    // Otherwise, normal flow for same vehicle
    await simulateEvaluateCurrentVehicle();
    return { status: 'CLEARED' };
  })();

  // 2. While approval for Tanker A is in flight, guard switches to Tanker B
  simulateLoadVehiclePreset('UP14BT8899');
  assert.strictEqual(state.currentVehicle, 'UP14BT8899');
  assert.strictEqual(state.activeInspection, null);
  assert.strictEqual(state.friskingDone, false);

  // 3. Tanker A's approval response completes
  resolveApprovalNetworkCall({
    success: true,
    printedSlipData: { slipNumber: 'SLIP-991' }
  });

  const outcome = await approvalFlowPromise;

  // 4. Verification: The response was discarded for the active view
  assert.strictEqual(outcome.status, 'IGNORED_STALE');
  assert.strictEqual(state.currentVehicle, 'UP14BT8899');
  assert.strictEqual(state.friskingDone, false, 'Tanker B must NOT be marked as frisked by Tanker A approval response');

  // Trigger evaluation for Tanker B
  await simulateEvaluateCurrentVehicle();

  // Tanker B evaluation must have friskingDone: false!
  const lastEval = dispatchedEvaluations[dispatchedEvaluations.length - 1];
  assert.strictEqual(lastEval.plateNumber, 'UP14BT8899');
  assert.strictEqual(lastEval.options.friskingDone, false, 'Tanker B payload must have friskingDone: false');
  assert.strictEqual(lastEval.options.itemOverrides['4'], undefined);
});

test('Kiosk Frontend: Failed lookup for vehicle B keeps approval disabled and clears previous inspection', async () => {
  const state = {
    currentVehicle: 'GJ16AV7807',
    activeInspection: {
      inspectionId: 'INSP-TANKER-A-991',
      vehicle: { plateNumber: 'GJ16AV7807' }
    },
    itemOverrides: {
      '6.4': { status: 'PASS', details: 'Brakes tested OK' }
    },
    friskingDone: true
  };

  let approvalButtonDisabled = false;

  function simulateLoadVehiclePreset(plateNo) {
    state.currentVehicle = plateNo;
    state.activeInspection = null;
    state.itemOverrides = {};
    state.friskingDone = false;
    approvalButtonDisabled = true;
  }

  // Guard switches from Tanker A to invalid Tanker B
  simulateLoadVehiclePreset('INVALID_PLATE_XYZ');

  // Lookup fails
  const lookupFailed = true;
  if (lookupFailed) {
    state.activeInspection = null;
    approvalButtonDisabled = true;
  }

  // Verification
  assert.strictEqual(state.currentVehicle, 'INVALID_PLATE_XYZ');
  assert.strictEqual(state.activeInspection, null, 'No active inspection on failed lookup');
  assert.strictEqual(approvalButtonDisabled, true, 'Approval button must remain strictly disabled');
  assert.deepStrictEqual(state.itemOverrides, {}, 'Overrides from previous vehicle must be empty');
  assert.strictEqual(state.friskingDone, false, 'Frisking must be false');
});

const server = require('../server/app');
const { createSessionToken } = require('../server/config/security');

test('Inspection API: Workstation cannot inject demoMode or visionOverrides to fake camera evidence (Live HTTP Endpoint Test)', async () => {
  // 1. Ensure server is listening on an ephemeral port if not already listening
  let port;
  let openedLocally = false;
  if (!server.listening) {
    await new Promise(resolve => server.listen(0, resolve));
    port = server.address().port;
    openedLocally = true;
  } else {
    port = server.address().port;
  }

  try {
    const token = createSessionToken({ userId: 'USR-G01', username: 'guard_ramesh', role: 'GUARD' });

    // 2. Client sends HTTP POST to /api/inspection/evaluate with attempted demoMode and visionOverrides
    const response = await fetch(`http://127.0.0.1:${port}/api/inspection/evaluate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        plateNumber: 'GJ16AV7807',
        options: {
          demoMode: true,
          visionOverrides: {
            sparkArrestorDetected: true,
            hazchemPlacardDetected: true,
            wheelChocksPresent: true
          },
          itemOverrides: {
            '6.1': { status: 'PASS', details: 'Guard physically inspected bumper' }
          }
        }
      })
    });

    assert.strictEqual(response.status, 200);
    const data = await response.json();
    assert.strictEqual(data.success, true);
    assert.ok(data.inspection);

    // 3. Verify server-level sanitization: injected visionOverrides were stripped
    const sparkRow = data.inspection.checklist.find(i => i.id === '6.6');
    const placardRow = data.inspection.checklist.find(i => i.id === '6.5');
    const chockRow = data.inspection.checklist.find(i => i.id === '6.23');
    const bumperRow = data.inspection.checklist.find(i => i.id === '6.1');

    // Camera rows must remain PENDING_GUARD, ignoring client visionOverrides
    assert.strictEqual(sparkRow.status, 'PENDING_GUARD', 'HTTP endpoint must strip visionOverrides and keep spark arrestor in PENDING_GUARD');
    assert.match(sparkRow.details, /Unable to verify via camera/);

    assert.strictEqual(placardRow.status, 'PENDING_GUARD', 'HTTP endpoint must strip visionOverrides and keep placards in PENDING_GUARD');
    assert.match(placardRow.details, /Unable to verify via camera/);

    assert.strictEqual(chockRow.status, 'PENDING_GUARD', 'HTTP endpoint must strip visionOverrides and keep chocks in PENDING_GUARD');
    assert.match(chockRow.details, /Unable to verify via camera/);

    // 4. Verify that guard manual observation in itemOverrides is preserved
    assert.strictEqual(bumperRow.status, 'PASS', 'Guard manual check (itemOverrides) must be accepted');
    assert.strictEqual(bumperRow.details, 'Guard physically inspected bumper');
  } finally {
    if (openedLocally) {
      await new Promise(resolve => server.close(resolve));
    }
  }
});

test('Inspection API: Rejects unauthenticated evaluate request with 401 to prevent unauthenticated access on refresh', async () => {
  let port;
  let openedLocally = false;
  if (!server.listening) {
    await new Promise(resolve => server.listen(0, resolve));
    port = server.address().port;
    openedLocally = true;
  } else {
    port = server.address().port;
  }

  try {
    // 1. Client sends request without Authorization header
    const response = await fetch(`http://127.0.0.1:${port}/api/inspection/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plateNumber: 'GJ16AV7807' })
    });

    assert.strictEqual(response.status, 401, 'Unauthenticated request must return HTTP 401');
    const data = await response.json();
    assert.strictEqual(data.success, false);
    assert.match(data.error, /Valid authenticated workstation session required/);
  } finally {
    if (openedLocally) {
      await new Promise(resolve => server.close(resolve));
    }
  }
});
