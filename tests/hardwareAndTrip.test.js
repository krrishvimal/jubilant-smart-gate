/**
 * Unit Tests: Hardware Relay, ESC/POS Thermal Printer & Fretron Trip ID Resolver
 */
const test = require('node:test');
const assert = require('node:assert');
const { resolvePlateOrTrip, queryFretronTrip } = require('../server/services/fretronService');
const { 
  formatEscPosGateSlip, 
  triggerBarrierOpen, 
  triggerBarrierLockdown, 
  printPhysicalGatePass 
} = require('../server/services/hardwareService');
const { evaluateVehicleChecklist } = require('../server/services/gateService');

test('Trip Resolver: Resolves exact Fretron Trip ID "000092731" to slip vehicle GJ16AV7807', () => {
  const res = resolvePlateOrTrip('000092731');
  assert.strictEqual(res.isTripLookup, true);
  assert.strictEqual(res.plate, 'GJ16AV7807');
  assert.strictEqual(res.tripNo, '000092731');
  assert.strictEqual(res.matchedTrip.transporterName, 'HAR JUG ENTERPRISES');
});

test('Trip Resolver: Resolves short Fretron Trip suffix "92731" to slip vehicle GJ16AV7807', () => {
  const res = resolvePlateOrTrip('92731');
  assert.strictEqual(res.isTripLookup, true);
  assert.strictEqual(res.plate, 'GJ16AV7807');
  assert.strictEqual(res.tripNo, '000092731');
});

test('Trip Resolver: Passes through standard vehicle plate "GJ16AV7807"', () => {
  const res = resolvePlateOrTrip('GJ16AV7807');
  assert.strictEqual(res.isTripLookup, false);
  assert.strictEqual(res.plate, 'GJ16AV7807');
  assert.strictEqual(res.tripNo, '000092731');
});

test('Hardware: Formats valid 80mm ESC/POS Thermal Receipt with CODE128 barcode', () => {
  const sampleSlip = {
    slipNumber: 'GP-20261129-9812',
    vehicleNo: 'GJ16AV-7807',
    transporter: 'HAR JUG ENTERPRISES',
    driverName: 'ANKUR',
    material: 'ETHYL ACETATE (CLASS 3)',
    gantry: 'GANTRY-BAY-04 (SOLVENTS)',
    guardSignature: 'Ramesh Gangwar'
  };

  const rawReceipt = formatEscPosGateSlip(sampleSlip);
  
  // Contains Jubilant Header
  assert.match(rawReceipt, /JUBILANT INGREVIA LIMITED/);
  assert.match(rawReceipt, /Bhartiagram, Gajraula Plant/);
  // Contains Slip Details
  assert.match(rawReceipt, /GP-20261129-9812/);
  assert.match(rawReceipt, /GJ16AV-7807/);
  assert.match(rawReceipt, /GANTRY-BAY-04/);
  // Contains ESC/POS Cut paper command (\x1d\x56\x41\x03)
  assert.ok(rawReceipt.includes('\x1dV\x41\x03'));
});

test('Hardware: Boom Barrier Relay triggers dry-contact pulse', async () => {
  const relayResult = await triggerBarrierOpen();
  assert.strictEqual(relayResult.success, true);
  assert.strictEqual(relayResult.action, 'BOOM_BARRIER_RELAY_OPEN_TRIGGERED');

  const lockdownResult = await triggerBarrierLockdown();
  assert.strictEqual(lockdownResult.success, true);
  assert.strictEqual(lockdownResult.action, 'EMERGENCY_LOCKDOWN_TRIGGERED');
});

test('Hardware: Thermal Printer Spooler generates Gate Pass', async () => {
  const printResult = await printPhysicalGatePass({
    slipNumber: 'GP-20261129-001',
    vehicleNo: 'GJ16AV-7807',
    driverName: 'ANKUR',
    material: 'ETHYL ACETATE',
    gantry: 'BAY-04'
  });

  assert.strictEqual(printResult.success, true);
  assert.strictEqual(printResult.slipNumber, 'GP-20261129-001');
});

test('Gate Service: Evaluating by Trip ID "000092731" inspects vehicle GJ16AV7807', async () => {
  const result = await evaluateVehicleChecklist('000092731', {
    alcoholTested: true,
    alcoholDetected: false,
    mobileDeposited: true,
    friskingDone: true
  });

  assert.strictEqual(result.vehicle.plateNumber, 'GJ16AV7807');
  assert.strictEqual(result.trip.fretronTripNo, '000092731');
  assert.strictEqual(result.trip.material, 'ETHYL ACETATE (FINISHED GOODS)');
  assert.strictEqual(result.driver.name, 'ANKUR');
});
