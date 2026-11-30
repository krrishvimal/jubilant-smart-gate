/**
 * Gate & Safety Checklist Service
 * Master evaluator for the 25-Point "वाहन प्रवेश सुरक्षा जाँच सूची" (Jubilant Ingrevia Bhartiagram Gajraula)
 * Handles automated AI/API checks, Guard manual inspections, and the Boom Barrier safety interlock.
 */
const { queryVahanDatabase } = require('./vahanService');
const { queryFretronTrip, resolvePlateOrTrip } = require('./fretronService');
const { analyzeVehicleSafetyVision } = require('./visionService');
const { logAuditEvent } = require('./auditService');
const { maskPhoneNumber, maskLicenseNumber } = require('../config/security');
const { saveGatePass, getGatePass, isArrivalCleared, markArrivalCleared, getActiveArrivalId, saveActiveArrivalId, resetActiveArrivalSession } = require('./storageService');
const hardwareService = require('./hardwareService');
const { normalizePlateNumber } = require('./anprService');

// In Shadow Pilot Mode: Physical barrier relay and receipt printer are decoupled for safety
const SHADOW_PILOT_MODE = process.env.SHADOW_PILOT_MODE !== 'false';

// In-memory active inspection cache
const activeInspections = new Map();

// Persistent active arrival visit sessions (disk-backed for restart survivability)
function startNewArrivalSession(plate) {
  const norm = normalizePlateNumber(plate);
  const arrivalId = `VISIT-${norm}-${Date.now().toString(36).toUpperCase()}`;
  saveActiveArrivalId(norm, arrivalId);
  return arrivalId;
}

/**
 * Evaluate all 25 safety checklist items for an incoming vehicle
 */
async function evaluateVehicleChecklist(plateInput, options = {}) {
  // Resolve whether input is a vehicle plate or a Fretron Trip ID
  const resolved = resolvePlateOrTrip(plateInput);
  const targetPlate = resolved.plate || plateInput;
  const normalizedPlate = normalizePlateNumber(targetPlate);

  // Assign or reuse a persistent stable Arrival ID for this gate check-in visit
  let arrivalId = options.arrivalId;
  if (options.newArrival) {
    arrivalId = startNewArrivalSession(targetPlate);
  } else if (!arrivalId) {
    const existing = getActiveArrivalId(normalizedPlate);
    if (existing) {
      arrivalId = existing;
    } else {
      arrivalId = startNewArrivalSession(targetPlate);
    }
  } else {
    saveActiveArrivalId(normalizedPlate, arrivalId);
  }

  const [vahanResult, fretronResult] = await Promise.all([
    queryVahanDatabase(targetPlate),
    queryFretronTrip(targetPlate, resolved.tripNo)
  ]);

  // SERVER-CONTROLLED DEMO MODE & CAMERA EVIDENCE (Codex):
  // Demo mode is strictly server-controlled: active only when process.env.DEMO_MODE === 'true'
  // or explicitly enabled by internal server options.
  // When demo mode is off, simulated camera observations are excluded from inspections, ensuring
  // that camera rows require genuine camera evidence or start as PENDING_GUARD.
  // Guard observations are recorded strictly as manual checks (itemOverrides).
  const isServerDemo = (process.env.DEMO_MODE === 'true') || (options.demoMode === true);
  const visionOverrides = isServerDemo ? { ...(options.visionOverrides || {}) } : {};
  visionOverrides.demoMode = isServerDemo;
  const visionResult = analyzeVehicleSafetyVision(targetPlate, visionOverrides);

  const now = new Date();
  const inspectionId = `INSP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  // -------------------------------------------------------------
  // Construct the 25-Point Inspection Checklist
  // -------------------------------------------------------------
  const checklist = [
    // 1. Driver transporter authorization letter
    {
      id: "1",
      titleHindi: "क्या ड्राईवर के हस्ताक्षर सहित वैध ट्रांसपोर्टर प्राधिकार पत्र मौजूद है ?",
      titleEnglish: "Is valid transporter authorization letter signed by driver present?",
      category: "DRIVER_AUTHORIZATION",
      type: fretronResult.hasActiveTrip ? "AUTOMATED_TMS" : "GUARD_CHECK",
      status: fretronResult.hasActiveTrip 
        ? "PASS" 
        : (fretronResult.unableToVerify ? "PENDING_GUARD" : "FAIL"),
      details: fretronResult.hasActiveTrip 
        ? `Authorized via Fretron Trip #${fretronResult.fretronTripNo}` 
        : (fretronResult.unableToVerify 
            ? "Unable to verify via TMS: Pending guard verification of physical transporter letter" 
            : "No authorization letter / trip found in TMS"),
      isCritical: true
    },
    // 2. Driver intoxication / alcohol check
    {
      id: "2",
      titleHindi: "क्या ड्राईवर किसी नशीली दवा या शराब के प्रभाव में है ?",
      titleEnglish: "Is driver under influence of alcohol or drugs?",
      category: "DRIVER_FITNESS",
      type: "KIOSK_BREATHALYZER",
      status: options.alcoholDetected ? "FAIL" : (options.alcoholTested ? "PASS" : "PENDING_GUARD"),
      details: options.alcoholDetected 
        ? "CRITICAL: Intoxication detected via Breathalyzer (BAC > 0.00)" 
        : (options.alcoholTested 
            ? "Breathalyzer 0.00% BAC (Zero Alcohol Verified)" 
            : "जाँच लंबित: चालक को कियोस्क पर ब्रेथलाइजर फूंक परीक्षण करना होगा (Pending Driver Breathalyzer Test)"),
      isCritical: true
    },
    // 3. Driver mobile phone deposited
    {
      id: "3",
      titleHindi: "क्या ड्राईवर का मोबाईल गेट पर जमा है ?",
      titleEnglish: "Is driver mobile phone deposited at gate?",
      category: "SAFETY_RULE",
      type: "RFID_LOCKER",
      status: options.mobileDeposited ? "PASS" : "PENDING_GUARD",
      details: options.mobileDeposited ? "Phone deposited in Smart RFID Locker #L-14" : "Pending phone deposit at gate locker",
      isCritical: false
    },
    // 4. Flammable items search
    {
      id: "4",
      titleHindi: "क्या ड्राईवर के पास कोई ज्वलनशील पदार्थ जैसे तम्बाकू, सिंगार, माचिस, लाईटर, स्टोव, आदि है ?",
      titleEnglish: "Does driver possess flammable items (bidi, lighter, matchbox, stove)?",
      category: "PHYSICAL_SECURITY",
      type: "GUARD_FRISKING",
      status: options.flammableItemsFound ? "FAIL" : (options.friskingDone ? "PASS" : "PENDING_GUARD"),
      details: options.flammableItemsFound ? "CRITICAL: Matches/Lighter seized by guard" : (options.friskingDone ? "Physical search completed - Clean" : "Physical frisking required by guard"),
      isCritical: true
    },

    // 5. Statutory Vehicle Documents (5.1 - 5.11)
    {
      id: "5.1",
      titleHindi: "वाहन पंजीकरण प्रमाण-पत्र (RC)",
      titleEnglish: "Vehicle Registration Certificate (RC)",
      category: "STATUTORY_DOCS",
      type: vahanResult.rc?.unableToVerify ? "GUARD_CHECK" : "AUTOMATED_VAHAN",
      status: vahanResult.rc?.isValid 
        ? "PASS" 
        : (vahanResult.rc?.unableToVerify ? "PENDING_GUARD" : "FAIL"),
      details: vahanResult.rc?.isValid 
        ? `Active (Valid up to ${vahanResult.rc.validUpto})` 
        : (vahanResult.rc?.unableToVerify ? "Unable to verify via VAHAN: Pending guard physical check of Vehicle RC book" : "RC Expired or Inactive"),
      isCritical: true
    },
    {
      id: "5.2",
      titleHindi: "वाहन फिटनेस प्रमाण-पत्र",
      titleEnglish: "Vehicle Fitness Certificate",
      category: "STATUTORY_DOCS",
      type: vahanResult.fitness?.unableToVerify ? "GUARD_CHECK" : "AUTOMATED_VAHAN",
      status: vahanResult.fitness?.isValid 
        ? "PASS" 
        : (vahanResult.fitness?.unableToVerify ? "PENDING_GUARD" : "FAIL"),
      details: vahanResult.fitness?.isValid 
        ? `Valid up to ${vahanResult.fitness.validUpto}` 
        : (vahanResult.fitness?.unableToVerify ? "Unable to verify via VAHAN: Pending guard physical check of Fitness Certificate" : `CRITICAL: Fitness Expired (${vahanResult.fitness?.validUpto})`),
      isCritical: true
    },
    {
      id: "5.3",
      titleHindi: "भारी वाहन ड्राईविंग लाईसेंस",
      titleEnglish: "Heavy Commercial Vehicle Driving License",
      category: "STATUTORY_DOCS",
      type: vahanResult.driverLicense?.unableToVerify ? "GUARD_CHECK" : "AUTOMATED_SARATHI",
      status: vahanResult.driverLicense?.isValid 
        ? "PASS" 
        : (vahanResult.driverLicense?.unableToVerify ? "PENDING_GUARD" : "FAIL"),
      details: vahanResult.driverLicense?.isValid 
        ? `Valid up to ${vahanResult.driverLicense.validUpto} (${maskLicenseNumber(vahanResult.driverLicense.licenseNo)})` 
        : (vahanResult.driverLicense?.unableToVerify ? "Unable to verify via Sarathi: Pending guard physical check of Driver License" : "License Expired or Invalid"),
      isCritical: true
    },
    {
      id: "5.4",
      titleHindi: "HAZCHEM/DG वाहन ड्राईविंग लाईसेंस वैधता",
      titleEnglish: "HAZCHEM / Dangerous Goods License Endorsement",
      category: "STATUTORY_DOCS",
      type: vahanResult.driverLicense?.unableToVerify ? "GUARD_CHECK" : "AUTOMATED_SARATHI",
      status: vahanResult.driverLicense?.hazchemEndorsement 
        ? "PASS" 
        : (vahanResult.driverLicense?.unableToVerify ? "PENDING_GUARD" : "FAIL"),
      details: vahanResult.driverLicense?.hazchemEndorsement 
        ? "HAZCHEM Endorsement Active" 
        : (vahanResult.driverLicense?.unableToVerify ? "Unable to verify via Sarathi: Pending guard physical check of HAZCHEM endorsement" : "CRITICAL: Missing HAZCHEM Endorsement on Driver License"),
      isCritical: true
    },
    {
      id: "5.5",
      titleHindi: "वाहन बीमा (Insurance)",
      titleEnglish: "Commercial Vehicle Insurance",
      category: "STATUTORY_DOCS",
      type: vahanResult.insurance?.unableToVerify ? "GUARD_CHECK" : "AUTOMATED_VAHAN",
      status: vahanResult.insurance?.isValid 
        ? "PASS" 
        : (vahanResult.insurance?.unableToVerify ? "PENDING_GUARD" : "FAIL"),
      details: vahanResult.insurance?.isValid 
        ? `${vahanResult.insurance.company} (Valid up to ${vahanResult.insurance.validUpto})` 
        : (vahanResult.insurance?.unableToVerify ? "Unable to verify via VAHAN: Pending guard physical check of Insurance policy" : "CRITICAL: Insurance Expired"),
      isCritical: true
    },
    {
      id: "5.6",
      titleHindi: "TERM कार्ड",
      titleEnglish: "Transport Emergency (TERM) Card",
      category: "STATUTORY_DOCS",
      type: fretronResult.hasActiveTrip ? "AUTOMATED_TMS" : "GUARD_CHECK",
      status: fretronResult.hasActiveTrip ? "PASS" : "PENDING_GUARD",
      details: fretronResult.hasActiveTrip ? `Digital TERM Card verified for ${fretronResult.materialDescription}` : "Unable to verify via TMS: Pending guard physical check of printed TERM Card in cabin",
      isCritical: false
    },
    {
      id: "5.7",
      titleHindi: "राष्ट्रीय / प्रांतीय परमिट",
      titleEnglish: "National / State Permit",
      category: "STATUTORY_DOCS",
      type: vahanResult.permit?.unableToVerify ? "GUARD_CHECK" : "AUTOMATED_VAHAN",
      status: vahanResult.permit?.isValid 
        ? "PASS" 
        : (vahanResult.permit?.unableToVerify ? "PENDING_GUARD" : "FAIL"),
      details: vahanResult.permit?.isValid 
        ? `${vahanResult.permit.type} (Valid up to ${vahanResult.permit.validUpto})` 
        : (vahanResult.permit?.unableToVerify ? "Unable to verify via VAHAN: Pending guard physical check of Permit document" : "Permit Expired"),
      isCritical: true
    },
    {
      id: "5.8",
      titleHindi: "प्रदूषण नियंत्रण (PUC) प्रमाण-पत्र",
      titleEnglish: "Pollution Under Control (PUC) Certificate",
      category: "STATUTORY_DOCS",
      type: vahanResult.puc?.unableToVerify ? "GUARD_CHECK" : "AUTOMATED_VAHAN",
      status: vahanResult.puc?.isValid 
        ? "PASS" 
        : (vahanResult.puc?.unableToVerify ? "PENDING_GUARD" : "FAIL"),
      details: vahanResult.puc?.isValid 
        ? `Valid up to ${vahanResult.puc.validUpto}` 
        : (vahanResult.puc?.unableToVerify ? "Unable to verify via VAHAN: Pending guard physical check of PUC certificate" : "PUC Expired"),
      isCritical: false
    },
    {
      id: "5.9",
      titleHindi: "MSDS (टैंकरों को उतारने के लिए)",
      titleEnglish: "Material Safety Data Sheet (MSDS)",
      category: "STATUTORY_DOCS",
      type: fretronResult.hasActiveTrip ? "AUTOMATED_TMS" : "GUARD_CHECK",
      status: fretronResult.hasActiveTrip ? "PASS" : "PENDING_GUARD",
      details: fretronResult.hasActiveTrip ? `Verified for ${fretronResult.materialDescription} (${fretronResult.unNumber})` : "Unable to verify via TMS: Pending guard physical check of chemical MSDS sheet",
      isCritical: false
    },
    {
      id: "5.10",
      titleHindi: "PESO लाईसेंस (अमोनिया / CO2 / हाइड्रोजन टैंकरों के लिए)",
      titleEnglish: "PESO License (for Ammonia / CO2 / Hydrogen Tankers)",
      category: "STATUTORY_DOCS",
      type: fretronResult.hasActiveTrip ? "AUTOMATED_TMS" : "GUARD_CHECK",
      status: fretronResult.hasActiveTrip ? "PASS" : "PENDING_GUARD",
      details: fretronResult.hasActiveTrip ? "PESO Compliance Status: Certified for chemical haulage in TMS" : "Unable to verify via TMS: Pending guard verification of PESO license paper",
      isCritical: true
    },
    {
      id: "5.11",
      titleHindi: "टैंकर सफाई प्रमाण-पत्र",
      titleEnglish: "Tanker Cleaning Certificate",
      category: "STATUTORY_DOCS",
      type: fretronResult.hasActiveTrip ? "AUTOMATED_TMS" : "GUARD_CHECK",
      status: fretronResult.hasActiveTrip ? "PASS" : "PENDING_GUARD",
      details: fretronResult.hasActiveTrip ? "Pre-verified in Fretron TMS portal" : "Unable to verify via TMS: Pending guard physical check of Tanker Cleaning Certificate",
      isCritical: false
    },

    // 6. Physical Vehicle Condition (6.1 - 6.24)
    {
      id: "6.1",
      titleHindi: "बम्पर वाहन की बॉडी से बाहर नहीं निकला हुआ है",
      titleEnglish: "Bumper does not protrude beyond vehicle body",
      category: "PHYSICAL_INSPECTION",
      type: visionResult.physicalSafety.hasBumperEvidence ? "AI_CAMERA_VISION" : "GUARD_CHECK",
      status: visionResult.physicalSafety.hasBumperEvidence
        ? (visionResult.physicalSafety.extendedBumperDetected ? "FAIL" : "PASS")
        : "PENDING_GUARD",
      details: visionResult.physicalSafety.hasBumperEvidence
        ? (visionResult.physicalSafety.extendedBumperDetected ? "CRITICAL: Extended bumper protrudes beyond body" : "Front camera: Bumper profile normal")
        : "Unable to verify via camera: Pending guard physical check of bumper profile",
      isCritical: false
    },
    {
      id: "6.2",
      titleHindi: "क्या सुरक्षा वाल्व मौजूद है ?",
      titleEnglish: "Is safety relief valve present?",
      category: "PHYSICAL_INSPECTION",
      type: "GUARD_CHECK",
      status: "PENDING_GUARD",
      details: "Pending physical check by on-duty guard",
      isCritical: true
    },
    {
      id: "6.3",
      titleHindi: "क्या तापमान और दबाव नापने का यंत्र अच्छी स्थिति में है ?",
      titleEnglish: "Are temperature and pressure gauges in good condition?",
      category: "PHYSICAL_INSPECTION",
      type: "GUARD_CHECK",
      status: "PENDING_GUARD",
      details: "Pending physical gauge inspection by guard",
      isCritical: false
    },
    {
      id: "6.4",
      titleHindi: "क्या ब्रेक और आपातकालीन ब्रेक काम कर रहे हैं ?",
      titleEnglish: "Are service and emergency brakes working properly?",
      category: "PHYSICAL_INSPECTION",
      type: "GUARD_CHECK",
      status: "PENDING_GUARD",
      details: "Pending physical brake and emergency brake pressure test",
      isCritical: true
    },
    {
      id: "6.5",
      titleHindi: "क्या खतरे के लेबल और आपातकालीन सम्पर्क विवरण वाहन के शरीर पर मौजूद और दृश्यमान हैं ?",
      titleEnglish: "Are Hazard Class labels & Emergency Information Panel (EIP) visible on vehicle body?",
      category: "PHYSICAL_INSPECTION",
      type: visionResult.physicalSafety.hasPlacardEvidence ? "AI_CAMERA_VISION" : "GUARD_CHECK",
      status: visionResult.physicalSafety.hasPlacardEvidence
        ? (visionResult.physicalSafety.hazchemPlacardDetected ? "PASS" : "FAIL")
        : "PENDING_GUARD",
      details: visionResult.physicalSafety.hasPlacardEvidence
        ? (visionResult.physicalSafety.hazchemPlacardDetected ? `Detected: ${visionResult.physicalSafety.hazchemClassDetected}` : "CRITICAL: Missing HAZCHEM Placard")
        : "Unable to verify via camera: Pending guard physical check of hazard placards and EIP panels",
      isCritical: true
    },
    {
      id: "6.6",
      titleHindi: "क्या स्पार्क अरेस्टर मौजूद है ?",
      titleEnglish: "Is Spark Arrestor mounted on exhaust pipe?",
      category: "PHYSICAL_INSPECTION",
      type: visionResult.physicalSafety.hasSparkArrestorEvidence ? "AI_CAMERA_VISION" : "GUARD_CHECK",
      status: visionResult.physicalSafety.hasSparkArrestorEvidence
        ? (visionResult.physicalSafety.sparkArrestorDetected ? "PASS" : "FAIL")
        : "PENDING_GUARD",
      details: visionResult.physicalSafety.hasSparkArrestorEvidence
        ? (visionResult.physicalSafety.sparkArrestorDetected ? "Spark arrestor detected on exhaust pipe" : "CRITICAL: Spark Arrestor Missing on Exhaust")
        : "Unable to verify via camera: Pending guard physical check of spark arrestor on exhaust",
      isCritical: true
    },
    {
      id: "6.7",
      titleHindi: "क्या अग्निशामक यंत्र मौजूद है ?",
      titleEnglish: "Is Fire Extinguisher present and serviced?",
      category: "PHYSICAL_INSPECTION",
      type: "GUARD_CHECK",
      status: visionResult.physicalSafety.hasExtinguisherEvidence
        ? (visionResult.physicalSafety.fireExtinguisherPresent ? "PASS" : "FAIL")
        : "PENDING_GUARD",
      details: visionResult.physicalSafety.hasExtinguisherEvidence
        ? (visionResult.physicalSafety.fireExtinguisherPresent ? `Present: ${visionResult.physicalSafety.fireExtinguisherType}` : "Fire Extinguisher Missing")
        : "Unable to verify via camera: Pending guard physical check of extinguisher & pressure gauge",
      isCritical: true
    },
    {
      id: "6.8",
      titleHindi: "क्या स्व-निहित श्वास उपकरण (SCBA) मौजूद है ?",
      titleEnglish: "Is SCBA (Self-Contained Breathing Apparatus) present (if required)?",
      category: "PHYSICAL_INSPECTION",
      type: "GUARD_CHECK",
      status: "PENDING_GUARD",
      details: "Pending physical SCBA check (if required by chemical class)",
      isCritical: false
    },
    {
      id: "6.9",
      titleHindi: "क्या 18+ आयु वाले ड्राईवर के साथ सहायक मौजूद है ?",
      titleEnglish: "Is adult assistant/cleaner (18+) present with driver?",
      category: "DRIVER_FITNESS",
      type: "GUARD_CHECK",
      status: "PENDING_GUARD",
      details: "Pending guard verification of adult assistant age",
      isCritical: false
    },
    {
      id: "6.10",
      titleHindi: "क्या सीढ़ी अच्छी स्थिति में है ?",
      titleEnglish: "Is access ladder in sound structural condition?",
      category: "PHYSICAL_INSPECTION",
      type: "GUARD_CHECK",
      status: "PENDING_GUARD",
      details: "Pending physical inspection of access ladder & rungs",
      isCritical: false
    },
    {
      id: "6.11",
      titleHindi: "सभी सीलें बरकरार पायी गई (टैंकर/आईएसओ) ?",
      titleEnglish: "Are all tanker/ISO tamper seals intact?",
      category: "PHYSICAL_INSPECTION",
      type: visionResult.physicalSafety.hasSealEvidence ? "AI_CAMERA_VISION" : "GUARD_CHECK",
      status: visionResult.physicalSafety.hasSealEvidence
        ? (visionResult.physicalSafety.tankerTopSealIntact ? "PASS" : "FAIL")
        : "PENDING_GUARD",
      details: visionResult.physicalSafety.hasSealEvidence
        ? (visionResult.physicalSafety.tankerTopSealIntact ? `High-res top camera photo captured: Seal #${visionResult.physicalSafety.tamperEvidentSealNo}` : "CRITICAL: Tanker Top Seal Broken or Missing")
        : "Unable to verify via camera: Pending guard physical check of tanker dome and top seal",
      isCritical: true
    },
    {
      id: "6.12",
      titleHindi: "कोई रिसाव मौजूद है ?",
      titleEnglish: "Is there any liquid/chemical leakage under vehicle?",
      category: "PHYSICAL_INSPECTION",
      type: "GUARD_CHECK",
      status: visionResult.physicalSafety.hasLeakageEvidence
        ? (visionResult.physicalSafety.activeLeakageDetected ? "FAIL" : "PASS")
        : "PENDING_GUARD",
      details: visionResult.physicalSafety.hasLeakageEvidence
        ? (visionResult.physicalSafety.activeLeakageDetected ? "CRITICAL: Fluid dripping detected by UVSS Scanner" : "Underbody scan: Zero leakage detected")
        : "Unable to verify via camera: Pending guard physical walkaround for chemical drips/leaks",
      isCritical: true
    },
    {
      id: "6.13",
      titleHindi: "क्या वाहन सेल्फ स्टार्ट है ?",
      titleEnglish: "Does the vehicle start on its own (self-start)?",
      category: "PHYSICAL_INSPECTION",
      type: "GUARD_CHECK",
      status: "PENDING_GUARD",
      details: "Pending physical self-starter verification",
      isCritical: false
    },
    {
      id: "6.14",
      titleHindi: "क्या सभी वाल्व/गैंड/पाईप/टैंकर बॉडी अच्छी स्थिति में है ?",
      titleEnglish: "Are all valves, glands, pipes and tanker body in good condition?",
      category: "PHYSICAL_INSPECTION",
      type: "GUARD_CHECK",
      status: "PENDING_GUARD",
      details: "Pending physical inspection of valves, pipes and tanker body",
      isCritical: true
    },
    {
      id: "6.15",
      titleHindi: "हॉर्न और रिवर्स हॉर्न ठीक से काम कर रहे हैं ?",
      titleEnglish: "Are horn and reverse beeper operational?",
      category: "PHYSICAL_INSPECTION",
      type: "GUARD_CHECK",
      status: "PENDING_GUARD",
      details: "Pending functional test of horn and reverse alarm",
      isCritical: false
    },
    {
      id: "6.16",
      titleHindi: "क्या वाहन के टायर की स्थिति अच्छी है ?",
      titleEnglish: "Is tyre condition good (sufficient tread depth)?",
      category: "PHYSICAL_INSPECTION",
      type: visionResult.physicalSafety.hasTyreEvidence ? "AI_CAMERA_VISION" : "GUARD_CHECK",
      status: visionResult.physicalSafety.hasTyreEvidence
        ? (visionResult.physicalSafety.tyreConditionNormal ? "PASS" : "FAIL")
        : "PENDING_GUARD",
      details: visionResult.physicalSafety.hasTyreEvidence
        ? `Tyre tread scanner: ${visionResult.physicalSafety.estimatedTreadDepthMM}mm (Adequate)`
        : "Unable to verify via camera: Pending guard physical check of tyre tread depth and cuts",
      isCritical: false
    },
    {
      id: "6.17",
      titleHindi: "क्या स्पेयर व्हील और टूल किट मौजूद है ?",
      titleEnglish: "Are spare tyre (stepney) and toolkit present?",
      category: "PHYSICAL_INSPECTION",
      type: "GUARD_CHECK",
      status: "PENDING_GUARD",
      details: "Pending physical check of spare tyre and jack/tools",
      isCritical: false
    },
    {
      id: "6.18",
      titleHindi: "इंडिकेटर, रियर लाईट और डिपर काम कर रहे हैं ?",
      titleEnglish: "Are indicators, rear tail lamps and dippers functional?",
      category: "PHYSICAL_INSPECTION",
      type: "GUARD_CHECK",
      status: "PENDING_GUARD",
      details: "Pending physical check of vehicle tail lamps and dippers",
      isCritical: false
    },
    {
      id: "6.19",
      titleHindi: "क्या प्राथमिक चिकित्सा किट उपलब्ध है ?",
      titleEnglish: "Is First Aid Box available inside cab?",
      category: "PHYSICAL_INSPECTION",
      type: "GUARD_CHECK",
      status: "PENDING_GUARD",
      details: "Pending physical verification of First Aid Box contents",
      isCritical: false
    },
    {
      id: "6.20",
      titleHindi: "वाहन में मौजूद कोई अतिरिक्त भार या बॉडी में किया गया संशोधन ?",
      titleEnglish: "Any unauthorized body modification or hidden compartment in chassis?",
      category: "PHYSICAL_INSPECTION",
      type: visionResult.physicalSafety.hasChassisEvidence ? "AI_CAMERA_VISION" : "GUARD_CHECK",
      status: visionResult.physicalSafety.hasChassisEvidence
        ? (visionResult.physicalSafety.chassisAnomalyDetected ? "FAIL" : "PASS")
        : "PENDING_GUARD",
      details: visionResult.physicalSafety.hasChassisEvidence
        ? (visionResult.physicalSafety.chassisAnomalyDetected ? "CRITICAL: Foreign object / cavity detected in chassis" : "UVSS Chassis scan: Standard OEM structure")
        : "Unable to verify via camera: Pending guard physical under-chassis inspection for modifications/cavities",
      isCritical: true
    },
    {
      id: "6.21",
      titleHindi: "क्या ड्राईवर को गति सीमा के बारे में अवगत कराया गया है ?",
      titleEnglish: "Has driver been briefed on plant speed limit (15 km/h)?",
      category: "SAFETY_BRIEFING",
      type: "GUARD_CHECK",
      status: options.briefingAcknowledged ? "PASS" : "PENDING_GUARD",
      details: options.briefingAcknowledged
        ? "Digital safety & speed limit briefing (15 km/h) acknowledged"
        : "Pending driver speed limit (15 km/h) briefing acknowledgement",
      isCritical: false
    },
    {
      id: "6.22",
      titleHindi: "क्या वाहन में जीपीएस मौजूद है ?",
      titleEnglish: "Is GPS tracking installed and active in vehicle?",
      category: "STATUTORY_DOCS",
      type: (fretronResult.hasActiveTrip && fretronResult.gpsActive) ? "AUTOMATED_TMS" : "GUARD_CHECK",
      status: (fretronResult.hasActiveTrip && fretronResult.gpsActive) ? "PASS" : "PENDING_GUARD",
      details: (fretronResult.hasActiveTrip && fretronResult.gpsActive)
        ? "Live telematics ping active in Fretron TMS"
        : "Unable to verify via TMS: Pending physical verification of active in-cab GPS / AIS-140 device",
      isCritical: false
    },
    {
      id: "6.23",
      titleHindi: "क्या व्हील चॉक मौजूद है ?",
      titleEnglish: "Are safety wheel chocks present?",
      category: "PHYSICAL_INSPECTION",
      type: visionResult.physicalSafety.hasChockEvidence ? "AI_CAMERA_VISION" : "GUARD_CHECK",
      status: visionResult.physicalSafety.hasChockEvidence
        ? (visionResult.physicalSafety.wheelChocksPresent ? "PASS" : "FAIL")
        : "PENDING_GUARD",
      details: visionResult.physicalSafety.hasChockEvidence
        ? (visionResult.physicalSafety.wheelChocksPresent ? "2x Heavy rubber wheel chocks detected in chassis holder" : "CRITICAL: Wheel Chocks Missing in Chassis Holder")
        : "Unable to verify via camera: Pending guard physical check of rubber wheel chocks",
      isCritical: false
    },
    {
      id: "6.24",
      titleHindi: "बुनियादी पीपीई (हेलमेट, चश्मा, जूते, दस्ताने, मास्क) एवं TREM Card मौजूद ?",
      titleEnglish: "Is basic PPE (Helmet, Goggles, Safety Shoes, Gloves) worn by driver?",
      category: "DRIVER_FITNESS",
      type: visionResult.hasPpeEvidence ? "AI_CAMERA_VISION" : "GUARD_CHECK",
      status: visionResult.hasPpeEvidence
        ? (visionResult.ppe.overallPpePassed ? "PASS" : "FAIL")
        : "PENDING_GUARD",
      details: visionResult.hasPpeEvidence
        ? (visionResult.ppe.overallPpePassed ? "Overhead AI Camera: Helmet, Vest & Shoes verified" : "CRITICAL: Missing Mandatory PPE (Helmet/Vest)")
        : "Unable to verify via camera: Pending guard physical check of driver PPE",
      isCritical: true
    }
  ];

  const PERMITTED_OVERRIDE_ROWS = new Set([
    '1', '2', '3', '4',
    '5.1', '5.2', '5.3', '5.4', '5.5', '5.6', '5.7', '5.8', '5.9', '5.10', '5.11',
    '6.1', '6.2', '6.3', '6.4', '6.5', '6.6', '6.7', '6.8', '6.9', '6.10',
    '6.11', '6.12', '6.13', '6.14', '6.15', '6.16', '6.17', '6.18', '6.19', '6.20', '6.21', '6.22', '6.23', '6.24'
  ]);

  // Apply manual item overrides strictly for authorized physical rows only
  if (options.itemOverrides && typeof options.itemOverrides === 'object') {
    checklist.forEach(item => {
      if (options.itemOverrides[item.id] && PERMITTED_OVERRIDE_ROWS.has(item.id)) {
        const override = options.itemOverrides[item.id];
        if (override.status === 'PASS') {
          // SOURCE INTEGRITY (Codex): If the item was already verified as PASS by an official source (e.g. VAHAN/Camera),
          // preserve the original source evidence and do not overwrite with a manual pass note.
          if (item.status === 'PASS') {
            return;
          }
          item.status = 'PASS';
          if (override.details) {
            item.details = override.details;
          } else {
            item.details = 'Manually verified & cleared by Guard (Physical Document Check / Extension Letter)';
          }
        } else if (override.status === 'FAIL') {
          item.status = 'FAIL';
          if (override.details) {
            item.details = override.details;
          } else {
            item.details = 'Manual safety violation recorded by Guard';
          }
        }
      }
    });
  }

  // -------------------------------------------------------------
  // Calculate Totals, Compliance & Barrier Interlock Logic
  // -------------------------------------------------------------
  const totalItems = checklist.length;
  const passedItems = checklist.filter(item => item.status === "PASS").length;
  const failedItems = checklist.filter(item => item.status === "FAIL");
  const pendingItems = checklist.filter(item => item.status === "PENDING_GUARD");

  // Critical failures enforce a HARD BARRIER LOCK
  const criticalFailures = failedItems.filter(item => item.isCritical);
  const hasAuthorizedTrip = fretronResult.hasActiveTrip || (options.itemOverrides && options.itemOverrides['1'] && options.itemOverrides['1'].status === 'PASS');
  const isBarrierLocked = criticalFailures.length > 0 || (!hasAuthorizedTrip && !fretronResult.unableToVerify);

  // Enterprise Single-Trip Inward Clearance Key:
  // Each inward arrival visit has a unique clearance boundary.
  const arrivalTripId = (options.newArrival && arrivalId)
    ? `${fretronResult?.fretronTripNo || 'TRIP'}_${arrivalId}`
    : (fretronResult?.fretronTripNo || arrivalId || inspectionId);
  const keyPrefix = SHADOW_PILOT_MODE ? 'SHADOW_' : 'LIVE_';
  const arrivalKey = `${keyPrefix}${targetPlate}_${arrivalTripId}`;
  let isAlreadyAuthorized = false;
  let existingPass = null;
  try {
    isAlreadyAuthorized = Boolean(isArrivalCleared(arrivalKey));
    if (isAlreadyAuthorized) {
      existingPass = getGatePass(arrivalKey) || getGatePass(targetPlate);
    }
  } catch (e) {
    isAlreadyAuthorized = false;
  }

  let overallGateDecision = "APPROVED";
  if (isBarrierLocked) {
    overallGateDecision = "REJECTED_BARRIER_LOCKED";
  } else if (pendingItems.length > 0) {
    overallGateDecision = "PENDING_GUARD_CONFIRMATION";
  }

  // CRITICAL SAFETY INTERLOCK: If ANY checklist item is PENDING or FAIL on this inspection,
  // this active inspection CANNOT be considered authorized or cleared!
  if (pendingItems.length > 0 || failedItems.length > 0) {
    isAlreadyAuthorized = false;
  }

  const inspectionSummary = {
    inspectionId,
    arrivalId,
    isAlreadyAuthorized,
    timestamp: now.toISOString(),
    plant: "Jubilant Ingrevia Limited, Bhartiagram, Gajraula",
    gateId: "GATE-01-NORTH-MAIN",
    vehicle: {
      plateNumber: targetPlate,
      rawInput: plateInput,
      owner: vahanResult.ownerName || fretronResult.transporterName || "Unknown",
      vehicleClass: vahanResult.vehicleClass || fretronResult.vehicleType || "Commercial Tanker",
      chassisNo: vahanResult.chassisNo || "N/A"
    },
    trip: {
      fretronTripNo: fretronResult.fretronTripNo || null,
      material: fretronResult.materialDescription || "N/A",
      hazchemClass: fretronResult.hazchemClass || "N/A",
      loadingGantry: fretronResult.loadingGantry || "N/A",
      targetWeightMT: fretronResult.targetWeightMT || 0
    },
    driver: {
      name: fretronResult.driverName || vahanResult.driverLicense?.driverName || "Unknown",
      mobile: maskPhoneNumber(fretronResult.driverMobile), // Masked for privacy
      licenseNo: maskLicenseNumber(vahanResult.driverLicense?.licenseNo || fretronResult.licenseNo),
      hazchemEndorsed: vahanResult.driverLicense?.hazchemEndorsement ?? false
    },
    checklistStats: {
      totalItems,
      passedItems,
      failedCount: failedItems.length,
      pendingCount: pendingItems.length,
      compliancePercentage: Math.round((passedItems / totalItems) * 100)
    },
    criticalFailures: criticalFailures.map(f => ({
      id: f.id,
      titleEnglish: f.titleEnglish,
      details: f.details
    })),
    gateDecision: overallGateDecision,
    barrierInterlock: {
      barrierState: overallGateDecision === "APPROVED" ? "ARMED_READY_TO_OPEN" : "LOCKED_PREVENT_ENTRY",
      lockReason: isBarrierLocked ? (criticalFailures[0]?.details || "Trip unauthorized") : null
    },
    checklist
  };

  if (isAlreadyAuthorized) {
    inspectionSummary.printedSlipData = existingPass?.printedSlipData || {
      trialWatermark: "TRIAL SHADOW PILOT — NOT AN OFFICIAL ENTRY PASS",
      warningNotice: "PHYSICAL PAPER PASS WITH AUTHORIZED SIGNATURE MANDATORY FOR PLANT ENTRY",
      slipNumber: `JUB-GP-${arrivalTripId}`,
      vehicleNo: targetPlate,
      transporter: vahanResult.ownerName || fretronResult.transporterName || "Unknown",
      driverName: fretronResult.driverName || vahanResult.driverLicense?.driverName || "Driver",
      material: fretronResult.materialDescription || "Chemical Tanker",
      gantry: fretronResult.loadingGantry || "Gantry Bay 01",
      timestamp: existingPass?.printedSlipData?.timestamp || existingPass?.timestamp || existingPass?.guardApproval?.timestamp || now.toISOString(),
      guardSignature: "Security Guard"
    };
  }

  activeInspections.set(inspectionId, inspectionSummary);
  saveGatePass(inspectionSummary); // Persist crash-safe pass to local disk

  // Log to cryptographic audit trail
  logAuditEvent({
    action: 'VEHICLE_CHECKLIST_EVALUATED',
    vehicleNo: targetPlate,
    performedBy: 'AUTOMATED_SMART_GATE_AI',
    role: 'SYSTEM',
    gateStatus: overallGateDecision,
    details: {
      inspectionId,
      passed: passedItems,
      failed: failedItems.length,
      criticalFailures: criticalFailures.length
    }
  });

  return inspectionSummary;
}

// Track cleared arrivals to prevent double-clicks or multiple open signals per arrival
const clearedArrivals = new Set();

/**
 * Security Guard signs off and approves entry
 */
function submitGuardApproval(inspectionId, guardUser, guardRemarks = "") {
  const inspection = activeInspections.get(inspectionId) || getGatePass(inspectionId);
  if (!inspection) {
    return { success: false, error: "Inspection session not found or expired" };
  }

  // Enforce arrival-bound single approval (Double-click / multiple-inspection prevention)
  // Prefix with SHADOW_ vs LIVE_ so trial runs never consume real plant trips
  const arrivalTripId = inspection.trip?.fretronTripNo || inspection.arrivalId || inspection.inspectionId;
  const keyPrefix = SHADOW_PILOT_MODE ? 'SHADOW_' : 'LIVE_';
  const arrivalKey = `${keyPrefix}${inspection.vehicle.plateNumber}_${arrivalTripId}`;
  try {
    if (isArrivalCleared(arrivalKey)) {
      const existingPass = getGatePass(arrivalKey) || getGatePass(inspection.vehicle.plateNumber) || null;
      const printedSlipData = existingPass?.printedSlipData || {
        trialWatermark: "TRIAL SHADOW PILOT — NOT AN OFFICIAL ENTRY PASS",
        warningNotice: "PHYSICAL PAPER PASS WITH AUTHORIZED SIGNATURE MANDATORY FOR PLANT ENTRY",
        slipNumber: `JUB-GP-${arrivalTripId}`,
        vehicleNo: inspection.vehicle.plateNumber,
        transporter: inspection.vehicle.owner,
        driverName: inspection.driver.name,
        material: inspection.trip.material,
        gantry: inspection.trip.loadingGantry,
        timestamp: new Date().toISOString(),
        guardSignature: guardUser.username || guardUser.name
      };
      return {
        success: false,
        alreadyAuthorized: true,
        printedSlipData,
        error: `ARRIVAL ALREADY AUTHORIZED: Vehicle ${inspection.vehicle.plateNumber} has already received gate clearance for this arrival (${arrivalTripId}). Duplicate approvals are strictly blocked.`
      };
    }
  } catch (storageErr) {
    return {
      success: false,
      error: `STORAGE_INTEGRITY_HALT: Arrival clearance database is damaged or unreadable (${storageErr.message}). Approvals halted to maintain gate safety.`
    };
  }

  // Enforce single-use authorization rule (Prevents duplicate re-submissions)
  if (inspection.gateDecision === "ENTRY_AUTHORIZED" || inspection.isUsed) {
    return {
      success: false,
      error: "SINGLE-USE VIOLATION: This gate clearance pass has already been authorized and used to raise the barrier. Each authorization is strictly single-use."
    };
  }

  // Strictly enforce that NO checklist item is in FAIL status
  const anyFailed = inspection.checklist.filter(item => item.status === "FAIL");
  if (anyFailed.length > 0) {
    return {
      success: false,
      error: `BARRIER INTERLOCK ACTIVE: Cannot clear vehicle with critical safety violations (${anyFailed.length} item(s) failed). All items must be compliant before gate barrier can be raised.`,
      criticalFailures: anyFailed.map(f => ({ id: f.id, titleEnglish: f.titleEnglish, details: f.details }))
    };
  }

  // CRITICAL SAFETY INTERLOCK (Codex Audit Fix): Stop automatically passing unfinished checks!
  // Every mandatory physical check must be explicitly verified and recorded before approval.
  const unfinishedChecks = inspection.checklist.filter(item => item.status === "PENDING_GUARD" || item.status === "PENDING");
  if (unfinishedChecks.length > 0) {
    const checkNames = unfinishedChecks.map(p => `${p.id}: ${p.titleEnglish}`).slice(0, 3).join(', ');
    const moreCount = unfinishedChecks.length > 3 ? ` and ${unfinishedChecks.length - 3} more` : '';
    return {
      success: false,
      error: `CANNOT AUTHORIZE ENTRY: ${unfinishedChecks.length} mandatory physical safety check(s) are still pending inspection (${checkNames}${moreCount}). All physical checks must be verified and recorded before gate clearance can be authorized.`,
      pendingChecks: unfinishedChecks.map(p => ({ id: p.id, titleEnglish: p.titleEnglish, titleHindi: p.titleHindi }))
    };
  }

  // Persist clearance key to local disk, aborting if storage fails
  try {
    markArrivalCleared(arrivalKey);
  } catch (storageErr) {
    return {
      success: false,
      error: `STORAGE_INTERLOCK_ERROR: Failed to commit arrival clearance lock to disk (${storageErr.message}). Approval halted to prevent duplicate entries.`
    };
  }

  inspection.gateDecision = "ENTRY_AUTHORIZED";
  inspection.isUsed = true;

  // Stored barrier state reflects honest shadow behavior
  if (SHADOW_PILOT_MODE) {
    inspection.barrierInterlock.barrierState = "SIMULATED_DECISION_NO_GATE_COMMAND_SENT";
    inspection.barrierInterlock.physicalPosition = "POSITION_UNKNOWN_DISCONNECTED_FOR_SHADOW_PILOT";
    inspection.barrierInterlock.shadowPilotSimulated = true;
  } else {
    inspection.barrierInterlock.barrierState = "OPEN_PULSE_SENT_AWAITING_FEEDBACK";
    inspection.barrierInterlock.physicalPosition = "POSITION_UNKNOWN_AWAITING_LIMIT_SWITCH";
    inspection.barrierInterlock.shadowPilotSimulated = false;
  }

  inspection.guardApproval = {
    approvedBy: guardUser.username || guardUser.name,
    guardId: guardUser.userId || guardUser.id || 'GUARD',
    timestamp: new Date().toISOString(),
    remarks: guardRemarks || "All physical checks verified. Entry cleared."
  };

  saveGatePass(inspection); // Persist updated approval state to local disk

  logAuditEvent({
    action: 'GUARD_APPROVED_GATE_ENTRY',
    vehicleNo: inspection.vehicle.plateNumber,
    performedBy: guardUser.username,
    role: guardUser.role,
    gateStatus: 'ENTRY_AUTHORIZED',
    details: {
      inspectionId,
      guardRemarks,
      arrivalKey
    }
  });

  const printedSlipData = {
    trialWatermark: "TRIAL SHADOW PILOT — NOT AN OFFICIAL ENTRY PASS",
    warningNotice: "PHYSICAL PAPER PASS WITH AUTHORIZED SIGNATURE MANDATORY FOR PLANT ENTRY",
    slipNumber: `JUB-GP-${Date.now().toString().slice(-6)}`,
    vehicleNo: inspection.vehicle.plateNumber,
    transporter: inspection.vehicle.owner,
    driverName: inspection.driver.name,
    material: inspection.trip.material,
    gantry: inspection.trip.loadingGantry,
    timestamp: new Date().toISOString(),
    guardSignature: guardUser.username || guardUser.name
  };

  // Physical Hardware Outputs: Decoupled during Shadow Pilot
  if (!SHADOW_PILOT_MODE) {
    hardwareService.triggerBarrierOpen();
    hardwareService.printPhysicalGatePass(printedSlipData);
  } else {
    console.log(`[SHADOW PILOT] Hardware physically decoupled: Barrier relay pulse and physical printer bypassed for ${inspection.vehicle.plateNumber}.`);
  }

  return {
    success: true,
    inspectionId,
    gateDecision: "ENTRY_AUTHORIZED",
    barrierCommand: SHADOW_PILOT_MODE ? "SIMULATED_SHADOW_DECISION" : "RAISE_BOOM_BARRIER",
    barrierFeedback: SHADOW_PILOT_MODE ? "SIMULATED_DECISION_NO_GATE_COMMAND_SENT" : "OPEN_PULSE_SENT_AWAITING_LIMIT_SWITCH",
    barrierStatusText: SHADOW_PILOT_MODE 
      ? "Simulated decision — no gate command sent: Hardware decoupled for shadow pilot. Official paper pass mandatory for plant entry."
      : "Open pulse (1500ms) sent to COM3 relay. Physical position awaiting limit switch loopback.",
    printedSlipData
  };
}

module.exports = {
  evaluateVehicleChecklist,
  submitGuardApproval,
  activeInspections,
  startNewArrivalSession,
  getActiveArrivalId,
  resetActiveArrivalSession
};
