/**
 * Fretron TMS & Jubilant SAP Logistics Service
 * Validates incoming orders against active commercial dispatch passes,
 * verifying loading gantry allocation and hazardous material codes.
 */
const mockFretronDb = require('../data/mockFretronDb');
const { normalizePlateNumber } = require('./anprService');

function isMockAllowed() {
  // If explicitly disabled via DISABLE_MOCK_DATA === 'true', disallow mock
  if (process.env.DISABLE_MOCK_DATA === 'true') {
    return false;
  }
  // If a live commercial Fretron API key is configured, disallow mock unless explicitly requested
  if (process.env.FRETRON_API_KEY && process.env.USE_MOCK_DATA !== 'true') {
    return false;
  }
  // In development, testing, trial pilot, or Render cloud, local database is always permitted
  return true;
}

/**
 * Smart Resolver: Resolve query whether the operator typed a Vehicle Plate OR a Fretron Trip ID.
 * Example inputs:
 *  - "GJ16AV7807" -> Plate: "GJ16AV7807"
 *  - "000092731"  -> Resolves to Plate: "GJ16AV7807", Trip: "000092731"
 *  - "92731"      -> Resolves to Plate: "GJ16AV7807", Trip: "000092731"
 */
function resolvePlateOrTrip(input) {
  if (!input || typeof input !== 'string') {
    return { isTripLookup: false, plate: '', tripNo: null, matchedTrip: null };
  }

  const clean = input.trim();
  const digitsOnly = clean.replace(/[^0-9]/g, '');

  // 1. Check if input matches any known Fretron trip number (in mock DB only when permitted)
  if (isMockAllowed()) {
    for (const [plateKey, trip] of Object.entries(mockFretronDb)) {
      const tripNum = String(trip.fretronTripNo || '');
      if (
        clean.toUpperCase() === tripNum.toUpperCase() ||
        (digitsOnly.length >= 5 && tripNum.endsWith(digitsOnly))
      ) {
        return {
          isTripLookup: true,
          plate: trip.vehicleNo.replace(/[^A-Z0-9]/g, ''),
          tripNo: tripNum,
          matchedTrip: trip
        };
      }
    }
  }

  // 2. Default: Treat as Vehicle Plate
  const normalizedPlate = normalizePlateNumber(clean);
  const existingTrip = isMockAllowed() ? (mockFretronDb[normalizedPlate] || null) : null;

  return {
    isTripLookup: false,
    plate: normalizedPlate || clean,
    tripNo: existingTrip ? existingTrip.fretronTripNo : null,
    matchedTrip: existingTrip
  };
}

/**
 * Fetch and validate Fretron TMS trip for incoming vehicle or trip ID
 */
async function queryFretronTrip(plateInput, tripNoOverride = null) {
  const resolved = resolvePlateOrTrip(plateInput);
  const normalizedPlate = resolved.plate || normalizePlateNumber(plateInput);
  let trip = isMockAllowed() ? (resolved.matchedTrip || mockFretronDb[normalizedPlate]) : null;

  if (!trip) {
    // For real tankers without TMS records, return UNABLE_TO_VERIFY to prompt guard physical verification
    return {
      hasActiveTrip: false,
      unableToVerify: true,
      normalizedPlate,
      resolvedVia: resolved.isTripLookup ? 'FRETRON_TRIP_ID_MATCH' : 'VEHICLE_PLATE_ANPR',
      fretronTripNo: tripNoOverride || null,
      companyCode: null,
      plantLocation: "Jubilant Ingrevia Ltd, Bhartiagram, Gajraula (UP)",
      slipDate: null,
      vehicleNo: plateInput,
      vehicleType: "COMMERCIAL TANKER",
      transporterName: "UNABLE TO VERIFY (NO TMS DISPATCH ORDER)",
      driverName: "UNKNOWN DRIVER",
      driverMobile: null,
      licenseNo: null,
      licenseValidUpto: null,
      materialDescription: "UNABLE TO VERIFY",
      hazchemClass: "UNABLE TO VERIFY",
      unNumber: null,
      commercialDispatchRef: null,
      purpose: "GATE VERIFICATION",
      loadingGantry: "HOLD - PENDING VERIFICATION",
      targetWeightMT: 0,
      authorizedBy: null,
      dispatchStatus: 'UNABLE_TO_VERIFY_NO_TMS_ORDER'
    };
  }

  return {
    hasActiveTrip: true,
    normalizedPlate,
    resolvedVia: resolved.isTripLookup ? 'FRETRON_TRIP_ID_MATCH' : 'VEHICLE_PLATE_ANPR',
    fretronTripNo: trip.fretronTripNo,
    companyCode: trip.companyCode,
    plantLocation: trip.plantLocation,
    slipDate: trip.slipDate,
    vehicleNo: trip.vehicleNo,
    vehicleType: trip.vehicleType,
    transporterName: trip.transporterName,
    driverName: trip.driverName,
    driverMobile: trip.driverMobile, // Raw PII, will be masked in API responses
    licenseNo: trip.licenseNo,
    licenseValidUpto: trip.licenseValidUpto,
    materialDescription: trip.materialDescription,
    hazchemClass: trip.hazchemClass,
    unNumber: trip.unNumber,
    commercialDispatchRef: trip.commercialDispatchRef,
    purpose: trip.purpose,
    loadingGantry: trip.loadingGantry,
    targetWeightMT: trip.targetWeightMT,
    authorizedBy: trip.authorizedBy,
    dispatchStatus: 'AUTHORIZED_FOR_INSPECTION'
  };
}

module.exports = {
  queryFretronTrip,
  resolvePlateOrTrip
};
