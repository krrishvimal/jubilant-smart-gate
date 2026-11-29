/**
 * Mock Govt. VAHAN & Sarathi Database
 * Contains real-world test vehicles, including the exact tanker from Jubilant's slip.
 */
module.exports = {
  // Test Car from User's Camera Scan (GJ03ER0563 - Rajkot, Gujarat)
  "GJ03ER0563": {
    vehicleNo: "GJ03ER-0563",
    chassisNo: "MA3EWB31S00849201",
    engineNo: "K12MN8192014",
    vehicleClass: "LIGHT COMMERCIAL / UTILITY VEHICLE",
    ownerName: "PATEL LOGISTICS SERVICES",
    registrationDate: "2021-03-15",
    rcStatus: "ACTIVE",
    rcValidUpto: "2036-03-14",
    fitnessValidUpto: "2028-03-10",
    insuranceCompany: "BAJAJ ALLIANZ GENERAL INSURANCE",
    insurancePolicyNo: "BA-COM-88192031",
    insuranceValidUpto: "2027-11-20",
    permitType: "STATE / NATIONAL COMMERCIAL PERMIT",
    permitValidUpto: "2028-05-30",
    pucValidUpto: "2027-08-15",
    blacklisted: false,
    driverLicense: {
      licenseNo: "GJ03-2018009214",
      driverName: "RAJESH PATEL",
      validUpto: "2033-06-20",
      hazchemEndorsement: true,
      endorsementValidUpto: "2028-06-20"
    }
  },

  // 1. Valid Tanker from Jubilant's slip (GJ16AV7807)
  "GJ16AV7807": {
    vehicleNo: "GJ16AV-7807",
    chassisNo: "MAT426051G8H99124",
    engineNo: "E483CD9K12845",
    vehicleClass: "HEAVY GOODS VEHICLE - CHEMICAL TANKER",
    ownerName: "HAR JUG ENTERPRISES",
    registrationDate: "2018-04-12",
    rcStatus: "ACTIVE",
    rcValidUpto: "2033-04-11",
    fitnessValidUpto: "2027-11-20", // Valid
    insuranceCompany: "NEW INDIA ASSURANCE CO.",
    insurancePolicyNo: "NIA-COM-992182741",
    insuranceValidUpto: "2027-08-15", // Valid
    permitType: "NATIONAL PERMIT (HAZARDOUS GOODS)",
    permitValidUpto: "2028-03-31", // Valid
    pucValidUpto: "2027-05-10", // Valid
    blacklisted: false,
    driverLicense: {
      licenseNo: "1600 Sambhal",
      driverName: "ANKUR",
      validUpto: "2031-01-18",
      hazchemEndorsement: true, // Crucial for chemical transport
      endorsementValidUpto: "2028-01-18"
    }
  },

  // 2. Tanker with EXPIRED Fitness Certificate (Safety Hazard)
  "UP14BT8899": {
    vehicleNo: "UP14BT-8899",
    chassisNo: "MAT426051G8H88192",
    engineNo: "E483CD9K55123",
    vehicleClass: "HEAVY GOODS VEHICLE - ACID TANKER",
    ownerName: "SHARMA BULK CARRIERS",
    registrationDate: "2015-02-10",
    rcStatus: "ACTIVE",
    rcValidUpto: "2030-02-09",
    fitnessValidUpto: "2026-08-14", // EXPIRED!
    insuranceCompany: "ICICI LOMBARD GIC",
    insurancePolicyNo: "IL-HAZ-48192019",
    insuranceValidUpto: "2027-01-10",
    permitType: "STATE PERMIT (UP)",
    permitValidUpto: "2027-04-30",
    pucValidUpto: "2027-02-15",
    blacklisted: false,
    driverLicense: {
      licenseNo: "UP14-2016004921",
      driverName: "RAMESH SINGH",
      validUpto: "2029-09-12",
      hazchemEndorsement: true,
      endorsementValidUpto: "2027-09-12"
    }
  },

  // 3. Tanker with Driver Lacking HAZCHEM/DG Endorsement
  "MH04AZ1234": {
    vehicleNo: "MH04AZ-1234",
    chassisNo: "MAT426051G8H12345",
    engineNo: "E483CD9K99881",
    vehicleClass: "HEAVY GOODS VEHICLE - BULK TANKER",
    ownerName: "WESTERN LOGISTICS PVT LTD",
    registrationDate: "2020-07-20",
    rcStatus: "ACTIVE",
    rcValidUpto: "2035-07-19",
    fitnessValidUpto: "2027-06-30",
    insuranceCompany: "TATA AIG GENERAL INSURANCE",
    insurancePolicyNo: "TA-COM-58192011",
    insuranceValidUpto: "2027-09-15",
    permitType: "NATIONAL PERMIT",
    permitValidUpto: "2028-01-10",
    pucValidUpto: "2027-03-25",
    blacklisted: false,
    driverLicense: {
      licenseNo: "MH04-2019001824",
      driverName: "VIKRAM JADHAV",
      validUpto: "2030-05-14",
      hazchemEndorsement: false, // FAILED: Missing hazardous goods authorization!
      endorsementValidUpto: null
    }
  },

  // 4. Vehicle with EXPIRED Insurance
  "DL01AA5555": {
    vehicleNo: "DL01AA-5555",
    chassisNo: "MAT426051G8H55555",
    engineNo: "E483CD9K33333",
    vehicleClass: "MEDIUM GOODS VEHICLE",
    ownerName: "DELHI FREIGHT SERVICE",
    registrationDate: "2019-01-15",
    rcStatus: "ACTIVE",
    rcValidUpto: "2034-01-14",
    fitnessValidUpto: "2027-04-10",
    insuranceCompany: "ORIENTAL INSURANCE CO.",
    insurancePolicyNo: "OIC-HAZ-110293",
    insuranceValidUpto: "2026-10-01", // EXPIRED!
    permitType: "NATIONAL PERMIT",
    permitValidUpto: "2027-11-20",
    pucValidUpto: "2027-04-18",
    blacklisted: false,
    driverLicense: {
      licenseNo: "DL01-2018009214",
      driverName: "SUNIL KUMAR",
      validUpto: "2032-02-28",
      hazchemEndorsement: true,
      endorsementValidUpto: "2028-02-28"
    }
  }
};
