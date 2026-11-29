/**
 * Unit Tests: ANPR Service & Indian Plate Normalization
 */
const test = require('node:test');
const assert = require('node:assert');
const { normalizePlateNumber, validateIndianPlate, processCameraCapture } = require('../server/services/anprService');

test('ANPR: Normalizes messy OCR strings and dashes to clean standard plate', () => {
  assert.strictEqual(normalizePlateNumber('GJ-16-AV-7807'), 'GJ16AV7807');
  assert.strictEqual(normalizePlateNumber('gj 16 av  7807'), 'GJ16AV7807');
  assert.strictEqual(normalizePlateNumber('UP-14-BT-8899'), 'UP14BT8899');
  assert.strictEqual(normalizePlateNumber('DL 01 AA 5555'), 'DL01AA5555');
});

test('ANPR: Validates valid Indian Motor Vehicle plate format', () => {
  const result = validateIndianPlate('GJ16AV7807');
  assert.strictEqual(result.isValid, true);
  assert.strictEqual(result.stateCode, 'GJ');
  assert.strictEqual(result.rtoCode, 16);
  assert.strictEqual(result.series, 'AV');
  assert.strictEqual(result.vehicleSequence, '7807');
});

test('ANPR: Rejects invalid or fake state codes', () => {
  const result = validateIndianPlate('ZZ99ZZ9999');
  assert.strictEqual(result.isValid, false);
  assert.match(result.error, /Invalid State/);
});

test('ANPR: Simulates camera capture with confidence score', () => {
  const event = processCameraCapture('GJ16AV7807', { id: 'CAM-01' });
  assert.strictEqual(event.isValidFormat, true);
  assert.ok(event.confidence > 0.95);
  assert.strictEqual(event.normalizedPlate, 'GJ16AV7807');
});
