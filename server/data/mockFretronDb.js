/**
 * Mock Fretron TMS & Jubilant SAP Logistics Database
 * Exactly matches the parameters from Jubilant Ingrevia Bhartiagram Gajraula slip.
 */
module.exports = {
  // Test Vehicle from User's Camera Scan (GJ03ER0563)
  "GJ03ER0563": {
    fretronTripNo: "000092740",
    companyCode: "500",
    plantLocation: "Jubilant Ingrevia Ltd, Bhartiagram, Gajraula (UP)",
    slipDate: "2026-11-29",
    vehicleNo: "GJ03ER-0563",
    vehicleType: "COMMERCIAL VEHICLE",
    transporterName: "PATEL LOGISTICS SERVICES",
    driverName: "RAJESH PATEL",
    driverMobile: "9825012345",
    licenseNo: "GJ03-2018009214",
    licenseValidUpto: "2033-06-20",
    materialDescription: "SOLVENT DISPATCH / SAMPLES",
    hazchemClass: "CLASS 3 - FLAMMABLE LIQUID",
    unNumber: "UN 1993",
    commercialDispatchRef: "CD-GAJ-2026-9890",
    purpose: "SAMPLE / MATERIAL INSPECTION",
    loadingGantry: "GANTRY-BAY-02",
    targetWeightMT: 15.0,
    authorizedBy: "Dispatch Executive (Jubilant Commercial)",
    securityApprovalStatus: "PENDING_GATE_CHECK"
  },

  // Slip Order: Fretron No 000092731, Tanker GJ16AV-7807
  "GJ16AV7807": {
    fretronTripNo: "000092731",
    companyCode: "500",
    plantLocation: "Jubilant Ingrevia Ltd, Bhartiagram, Gajraula (UP)",
    slipDate: "2026-11-16",
    vehicleNo: "GJ16AV-7807",
    vehicleType: "TANKER",
    transporterName: "HAR JUG ENTERPRISES",
    driverName: "ANKUR",
    driverMobile: "7248717954",
    licenseNo: "1600 Sambhal",
    licenseValidUpto: "2031-01-18",
    materialDescription: "ETHYL ACETATE (FINISHED GOODS)",
    hazchemClass: "CLASS 3 - FLAMMABLE LIQUID",
    unNumber: "UN 1173",
    commercialDispatchRef: "CD-GAJ-2026-9812",
    purpose: "FILLING / LOADING OF FINISH GOODS",
    loadingGantry: "GANTRY-BAY-04 (SOLVENTS)",
    targetWeightMT: 28.5,
    authorizedBy: "S. K. Verma (Commercial Dispatch)",
    securityApprovalStatus: "PENDING_GATE_CHECK"
  },

  "UP14BT8899": {
    fretronTripNo: "000092732",
    companyCode: "500",
    plantLocation: "Jubilant Ingrevia Ltd, Bhartiagram, Gajraula (UP)",
    slipDate: "2026-11-28",
    vehicleNo: "UP14BT-8899",
    vehicleType: "TANKER",
    transporterName: "SHARMA BULK CARRIERS",
    driverName: "RAMESH SINGH",
    driverMobile: "9876543210",
    licenseNo: "UP14-2016004921",
    licenseValidUpto: "2029-09-12",
    materialDescription: "ACETIC ACID GLACIAL",
    hazchemClass: "CLASS 8 - CORROSIVE SUBSTANCE",
    unNumber: "UN 2789",
    commercialDispatchRef: "CD-GAJ-2026-9815",
    purpose: "UNLOADING RAW MATERIAL",
    loadingGantry: "ACID-BAY-02",
    targetWeightMT: 32.0,
    authorizedBy: "R. K. Sharma (Commercial Dispatch)",
    securityApprovalStatus: "PENDING_GATE_CHECK"
  },

  "MH04AZ1234": {
    fretronTripNo: "000092733",
    companyCode: "500",
    plantLocation: "Jubilant Ingrevia Ltd, Bhartiagram, Gajraula (UP)",
    slipDate: "2026-11-29",
    vehicleNo: "MH04AZ-1234",
    vehicleType: "TANKER",
    transporterName: "WESTERN LOGISTICS PVT LTD",
    driverName: "VIKRAM JADHAV",
    driverMobile: "9123456780",
    licenseNo: "MH04-2019001824",
    licenseValidUpto: "2030-05-14",
    materialDescription: "PYRIDINE CRUDE",
    hazchemClass: "CLASS 3 / 6.1 - FLAMMABLE & TOXIC",
    unNumber: "UN 1282",
    commercialDispatchRef: "CD-GAJ-2026-9818",
    purpose: "LOADING OF SPECIALTY CHEMICALS",
    loadingGantry: "SPECIALTY-BAY-01",
    targetWeightMT: 25.0,
    authorizedBy: "Amit Roy (Commercial Dispatch)",
    securityApprovalStatus: "PENDING_GATE_CHECK"
  }
};
