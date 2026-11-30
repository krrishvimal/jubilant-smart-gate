/**
 * Jubilant Ingrevia Smart Gate & Safety System
 * Microsoft Fluent / Honeywell Forge Frontend Controller
 */

// Application State
const state = {
  currentVehicle: 'GJ16AV7807',
  activeInspection: null,
  alcoholDetected: false,
  mobileDeposited: true,
  friskingDone: false,
  itemOverrides: {},
  currentFilter: 'ALL',
  activeLens: 'front',
  mediaStream: null,
  currentLanguage: 'en',
  currentGuard: {
    name: 'Ramesh Gangwar',
    badge: 'G-104',
    shift: 'Shift A (06:00 - 14:00)'
  }
};

/**
 * Modern In-App Toast & Notification System (Replaces Native Browser Popups)
 */
let lastToastMessage = '';
let lastToastTime = 0;

function showToast(message, type = 'info', durationMs = 4500) {
  const now = Date.now();
  // Debounce identical toast messages within 800ms to eliminate duplicate popups
  if (message === lastToastMessage && (now - lastToastTime) < 800) {
    return;
  }
  lastToastMessage = message;
  lastToastTime = now;

  let container = document.getElementById('appToastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'appToastContainer';
    container.className = 'app-toast-container';
    document.body.appendChild(container);
  }

  const icons = {
    success: '&#9989;',
    error: '&#9940;',
    warning: '&#9888;&#65039;',
    info: '&#8505;&#65039;'
  };

  const toast = document.createElement('div');
  toast.className = `app-toast toast-${type}`;
  toast.innerHTML = `
    <span class="app-toast-icon">${icons[type] || icons.info}</span>
    <div class="app-toast-body">${String(message).replace(/\n/g, '<br>')}</div>
    <button class="app-toast-close" onclick="this.parentElement.remove()">&times;</button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-12px)';
    setTimeout(() => toast.remove(), 320);
  }, durationMs);
}

// Global Alert Trap: Prevent ANY native browser popup alerts across the app
window.alert = function(msg) {
  showToast(String(msg), 'warning');
};

// Comprehensive Bilingual (English & हिन्दी) Dictionary
const I18N = {
  en: {
    plant_caption: "Bhartiagram, Gajraula Plant • Gate #01 Logistics Terminal",
    system_status: "HSE SMART GATE SYSTEM ONLINE",
    tab_gate: "Gate Clearance & Camera Feed",
    tab_checklist: "Safety Checklist (39-Point)",
    tab_kiosk: "Driver Safety Kiosk",
    tab_audit: "Plant HSE Audit Ledger",
    stage_kicker: "AUTOMATIC NUMBER PLATE RECOGNITION (ANPR)",
    stage_title: "Primary Gate Video Feed",
    lens_front: "Front ANPR (Lane 1)",
    lens_cab: "Driver Cabin & PPE",
    lens_chassis: "Under-Chassis UVSS",
    lens_webcam: "Live Camera / Phone",
    anpr_conf: "ANPR NUMBER PLATE MATCHED",
    front_feed_badge: "4K ULTRA HD • 30 FPS • IR ILLUMINATOR ACTIVE",
    ppe_helmet: "Hard Hat Detected (Safety Compliant)",
    ppe_vest: "High-Vis Reflective Vest Verified",
    ppe_hazchem: "HAZCHEM Class 3: Flammable Liquid",
    cab_feed_badge: "CABIN INSPECTION • DRIVER PPE VERIFIED",
    chassis_status: "Chassis Integrity: OEM Standard • Zero Fluid Leakage",
    chassis_feed_badge: "THERMAL & OPTICAL LINE-SCAN • GROUND BAY 01",
    target_guide: "ALIGN VEHICLE NUMBER PLATE HERE",
    btn_capture: "Capture Frame & Recognize Plate",
    btn_cancel_cam: "Cancel & Return to Live Stream",
    preset_label: "Test Vehicle Scenarios:",
    btn_inspect: "Inspect",
    drawer_header: "Captured Plate Region:",
    btn_inspect_plate: "Inspect This Plate",
    dest_kicker: "ASSIGNED DISPATCH BAY",
    meta_trip: "Fretron Trip ID:",
    meta_transporter: "Transporter:",
    meta_driver: "Driver Name:",
    meta_mobile: "Driver Mobile:",
    meta_dl: "Driving License:",
    btn_next_vehicle: "Next Vehicle in Lane",
    btn_new_visit: "Next Vehicle in Lane",
    btn_chk_new_visit: "Next Vehicle in Lane",
    btn_auth_title: "AUTHORIZE ENTRY & RAISE BARRIER",
    btn_auth_sub: "Physical frisking completed & verified",
    btn_emergency: "[SIMULATED] Emergency Gate Lockdown",
    chk_title: "Vehicle Entry Safety Inspection (39-Point Checklist)",
    chk_sub: "Gate #01 Statutory & HSE Compliance Checklist (वाहन प्रवेश सुरक्षा जाँच सूची)",
    th_item: "Item",
    th_desc: "Checklist Inspection Item",
    th_engine: "Verified By",
    th_status: "Status",
    th_evidence: "Remarks & Verification Details",
    kiosk_title: "Driver Gate Terminal & Safety Check-In",
    kiosk_sub: "Driver completes statutory breathalyzer test and mobile locker check before entering chemical plant.",
    kiosk_m1_title: "1. Alcohol Breathalyzer Sensor",
    kiosk_m1_sub: "Driver blows into sensor with face recognized by overhead camera.",
    btn_clean_blow: "Simulate Clean Test (0.00% BAC)",
    btn_alc_blow: "Simulate Alcohol Detected (>0.05% BAC)",
    kiosk_m2_title: "2. Secure Mobile Phone Locker",
    kiosk_m2_sub: "Non-explosion-proof electronics must be locked at security gate.",
    btn_phone_dep: "Simulate Phone Deposited",
    btn_phone_miss: "Simulate Phone Missing Deposit",
    kiosk_m3_title: "3. Mandatory Plant Safety Briefing (Audio-Visual in Hindi)",
    brf_p1_k: "Speed Limit:",
    brf_p1_v: "Maximum 15 km/h strictly enforced by radar.",
    brf_p2_k: "Zero Smoking:",
    brf_p2_v: "Matchboxes, stoves, and lighters prohibited.",
    brf_p3_k: "Safety Gear:",
    brf_p3_v: "Helmet, safety shoes, and vest mandatory.",
    brf_ack: "Driver acknowledged audio-visual safety briefing on kiosk touchscreen.",
    audit_title: "Plant Safety & Gate Audit Ledger",
    audit_sub: "Every gate transaction is signed using SHA-256 HMAC chained to previous block (Zero Tampering).",
    btn_verify_ledger: "Verify Ledger Cryptographic Chain",
    btn_toggle_ppe: "Flag Driver Missing Helmet / Vest",
    btn_reject_title: "REJECT VEHICLE / FLAG VIOLATION",
    btn_reject_sub: "Report safety violation or failed frisking",
    flt_all: "All Items (39)",
    flt_pending: "Pending Guard Checks",
    flt_fail: "Violations",
    flt_pass: "Compliant",
    rej_modal_title: "Flag Safety Violation & Lock Barrier",
    rej_modal_sub: "Select reason for safety rejection. This immediately prevents boom barrier from opening and creates an HSE audit record.",
    opt_ppe_title: "Driver / Cleaner Missing Safety Helmet or Vest",
    opt_ppe_sub: "Checklist Row 6.24 • Mandatory Plant PPE Violation",
    opt_frisk_title: "Flammable Contraband Found (Matches / Lighter / Bidi)",
    opt_frisk_sub: "Checklist Row 4 • Physical Frisking Failed",
    opt_alc_title: "Driver Under Influence of Alcohol / Breathalyzer Positive",
    opt_alc_sub: "Checklist Row 2 • Zero Tolerance Intoxication",
    opt_veh_title: "Physical Tanker Defect (Missing Spark Arrestor / Seal / Leak)",
    opt_veh_sub: "Checklist Section 6 • Tanker Safety Non-Compliance",
    btn_cancel_rej: "Cancel (Return to Gate)",
    login_sub: "Gate Security Logistics Terminal • Gate #01 (Gajraula)",
    login_heading: "Security Operator Authentication",
    login_desc: "Enter on-duty security guard credentials to unlock gate terminal.",
    lbl_badge: "Guard Name / Badge ID:",
    lbl_pin: "4-Digit Security PIN:",
    lbl_shift: "Duty Shift:",
    btn_login_submit: "Unlock Terminal & Start Shift"
  },
  hi: {
    plant_caption: "भरतियाग्राम, गजरौला संयंत्र • गेट नं. 01 लॉजिस्टिक्स टर्मिनल",
    system_status: "HSE स्मार्ट गेट सिस्टम ऑनलाइन",
    tab_gate: "गेट क्लीयरेंस एवं कैमरा दृश्य",
    tab_checklist: "सुरक्षा जाँच सूची (39 बिंदु)",
    tab_kiosk: "चालक सुरक्षा कियोस्क",
    tab_audit: "संयंत्र सुरक्षा ऑडिट बही-खाता",
    stage_kicker: "ऑटोमैटिक नंबर प्लेट पहचान (ANPR)",
    stage_title: "प्राथमिक गेट वीडियो फीड",
    lens_front: "सामने का ANPR (लेन 1)",
    lens_cab: "चालक केबिन एवं सुरक्षा उपकरण (PPE)",
    lens_chassis: "निचला चेसिस UVSS स्कैनर",
    lens_webcam: "लाइव कैमरा / मोबाइल",
    anpr_conf: "ANPR नंबर प्लेट पहचानी गई",
    front_feed_badge: "4K अल्ट्रा एचडी • 30 एफपीएस • इन्फ्रारेड एक्टिव",
    ppe_helmet: "हेलमेट मौजूद (सुरक्षा मानकों के अनुरूप)",
    ppe_vest: "हाई-विज़ सुरक्षा जैकेट सत्यापित",
    ppe_hazchem: "खतरनाक रसायन क्लास 3: ज्वलनशील तरल",
    cab_feed_badge: "केबिन सुरक्षा जाँच • चालक PPE सत्यापित",
    chassis_status: "चेसिस स्थिति: मानक ओईएम • कोई रिसाव नहीं",
    chassis_feed_badge: "थर्मल एवं ऑप्टिकल लाइन-स्कैन • ग्राउंड बे 01",
    target_guide: "वाहन नंबर प्लेट यहाँ संरेखित करें",
    btn_capture: "फोटो खींचें एवं नंबर प्लेट पहचानें",
    btn_cancel_cam: "रद्द करें एवं लाइव स्ट्रीम पर लौटें",
    preset_label: "परीक्षण वाहन परिदृश्य:",
    btn_inspect: "जाँच करें",
    drawer_header: "कैप्चर किया गया प्लेट क्षेत्र:",
    btn_inspect_plate: "इस प्लेट की जाँच करें",
    dest_kicker: "आवंटित डिस्पैच बे",
    meta_trip: "फ्रेट्रॉन ट्रिप संख्या:",
    meta_transporter: "ट्रांसपोर्टर:",
    meta_driver: "चालक का नाम:",
    meta_mobile: "चालक का मोबाइल:",
    meta_dl: "ड्राइविंग लाइसेंस:",
    btn_next_vehicle: "लेन में अगला वाहन",
    btn_new_visit: "लेन में अगला वाहन",
    btn_chk_new_visit: "लेन में अगला वाहन",
    btn_auth_title: "प्रवेश अधिकृत करें एवं बैरियर उठाएं",
    btn_auth_sub: "शारीरिक तलाशी पूर्ण एवं सत्यापित",
    btn_emergency: "[सिम्युलेटेड] आपातकालीन गेट लॉकडाउन",
    chk_title: "वाहन प्रवेश सुरक्षा जाँच सूची (39 बिंदु)",
    chk_sub: "गेट नं. 01 वैधानिक एवं HSE सुरक्षा जाँच सूची (वाहन प्रवेश सुरक्षा जाँच सूची)",
    th_item: "क्र.सं.",
    th_desc: "जाँच विवरण (Checklist Inspection Item)",
    th_engine: "सत्यापन स्रोत (Verified By)",
    th_status: "स्थिति",
    th_evidence: "विवरण एवं टिप्पणी (Remarks)",
    kiosk_title: "चालक गेट टर्मिनल एवं सुरक्षा चेक-इन",
    kiosk_sub: "रासायनिक संयंत्र में प्रवेश से पहले चालक ब्रेथलाइजर परीक्षण और मोबाइल लॉकर जमा पूर्ण करता है।",
    kiosk_m1_title: "1. अल्कोहल ब्रेथलाइजर सेंसर",
    kiosk_m1_sub: "चालक चेहरे की पहचान के साथ सेंसर में फूंक मारता है।",
    btn_clean_blow: "सामान्य परीक्षण (0.00% BAC)",
    btn_alc_blow: "शराब का पता चला (>0.05% BAC)",
    kiosk_m2_title: "2. सुरक्षित मोबाइल फोन लॉकर",
    kiosk_m2_sub: "गेट पर गैर-विस्फोट रोधी इलेक्ट्रॉनिक्स जमा करना अनिवार्य है।",
    btn_phone_dep: "फोन जमा किया गया",
    btn_phone_miss: "फोन जमा नहीं किया गया",
    kiosk_m3_title: "3. अनिवार्य संयंत्र सुरक्षा ब्रीफिंग (ऑडियो-विजुअल हिन्दी में)",
    brf_p1_k: "गति सीमा:",
    brf_p1_v: "रडार द्वारा अधिकतम 15 किमी/घंटा का कड़ा पालन।",
    brf_p2_k: "धूम्रपान निषेध:",
    brf_p2_v: "माचिस, स्टोव एवं लाइटर ले जाना प्रतिबंधित है।",
    brf_p3_k: "सुरक्षा गियर:",
    brf_p3_v: "हेलमेट, सुरक्षा जूते एवं जैकेट अनिवार्य हैं।",
    brf_ack: "चालक ने कियोस्क टचस्क्रीन पर सुरक्षा ब्रीफिंग स्वीकार की।",
    audit_title: "संयंत्र सुरक्षा एवं गेट ऑडिट बही-खाता",
    audit_sub: "प्रत्येक गेट लेनदेन को SHA-256 HMAC द्वारा ब्लॉकचेन की तरह हस्ताक्षरित किया जाता है।",
    btn_verify_ledger: "ऑडिट बही-खाते की सत्यता जाँचें",
    btn_toggle_ppe: "हेलमेट / जैकेट अनुपस्थित दर्ज करें",
    btn_reject_title: "वाहन प्रवेश अस्वीकृत / उल्लंघन दर्ज करें",
    btn_reject_sub: "सुरक्षा उल्लंघन या तलाशी विफलता दर्ज करें",
    flt_all: "सभी बिंदु (39)",
    flt_pending: "गार्ड जाँच लंबित",
    flt_fail: "उल्लंघन (फेल)",
    flt_pass: "उत्तीर्ण (पास)",
    rej_modal_title: "सुरक्षा उल्लंघन दर्ज करें एवं बैरियर लॉक करें",
    rej_modal_sub: "अस्वीकृति का कारण चुनें। यह तुरंत बूम बैरियर को उठने से रोक देगा और ऑडिट में दर्ज होगा।",
    opt_ppe_title: "चालक / सहायक ने हेलमेट या सुरक्षा जैकेट नहीं पहनी है",
    opt_ppe_sub: "जाँच सूची क्रम 6.24 • अनिवार्य संयंत्र PPE उल्लंघन",
    opt_frisk_title: "तलाशी में प्रतिबंधित वस्तुएं मिलीं (माचिस / लाइटर / बीड़ी)",
    opt_frisk_sub: "जाँच सूची क्रम 4 • शारीरिक तलाशी में विफलता",
    opt_alc_title: "चालक शराब या नशे के प्रभाव में पाया गया",
    opt_alc_sub: "जाँच सूची क्रम 2 • नशा पूर्णतः वर्जित",
    opt_veh_title: "टैंकर में भौतिक खराबी (स्पार्क अरेस्टर / सील / रिसाव)",
    opt_veh_sub: "जाँच सूची अनुभाग 6 • टैंकर सुरक्षा विफलता",
    btn_cancel_rej: "रद्द करें (गेट पर लौटें)",
    login_sub: "गेट सुरक्षा लॉजिस्टिक्स टर्मिनल • गेट नं. 01 (गजरौला)",
    login_heading: "सुरक्षा कर्मी प्रमाणीकरण",
    login_desc: "गेट टर्मिनल खोलने के लिए ऑन-ड्यूटी सुरक्षा गार्ड विवरण दर्ज करें।",
    lbl_badge: "गार्ड का नाम / बैज संख्या:",
    lbl_pin: "4-अंकों का सुरक्षा पिन:",
    lbl_shift: "ड्यूटी शिफ्ट:",
    btn_login_submit: "टर्मिनल अनलॉक करें एवं ड्यूटी शुरू करें"
  }
};

/**
 * Set Active Language (en or hi)
 */
function setLanguage(lang) {
  state.currentLanguage = lang;
  try {
    localStorage.setItem('jubilant_lang', lang);
  } catch (e) {}
  
  // Update buttons
  document.getElementById('btnLangEn').classList.toggle('active', lang === 'en');
  document.getElementById('btnLangHi').classList.toggle('active', lang === 'hi');

  const dict = I18N[lang] || I18N.en;

  // Translate all tagged UI elements
  Object.keys(dict).forEach(key => {
    const el = document.getElementById(`i18n_${key}`);
    if (el) {
      el.textContent = dict[key];
    }
  });

  // Update Search input placeholder dynamically
  const plateInput = document.getElementById('manualPlateInput');
  if (plateInput) {
    plateInput.placeholder = (lang === 'hi')
      ? 'गाड़ी नं. या Trip ID (उदा. GJ16AV7807 / 000092731)...'
      : 'Plate No. or Trip ID (e.g. GJ16AV7807 / 000092731)...';
  }

  // Re-render checklist with appropriate language emphasis
  if (state.activeInspection) {
    renderInspectionUI(state.activeInspection);
  }
}

/**
 * Open & Close Guard Shift Modal
 */
function openGuardModal() {
  const token = localStorage.getItem('jubilant_auth_token') || sessionStorage.getItem('jubilant_auth_token');
  if (!token) {
    checkGuardSession();
    return;
  }
  const modal = document.getElementById('guardShiftModal');
  document.getElementById('inputGuardName').value = state.currentGuard.name;
  document.getElementById('inputGuardBadge').value = state.currentGuard.badge;
  document.getElementById('selectGuardShift').value = state.currentGuard.shift;
  modal.style.display = 'flex';
}

function guardLogout() {
  localStorage.removeItem('jubilant_auth_token');
  sessionStorage.removeItem('jubilant_auth_token');
  localStorage.removeItem('jubilant_guard_logged_in');
  sessionStorage.removeItem('jubilant_guard_logged_in');
  closeGuardModal();
  checkGuardSession();
}

function closeGuardModal() {
  document.getElementById('guardShiftModal').style.display = 'none';
}

function applyGuardPreset(name, badge, shift) {
  document.getElementById('inputGuardName').value = name;
  document.getElementById('inputGuardBadge').value = badge;
  document.getElementById('selectGuardShift').value = shift;
}

function saveGuardProfile() {
  const name = document.getElementById('inputGuardName').value.trim() || 'Ramesh Gangwar';
  const badge = document.getElementById('inputGuardBadge').value.trim() || 'G-104';
  const shift = document.getElementById('selectGuardShift').value;

  updateGuardProfile(name, badge, shift);
  localStorage.setItem('jubilant_guard_name', name);
  localStorage.setItem('jubilant_guard_badge', badge);
  localStorage.setItem('jubilant_guard_shift', shift);

  closeGuardModal();
}

function updateGuardProfile(name, badge, shift) {
  state.currentGuard = { name, badge, shift };
  const parts = name.split(' ');
  const initials = parts.length > 1 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.slice(0, 2).toUpperCase();

  document.getElementById('dispGuardName').textContent = name;
  document.getElementById('dispGuardRole').textContent = `Gate Security • ${shift.split(' ')[0]} ${shift.split(' ')[1]}`;
  document.getElementById('dispGuardInitials').textContent = initials;
}

/**
 * Startup Authentication & Session Check (Persisted in localStorage for clean refresh resilience)
 */
function checkGuardSession() {
  const token = localStorage.getItem('jubilant_auth_token') || sessionStorage.getItem('jubilant_auth_token');
  const isLoggedIn = (localStorage.getItem('jubilant_guard_logged_in') === 'true') || (sessionStorage.getItem('jubilant_guard_logged_in') === 'true');
  const loginModal = document.getElementById('loginScreenModal');

  if ((!isLoggedIn || !token) && loginModal) {
    loginModal.style.display = 'flex';
    const dispName = document.getElementById('dispGuardName');
    const dispRole = document.getElementById('dispGuardRole');
    const dispInitials = document.getElementById('dispGuardInitials');
    if (dispName) dispName.textContent = 'Sign-In Required';
    if (dispRole) dispRole.textContent = 'Gate Security • Operator Locked';
    if (dispInitials) dispInitials.textContent = '--';
    return false;
  } else {
    if (token) {
      localStorage.setItem('jubilant_auth_token', token);
      sessionStorage.setItem('jubilant_auth_token', token);
      localStorage.setItem('jubilant_guard_logged_in', 'true');
      sessionStorage.setItem('jubilant_guard_logged_in', 'true');
    }
    const savedName = localStorage.getItem('jubilant_guard_name');
    const savedBadge = localStorage.getItem('jubilant_guard_badge');
    const savedShift = localStorage.getItem('jubilant_guard_shift');
    if (savedName) {
      updateGuardProfile(savedName, savedBadge || 'G-104', savedShift || 'Shift A (06:00 - 14:00)');
    }
    if (loginModal) {
      loginModal.style.display = 'none';
    }
    return true;
  }
}

async function performGuardLogin() {
  const pin = document.getElementById('loginGuardPin').value.trim();
  const shift = document.getElementById('loginGuardShift').value;

  if (pin.length < 4) {
    showToast('Please enter your 4-digit Security PIN (e.g. 1234)', 'warning');
    return;
  }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin, shift })
    });
    const data = await res.json();

    if (data.success && data.token && data.user) {
      localStorage.setItem('jubilant_guard_logged_in', 'true');
      localStorage.setItem('jubilant_auth_token', data.token);
      sessionStorage.setItem('jubilant_guard_logged_in', 'true');
      sessionStorage.setItem('jubilant_auth_token', data.token);
      localStorage.setItem('jubilant_guard_name', data.user.name);
      localStorage.setItem('jubilant_guard_badge', data.user.badge || 'G-101');
      localStorage.setItem('jubilant_guard_shift', data.user.shift || shift);

      updateGuardProfile(data.user.name, data.user.badge || 'G-101', data.user.shift || shift);
      document.getElementById('loginScreenModal').style.display = 'none';

      showToast(`Terminal Unlocked: Welcome ${data.user.name} (${data.user.badge || 'G-101'})`, 'success');

      // Immediately evaluate and display vehicle details upon unlocking terminal
      evaluateCurrentVehicle();
    } else {
      showToast(`Login Failed: ${data.error || 'Invalid Security PIN'}`, 'error');
    }
  } catch (err) {
    console.error('Authentication Error:', err);
    showToast('Server connection error during guard login.', 'error');
  }
}

// -------------------------------------------------------------
// Supervisor Administration & Guard Roster Controls
// -------------------------------------------------------------
let cachedSupervisorPin = '';

function openSupervisorModal() {
  document.getElementById('supervisorAdminModal').style.display = 'flex';
  document.getElementById('supPinGate').style.display = 'block';
  document.getElementById('supRosterPanel').style.display = 'none';
  document.getElementById('supPinError').style.display = 'none';
  const pinInput = document.getElementById('supervisorPinInput');
  if (pinInput) {
    pinInput.value = '';
    pinInput.focus();
  }
}

function closeSupervisorModal() {
  document.getElementById('supervisorAdminModal').style.display = 'none';
  cachedSupervisorPin = '';
}

async function verifySupervisorPin() {
  const pin = document.getElementById('supervisorPinInput').value.trim();
  const errEl = document.getElementById('supPinError');
  errEl.style.display = 'none';

  if (!pin || pin.length < 4) {
    errEl.textContent = 'Please enter 4-digit Master Supervisor PIN (9999)';
    errEl.style.display = 'block';
    return;
  }

  try {
    const res = await fetch('/api/supervisor/guards', {
      headers: { 'x-supervisor-pin': pin }
    });
    const data = await res.json();
    if (data.success) {
      cachedSupervisorPin = pin;
      document.getElementById('supPinGate').style.display = 'none';
      document.getElementById('supRosterPanel').style.display = 'block';
      renderGuardsTable(data.guards);
    } else {
      errEl.textContent = data.error || 'Invalid Master Supervisor PIN';
      errEl.style.display = 'block';
    }
  } catch (err) {
    errEl.textContent = 'Connection error to supervisor service';
    errEl.style.display = 'block';
  }
}

function renderGuardsTable(guards) {
  const tbody = document.getElementById('supGuardsListBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  guards.forEach(g => {
    const tr = document.createElement('tr');
    const isProtected = g.role === 'PLANT_ADMIN';
    tr.innerHTML = `
      <td><strong>${escapeHtml(g.name)}</strong></td>
      <td><span class="badge-pill">${escapeHtml(g.badge || 'G-101')}</span></td>
      <td><code class="pin-code">${escapeHtml(g.pin || '••••')}</code></td>
      <td><span class="role-tag">${escapeHtml(g.role)}</span></td>
      <td>
        ${isProtected 
          ? '<span class="text-muted">Master Admin</span>' 
          : `<button class="btn-delete-guard" onclick="deleteGuard('${g.id}')">Deactivate</button>`}
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag));
}

async function submitNewGuard() {
  const name = document.getElementById('newGuardName').value.trim();
  const badge = document.getElementById('newGuardBadge').value.trim();
  const pin = document.getElementById('newGuardPin').value.trim();
  const shift = document.getElementById('newGuardShift').value;
  const msgEl = document.getElementById('supRegisterMsg');

  msgEl.style.display = 'none';

  if (!name || name.length < 2) {
    msgEl.textContent = 'Please enter guard full name.';
    msgEl.className = 'sup-status-msg error';
    msgEl.style.display = 'block';
    return;
  }
  if (!badge) {
    msgEl.textContent = 'Please enter badge ID (e.g. G-105).';
    msgEl.className = 'sup-status-msg error';
    msgEl.style.display = 'block';
    return;
  }
  const cleanPin = String(pin || '').trim();
  if (!/^\d{4}$/.test(cleanPin)) {
    msgEl.textContent = 'Security PIN must be exactly 4 digits.';
    msgEl.className = 'sup-status-msg error';
    msgEl.style.display = 'block';
    return;
  }

  try {
    const res = await fetch('/api/supervisor/guards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        supervisorPin: cachedSupervisorPin,
        name,
        badge,
        pin: cleanPin,
        shift
      })
    });
    const data = await res.json();
    if (data.success) {
      msgEl.textContent = `✓ Guard ${name} (${badge}) registered with PIN ${cleanPin}!`;
      msgEl.className = 'sup-status-msg success';
      msgEl.style.display = 'block';

      // Clear inputs
      document.getElementById('newGuardName').value = '';
      document.getElementById('newGuardBadge').value = '';
      document.getElementById('newGuardPin').value = '';

      // Refresh list
      const listRes = await fetch('/api/supervisor/guards', {
        headers: { 'x-supervisor-pin': cachedSupervisorPin }
      });
      const listData = await listRes.json();
      if (listData.success) {
        renderGuardsTable(listData.guards);
      }
    } else {
      msgEl.textContent = data.error || 'Failed to register guard';
      msgEl.className = 'sup-status-msg error';
      msgEl.style.display = 'block';
    }
  } catch (err) {
    msgEl.textContent = 'Server connection error';
    msgEl.className = 'sup-status-msg error';
    msgEl.style.display = 'block';
  }
}

async function deleteGuard(id) {
  if (!confirm('Are you sure you want to deactivate this guard from Gate #01?')) return;
  try {
    const res = await fetch('/api/supervisor/guards/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ supervisorPin: cachedSupervisorPin, id })
    });
    const data = await res.json();
    if (data.success) {
      const listRes = await fetch('/api/supervisor/guards', {
        headers: { 'x-supervisor-pin': cachedSupervisorPin }
      });
      const listData = await listRes.json();
      if (listData.success) {
        renderGuardsTable(listData.guards);
      }
    } else {
      showToast(data.error || 'Failed to deactivate guard', 'error');
    }
  } catch (err) {
    showToast('Server connection error', 'error');
  }
}

// Reusable Tesseract Worker Instance
let ocrWorkerInstance = null;
let isWorkerInitializing = false;

async function getInitializedOcrWorker() {
  if (ocrWorkerInstance) return ocrWorkerInstance;
  if (isWorkerInitializing) {
    while (isWorkerInitializing) {
      await new Promise(r => setTimeout(r, 100));
    }
    return ocrWorkerInstance;
  }

  isWorkerInitializing = true;
  try {
    if (window.Tesseract) {
      const worker = await Tesseract.createWorker('eng');
      await worker.setParameters({
        tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
        tessedit_pageseg_mode: '7' // Single text line
      });
      ocrWorkerInstance = worker;
    }
  } catch (e) {
    console.error('Could not initialize Tesseract worker:', e);
  } finally {
    isWorkerInitializing = false;
  }
  return ocrWorkerInstance;
}

// Initialize on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  const savedLang = localStorage.getItem('jubilant_lang') || 'en';
  setLanguage(savedLang);
  const isAuthenticated = checkGuardSession();
  setupTabs();
  startClock();
  setupEventListeners();
  if (isAuthenticated) {
    evaluateCurrentVehicle();
  }
});

/**
 * Tab Navigation Setup
 */
function setupTabs() {
  const pills = document.querySelectorAll('.nav-pill');
  const panels = document.querySelectorAll('.view-panel');

  pills.forEach(pill => {
    pill.addEventListener('click', () => {
      pills.forEach(p => p.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));

      pill.classList.add('active');
      const targetId = pill.getAttribute('data-tab');
      const targetPanel = document.getElementById(targetId);
      if (targetPanel) {
        targetPanel.classList.add('active');
      }
    });
  });
}

/**
 * Live Digital Clock
 */
function startClock() {
  const clockEl = document.getElementById('liveClock');
  const update = () => {
    const now = new Date();
    clockEl.textContent = now.toLocaleTimeString('en-IN', { hour12: false });
  };
  update();
  setInterval(update, 1000);
}

/**
 * Setup Event Listeners
 */
function setupEventListeners() {
  const triggerSearch = () => {
    const input = document.getElementById('manualPlateInput').value.trim();
    if (input) {
      loadVehiclePreset(input);
    }
  };

  document.getElementById('btnScanPlate').addEventListener('click', triggerSearch);
  document.getElementById('manualPlateInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      triggerSearch();
    }
  });

  document.getElementById('btnGuardApprove').onclick = handleGuardApproval;
  document.getElementById('btnLockGate').addEventListener('click', handleEmergencyLock);

  // Electron Desktop Kiosk Supervisor PIN listener
  if (window.desktopAPI && window.desktopAPI.onRequestSupervisorPin) {
    window.desktopAPI.onRequestSupervisorPin(() => {
      const pin = prompt('SECURITY AUTHENTICATION REQUIRED:\n\nEnter 4-digit Supervisor PIN to toggle Kiosk Mode:');
      if (pin) {
        window.desktopAPI.toggleKiosk(pin).then(res => {
          if (!res.success) {
            showToast(res.error || 'Access Denied: Incorrect Supervisor PIN', 'error');
          }
        });
      }
    });
  }
}

/**
 * Switch Camera Lens on the Primary Viewport
 */
function switchCameraLens(lens = 'front') {
  state.activeLens = 'front';
  const sceneFront = document.getElementById('sceneFront');
  if (sceneFront) sceneFront.style.display = 'flex';
}

/**
 * Start Live Webcam / USB Camera
 */
async function startWebcam() {
  const video = document.getElementById('webcamElement');
  const statusMsg = document.getElementById('ocrStatusMsg');

  try {
    statusMsg.textContent = 'Requesting camera access...';
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'environment',
        width: { ideal: 1280 },
        height: { ideal: 720 }
      }
    });

    state.mediaStream = stream;
    video.srcObject = stream;
    statusMsg.textContent = 'Camera active. Point at vehicle plate and click "Capture Frame & Recognize Plate"';
  } catch (err) {
    console.error('Webcam error:', err);
    statusMsg.innerHTML = '<span style="color: #f43f5e;">Camera permission denied or not available.</span>';
  }
}

/**
 * Stop Webcam
 */
function stopWebcam() {
  if (state.mediaStream) {
    state.mediaStream.getTracks().forEach(track => track.stop());
    state.mediaStream = null;
  }
  const video = document.getElementById('webcamElement');
  if (video) video.srcObject = null;
}

/**
 * Capture Frame from Webcam & Run Intelligent Dual-Polarity OCR
 */
async function captureAndScanWebcam() {
  const video = document.getElementById('webcamElement');
  const statusMsg = document.getElementById('ocrStatusMsg');
  const resultBox = document.getElementById('ocrResultBox');
  const cropCanvas = document.getElementById('cropPreviewCanvas');
  const editInput = document.getElementById('detectedPlateEdit');

  if (!video || !video.videoWidth) {
    statusMsg.textContent = 'Camera feed not ready yet. Please ensure camera is allowed.';
    return;
  }

  statusMsg.innerHTML = '<span style="color: #facc15;">&#9203; Running Industrial Plate Localization & Neural OCR...</span>';

  // Calculate Crop Coordinates (Tighter height 18% to cut out radiator grille above/below)
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  
  const cropW = Math.round(vw * 0.55);
  const cropH = Math.round(vh * 0.18);
  const cropX = Math.round((vw - cropW) / 2);
  const cropY = Math.round((vh - cropH) / 2);

  cropCanvas.width = cropW;
  cropCanvas.height = cropH;
  const ctx = cropCanvas.getContext('2d');
  ctx.drawImage(video, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

  // Pre-processing: Detect plate polarity (Standard vs Inverted/Red)
  const imgData = ctx.getImageData(0, 0, cropW, cropH);
  const d = imgData.data;

  let totalR = 0, totalG = 0, totalB = 0;
  for (let i = 0; i < d.length; i += 4) {
    totalR += d[i];
    totalG += d[i + 1];
    totalB += d[i + 2];
  }
  const pixelCount = cropW * cropH;
  const avgR = totalR / pixelCount;
  const avgG = totalG / pixelCount;
  const avgB = totalB / pixelCount;
  const avgLum = 0.299 * avgR + 0.587 * avgG + 0.114 * avgB;

  const isRedPlate = (avgR > 100 && avgR > (avgG * 1.5) && avgR > (avgB * 1.5));
  const isInverted = isRedPlate || (avgLum < 110);

  for (let i = 0; i < d.length; i += 4) {
    const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    let val;
    if (isInverted) {
      val = gray > (avgLum + 20) ? 0 : 255;
    } else {
      val = gray < (avgLum - 15) ? 0 : 255;
    }
    d[i] = val;
    d[i + 1] = val;
    d[i + 2] = val;
  }
  ctx.putImageData(imgData, 0, 0);

  resultBox.style.display = 'block';

  try {
    let rawText = '';
    const worker = await getInitializedOcrWorker();
    
    if (worker) {
      const res = await worker.recognize(cropCanvas);
      rawText = res.data.text || '';
    } else if (window.Tesseract) {
      const res = await Tesseract.recognize(cropCanvas, 'eng');
      rawText = res.data.text || '';
    }

    const cleanChars = rawText.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const detectedPlate = extractIndianPlateRegex(cleanChars) || cleanChars;

    if (detectedPlate && detectedPlate.length >= 4) {
      editInput.value = detectedPlate;
      statusMsg.innerHTML = `<span style="color: #34d399;">&#10004; Detected: <strong>${detectedPlate}</strong>. Click "Inspect This Plate" to proceed.</span>`;
      
      if (detectedPlate.length >= 8) {
        loadVehiclePreset(detectedPlate);
      }
    } else {
      editInput.value = cleanChars || '';
      statusMsg.innerHTML = `<span style="color: #facc15;">&#9888; Text recognized: "${cleanChars || 'None'}". Please verify or adjust vehicle number:</span>`;
    }
  } catch (err) {
    console.error('OCR Processing Error:', err);
    editInput.value = '';
    statusMsg.innerHTML = '<span style="color: #f43f5e;">&#9888; Scan completed. Enter or confirm plate number below:</span>';
  }
}

/**
 * Confirm Detected or Edited Plate
 */
function confirmDetectedPlate() {
  const plate = document.getElementById('detectedPlateEdit').value.trim();
  if (plate) {
    loadVehiclePreset(plate);
    const statusMsg = document.getElementById('ocrStatusMsg');
    statusMsg.innerHTML = `<span style="color: #34d399;">&#10004; Loaded Vehicle <strong>${plate}</strong> into Jubilant Gate Inspection!</span>`;
  }
}

/**
 * Regex helper & Syntactic Auto-Corrector for Indian Plates
 */
function extractIndianPlateRegex(raw) {
  if (!raw) return null;
  let cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length < 8) return null;

  const chars = cleaned.split('');
  // 1. First 2 characters: State Code (Must be Letters)
  if (chars[0] === '0') chars[0] = 'O';
  if (chars[0] === '1') chars[0] = 'I';
  if (chars[1] === '0') chars[1] = 'O';
  if (chars[1] === '1') chars[1] = 'I';

  // 2. Positions 2 & 3: RTO Code (Must be Digits)
  if (chars[2] === 'O' || chars[2] === 'D' || chars[2] === 'Q') chars[2] = '0';
  if (chars[2] === 'I' || chars[2] === 'L') chars[2] = '1';
  if (chars[2] === 'Z') chars[2] = '2';
  if (chars[2] === 'S') chars[2] = '5';
  if (chars[2] === 'B') chars[2] = '8';

  if (chars[3] === 'O' || chars[3] === 'D' || chars[3] === 'Q') chars[3] = '0';
  if (chars[3] === 'I' || chars[3] === 'L') chars[3] = '1';
  if (chars[3] === 'Z') chars[3] = '2';
  if (chars[3] === 'S') chars[3] = '5';
  if (chars[3] === 'B') chars[3] = '8';

  // 3. Last 4 characters: Vehicle Sequence (Must be Digits)
  for (let i = chars.length - 4; i < chars.length; i++) {
    if (chars[i] === 'O' || chars[i] === 'D' || chars[i] === 'Q') chars[i] = '0';
    if (chars[i] === 'I' || chars[i] === 'L') chars[i] = '1';
    if (chars[i] === 'Z') chars[i] = '2';
    if (chars[i] === 'S') chars[i] = '5';
    if (chars[i] === 'B') chars[i] = '8';
  }

  const repaired = chars.join('');
  const match = repaired.match(/([A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4})/);
  return match ? match[0] : null;
}

/**
 * Render Placeholder / Failed Lookup UI (Disables Approval & Prevents Stale State)
 */
function renderLoadingOrFailedState(plateNo, errorMessage = null) {
  const isHi = (state.currentLanguage === 'hi');

  const dispVehicleNo = document.getElementById('dispVehicleNo');
  if (dispVehicleNo) dispVehicleNo.textContent = plateNo || '---';

  const dispFretronNo = document.getElementById('dispFretronNo');
  if (dispFretronNo) dispFretronNo.textContent = errorMessage ? 'N/A' : (isHi ? 'लोड हो रहा है...' : 'Loading...');

  const dispTransporter = document.getElementById('dispTransporter');
  if (dispTransporter) dispTransporter.textContent = errorMessage ? 'N/A' : '---';

  const dispMaterial = document.getElementById('dispMaterial');
  if (dispMaterial) dispMaterial.textContent = errorMessage ? 'N/A' : '---';

  const dispGantry = document.getElementById('dispGantry');
  if (dispGantry) dispGantry.textContent = errorMessage ? 'N/A' : '---';

  const dispDriver = document.getElementById('dispDriver');
  if (dispDriver) dispDriver.textContent = errorMessage ? 'N/A' : '---';

  const dispDriverMobile = document.getElementById('dispDriverMobile');
  if (dispDriverMobile) dispDriverMobile.textContent = errorMessage ? 'N/A' : '---';

  const dispLicense = document.getElementById('dispLicense');
  if (dispLicense) dispLicense.textContent = errorMessage ? 'N/A' : '---';

  const banner = document.getElementById('barrierInterlockBanner');
  const icon = document.getElementById('barrierStatusIcon');
  const heading = document.getElementById('barrierStateText');
  const reason = document.getElementById('barrierReasonText');

  if (banner && icon && heading && reason) {
    banner.className = 'barrier-interlock-banner';
    if (errorMessage) {
      banner.classList.add('critical');
      icon.innerHTML = '&#9888;';
      heading.textContent = isHi ? 'वाहन खोज विफल • अनुमोदन अक्षम' : 'VEHICLE LOOKUP FAILED • APPROVAL DISABLED';
      reason.textContent = errorMessage;
    } else {
      banner.classList.add('locked');
      icon.innerHTML = '&#8987;';
      heading.textContent = isHi ? 'डेटा प्राप्त किया जा रहा है...' : 'FETCHING VEHICLE DATA...';
      reason.textContent = isHi ? `वाहन ${plateNo} के लिए VAHAN और TMS डेटा लोड हो रहा है...` : `Fetching VAHAN & TMS compliance data for ${plateNo}...`;
    }
  }

  const badge = document.getElementById('complianceScoreBadge');
  if (badge) {
    badge.textContent = errorMessage ? 'Compliance: N/A' : 'Compliance: ...';
  }

  const tbody = document.getElementById('checklistTableBody');
  if (tbody) {
    if (errorMessage) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; padding: 32px; color: #fb7185; font-weight: 600;">
        &#9888; ${isHi ? 'वाहन का विवरण लोड नहीं हो सका: ' : 'Vehicle inspection lookup failed: '} ${errorMessage}
      </td></tr>`;
    } else {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; padding: 32px; color: #94a3b8; font-weight: 500;">
        ${isHi ? 'कृपया प्रतीक्षा करें, जाँच सूची लोड हो रही है...' : 'Please wait, loading vehicle safety checklist...'}
      </td></tr>`;
    }
  }

  // Strictly Disable Guard Approval Button (Codex Safety Lock)
  const btnApprove = document.getElementById('btnGuardApprove');
  if (btnApprove) {
    btnApprove.disabled = true;
    btnApprove.style.opacity = '0.45';
    btnApprove.style.cursor = 'not-allowed';
    btnApprove.title = errorMessage ? 'Approval disabled: Vehicle lookup failed' : 'Approval disabled: Loading vehicle data';
  }
}

// Request counter to discard stale responses from out-of-order vehicle queries
let currentEvaluationRequestId = 0;

/**
 * Load & Inspect Vehicle
 */
function loadVehiclePreset(plateNo, isNewArrival = true) {
  const normalized = plateNo ? plateNo.trim().toUpperCase() : '';
  if (!normalized) return;

  // Clear previous inspection and all its inputs whenever vehicle changes (Codex bug fix)
  state.currentVehicle = normalized;
  state.activeInspection = null;
  state.itemOverrides = {};
  state.friskingDone = false;
  state.alcoholDetected = false;
  state.mobileDeposited = false;

  document.getElementById('manualPlateInput').value = normalized;
  const viewportPlate = document.getElementById('viewportPlateText');
  if (viewportPlate) {
    viewportPlate.textContent = normalized;
  }

  // Immediately render loading placeholder & disable approval button
  renderLoadingOrFailedState(normalized, null);

  evaluateCurrentVehicle({ newArrival: isNewArrival });
  showToast(`Loaded Tanker ${normalized} • Running Automated ANPR & VAHAN Evaluation`, 'info', 3000);
}

/**
 * Evaluate Vehicle via REST API
 */
async function evaluateCurrentVehicle(extraOpts = {}) {
  const requestId = ++currentEvaluationRequestId;
  const targetPlate = state.currentVehicle;

  // Ensure approval is disabled while lookup is in flight
  const btnApprove = document.getElementById('btnGuardApprove');
  if (btnApprove) {
    btnApprove.disabled = true;
    btnApprove.style.opacity = '0.45';
    btnApprove.style.cursor = 'not-allowed';
  }

  try {
    const isNewArrival = Boolean(extraOpts.newArrival || state.newArrivalPending);
    state.newArrivalPending = false;
    const payload = {
      plateNumber: targetPlate,
      options: {
        newArrival: isNewArrival,
        alcoholDetected: state.alcoholDetected,
        mobileDeposited: state.mobileDeposited,
        friskingDone: state.friskingDone,
        itemOverrides: state.itemOverrides,
        ...extraOpts
      }
    };

    const authToken = localStorage.getItem('jubilant_auth_token') || sessionStorage.getItem('jubilant_auth_token') || '';
    if (!authToken) {
      console.warn('AUTH DEFERRED: Workstation session token missing. Halting vehicle evaluation until guard authenticates.');
      const loginModal = document.getElementById('loginScreenModal');
      if (loginModal) loginModal.style.display = 'flex';
      return;
    }

    const headers = { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`
    };

    const response = await fetch('/api/inspection/evaluate', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    if (response.status === 401) {
      console.warn('SESSION EXPIRED (401): Workstation session invalidated. Re-prompting for guard PIN.');
      localStorage.removeItem('jubilant_auth_token');
      sessionStorage.removeItem('jubilant_auth_token');
      localStorage.removeItem('jubilant_guard_logged_in');
      sessionStorage.removeItem('jubilant_guard_logged_in');
      const loginModal = document.getElementById('loginScreenModal');
      if (loginModal) loginModal.style.display = 'flex';
      return;
    }

    const data = await response.json();

    // RACE CONDITION GUARD (Codex): Discard stale responses if user switched vehicle in the meantime
    if (requestId !== currentEvaluationRequestId || targetPlate !== state.currentVehicle) {
      console.warn(`STALE_RESPONSE_IGNORED: Stale response for ${targetPlate} (req #${requestId}) ignored. Current is ${state.currentVehicle} (req #${currentEvaluationRequestId}).`);
      return;
    }

    if (data.success && data.inspection) {
      state.activeInspection = data.inspection;
      renderInspectionUI(data.inspection);
    } else {
      state.activeInspection = null;
      renderLoadingOrFailedState(targetPlate, data.error || 'Vehicle lookup failed.');
    }
  } catch (err) {
    if (requestId === currentEvaluationRequestId && targetPlate === state.currentVehicle) {
      state.activeInspection = null;
      renderLoadingOrFailedState(targetPlate, 'Communication error with gate controller.');
    }
    console.error('Failed to evaluate vehicle:', err);
  }
}

/**
 * Render Inspection Summary & Checklist
 */
function renderInspectionUI(inspection) {
  // 1. Update Trip Card & Plate
  document.getElementById('dispVehicleNo').textContent = inspection.vehicle.plateNumber;
  document.getElementById('dispFretronNo').textContent = inspection.trip.fretronTripNo || 'N/A';
  const vpPlate = document.getElementById('viewportPlateText');
  if (vpPlate) vpPlate.textContent = inspection.vehicle.plateNumber;
  document.getElementById('dispTransporter').textContent = inspection.vehicle.owner;
  document.getElementById('dispMaterial').textContent = inspection.trip.material;
  document.getElementById('dispGantry').textContent = inspection.trip.loadingGantry;
  document.getElementById('dispDriver').textContent = inspection.driver.name;
  document.getElementById('dispDriverMobile').textContent = `${inspection.driver.mobile} (Protected)`;
  document.getElementById('dispLicense').textContent = inspection.driver.licenseNo;

  // 2. Update Boom Barrier Status Banner
  const banner = document.getElementById('barrierInterlockBanner');
  const icon = document.getElementById('barrierStatusIcon');
  const heading = document.getElementById('barrierStateText');
  const reason = document.getElementById('barrierReasonText');

  banner.className = 'barrier-interlock-banner';
  const isHi = (state.currentLanguage === 'hi');

  if (inspection.gateDecision === 'ENTRY_AUTHORIZED') {
    banner.classList.add('authorized');
    icon.innerHTML = '&#9989;';
    const isShadow = inspection.barrierInterlock?.shadowPilotSimulated !== false;
    heading.textContent = isShadow
      ? (isHi ? 'प्रवेश निर्णय सिम्युलेटेड • कोई गेट कमांड नहीं भेजा गया' : 'SIMULATED DECISION — NO GATE COMMAND SENT')
      : (isHi ? 'गेट प्रवेश अधिकृत • बैरियर ऊपर' : 'GATE ENTRY AUTHORIZED • BARRIER UP');
    reason.textContent = isShadow
      ? (isHi ? 'शैडो पायलट मोड: बैरियर रिले डिस्कनेक्टेड। आधिकारिक पेपर पास अनिवार्य है।' : 'Shadow Pilot Active: Barrier relay decoupled. Official physical paper pass mandatory for plant entry.')
      : (isHi ? 'सभी वैधानिक, HSE और शारीरिक जाँचें सत्यापित। प्रवेश स्वीकृत।' : 'All statutory, HSE and physical checks verified. Entry cleared.');
  } else if (inspection.gateDecision === 'REJECTED_BARRIER_LOCKED') {
    banner.classList.add('critical');
    icon.innerHTML = '&#9888;';
    heading.textContent = isHi ? 'गंभीर उल्लंघन • प्रवेश निषेध' : 'CRITICAL LOCKOUT • ENTRY DENIED';
    reason.innerHTML = isHi ? `<strong>गंभीर उल्लंघन:</strong> ${inspection.criticalFailures[0]?.details || 'सुरक्षा नियम का उल्लंघन'}` : `<strong>CRITICAL VIOLATION:</strong> ${inspection.criticalFailures[0]?.details || 'Safety Rule Violated'}`;
  } else {
    banner.classList.add('locked');
    icon.innerHTML = '&#128274;';
    heading.textContent = isHi ? 'बैरियर लॉक • रोकें' : 'BARRIER LOCKED • HOLD';
    reason.textContent = isHi ? 'स्वचालित जाँचें उत्तीर्ण। सुरक्षा गार्ड द्वारा तलाशी अनिवार्य।' : 'Automated checks passed. Physical frisking for contraband required by guard.';
  }

  // 3. Update Compliance Badge & PPE Control
  const badge = document.getElementById('complianceScoreBadge');
  badge.textContent = `Compliance: ${inspection.checklistStats.compliancePercentage}%`;

  const btnTogglePpe = document.getElementById('btnTogglePpe');
  if (btnTogglePpe) {
    const isPpeFail = inspection.checklist.find(i => i.id === '6.24')?.status === 'FAIL';
    btnTogglePpe.classList.toggle('active-violation', isPpeFail);
    const ppeText = document.getElementById('i18n_btn_toggle_ppe');
    const ppeIcon = document.getElementById('ppeToggleIcon');
    if (ppeText && ppeIcon) {
      if (isPpeFail) {
        ppeText.textContent = isHi ? 'चालक ने हेलमेट पहना / उल्लंघन हटाएं' : 'Driver Wore Helmet • Clear Violation';
        ppeIcon.innerHTML = '&#9989;';
      } else {
        ppeText.textContent = isHi ? 'हेलमेट / जैकेट अनुपस्थित दर्ज करें' : 'Flag Driver Missing Helmet / Vest';
        ppeIcon.innerHTML = '&#9888;';
      }
    }
  }

  // 4. Render 39-Point Checklist Table
  const tbody = document.getElementById('checklistTableBody');
  tbody.innerHTML = '';

  const filteredItems = inspection.checklist.filter(item => {
    if (state.currentFilter === 'PENDING') return item.status === 'PENDING_GUARD';
    if (state.currentFilter === 'FAIL') return item.status === 'FAIL';
    if (state.currentFilter === 'PASS') return item.status === 'PASS';
    return true;
  });

  filteredItems.forEach(item => {
    const tr = document.createElement('tr');

    let chipClass = 'pending';
    let statusLabel = isHi ? 'जाँच लंबित (Pending)' : 'Pending Guard Check';
    if (item.status === 'PASS') {
      chipClass = 'pass';
      statusLabel = isHi ? 'पास (PASS)' : 'Passed (PASS)';
    } else if (item.status === 'FAIL') {
      chipClass = 'fail';
      statusLabel = isHi ? 'फेल (FAIL)' : 'Critical Violation (FAIL)';
    }

    const titleBlock = isHi 
      ? `<div class="item-title-hi" style="font-size: 0.98rem; font-weight: 700; color: #ffffff;">${item.titleHindi}</div>
         <div class="item-title-en" style="font-size: 0.72rem; color: #94a3b8;">${item.titleEnglish}</div>`
      : `<div class="item-title-en" style="font-size: 0.92rem; font-weight: 700; color: #ffffff;">${item.titleEnglish}</div>
         <div class="item-title-hi" style="font-size: 0.75rem; color: #94a3b8;">${item.titleHindi}</div>`;

    const canOverride = item.type === 'GUARD_CHECK' || [
      '1', '2', '3', '4', 
      '5.1', '5.2', '5.3', '5.4', '5.5', '5.6', '5.7', '5.8', '5.9', '5.10', '5.11',
      '6.1', '6.2', '6.3', '6.4', '6.5', '6.6', '6.7', '6.8', '6.9', '6.10', 
      '6.11', '6.12', '6.13', '6.14', '6.15', '6.16', '6.17', '6.18', '6.19', '6.20', '6.21', '6.22', '6.23', '6.24'
    ].includes(item.id);
    const actionButtons = canOverride
      ? `<div class="row-actions-group">
           <button class="btn-row-action pass" onclick="toggleRowOverride('${item.id}', 'PASS')" title="Mark as Passed / पास दर्ज करें">&#10004; ${isHi ? 'पास' : 'PASS'}</button>
           <button class="btn-row-action fail" onclick="toggleRowOverride('${item.id}', 'FAIL')" title="Mark as Failed / फेल दर्ज करें">&#10006; ${isHi ? 'फेल' : 'FAIL'}</button>
           ${state.itemOverrides[item.id] ? `<button class="btn-row-action" onclick="toggleRowOverride('${item.id}', 'CLEAR')" title="Reset / रीसेट करें">&#8635;</button>` : ''}
         </div>`
      : '';

    const sourceLabel = formatVerificationSource(item.type, isHi);

    tr.innerHTML = `
      <td><span class="item-id-badge">${item.id}</span></td>
      <td>${titleBlock}</td>
      <td><span class="engine-pill">${sourceLabel}</span></td>
      <td>
        <span class="status-chip ${chipClass}">${statusLabel}</span>
        ${actionButtons}
      </td>
      <td style="color: ${item.status === 'FAIL' ? '#f43f5e' : '#94a3b8'}; font-size: 0.82rem; font-weight: 500;">
        ${item.details}
      </td>
    `;
    tbody.appendChild(tr);
  });

  // 5. Update Guard Approval Button State (Codex Safety Interlock)
  const btnApprove = document.getElementById('btnGuardApprove');
  if (btnApprove) {
    const pendingCount = (inspection.checklistStats && typeof inspection.checklistStats.pendingCount === 'number')
      ? inspection.checklistStats.pendingCount
      : inspection.checklist.filter(i => i.status === 'PENDING_GUARD' || i.status === 'PENDING').length;
    const failedCount = (inspection.checklistStats && typeof inspection.checklistStats.failedCount === 'number')
      ? inspection.checklistStats.failedCount
      : inspection.checklist.filter(i => i.status === 'FAIL').length;

    if (failedCount > 0 || inspection.gateDecision === 'REJECTED_BARRIER_LOCKED') {
      btnApprove.disabled = true;
      btnApprove.style.opacity = '0.45';
      btnApprove.style.cursor = 'not-allowed';
      btnApprove.style.background = '#475569';
      btnApprove.innerHTML = `<span class="btn-icon">&#128274;</span> <span>${isHi ? 'प्रवेश अस्वीकृत • सुरक्षा उल्लंघन' : 'APPROVAL LOCKED • VIOLATION DETECTED'}</span>`;
      btnApprove.title = 'Approval disabled: Critical safety violation detected';
      btnApprove.onclick = () => {
        showToast(isHi ? 'सुरक्षा उल्लंघन: जब तक सभी उल्लंघन दूर नहीं होते, गेट पास जारी नहीं हो सकता।' : 'Safety Violation: Cannot issue gate pass while critical violations exist.', 'error');
      };
    } else if (pendingCount > 0) {
      // STRICT SAFETY INTERLOCK: ABSOLUTELY LOCKED UNTIL ALL CHECKS ARE 100% COMPLETE!
      btnApprove.disabled = true;
      btnApprove.style.opacity = '0.55';
      btnApprove.style.cursor = 'not-allowed';
      btnApprove.style.background = '#334155';
      btnApprove.innerHTML = `<span class="btn-icon">&#128274;</span> <span>${isHi ? `प्रवेश लॉक • जाँच लंबित (${pendingCount})` : `LOCKED • CHECKS PENDING (${pendingCount})`}</span>`;
      btnApprove.title = isHi 
        ? `प्रवेश अधिकृत करने के लिए चेकलिस्ट के सभी बिंदु 100% पास होने चाहिए। अभी ${pendingCount} बिंदु लंबित हैं।` 
        : `Cannot authorize: ${pendingCount} check(s) still pending. Complete checklist to 100% first.`;
      btnApprove.onclick = () => {
        showToast(
          isHi 
            ? `🔒 सुरक्षा लॉक: अभी ${pendingCount} जाँच बिंदु लंबित हैं। कृपया पहले चेकलिस्ट 100% पूरी करें।` 
            : `🔒 APPROVAL LOCKED: ${pendingCount} check(s) pending. Complete all checks to 100% before authorizing entry.`,
          'warning',
          4500
        );
      };
    } else if (inspection.gateDecision === 'ENTRY_AUTHORIZED' || inspection.isAlreadyAuthorized) {
      // ONLY ALLOW VIEWING PASS IF 100% COMPLIANT (0 pending, 0 failed)!
      btnApprove.disabled = false;
      btnApprove.style.opacity = '1';
      btnApprove.style.cursor = 'pointer';
      btnApprove.style.background = 'linear-gradient(135deg, #059669 0%, #10b981 100%)';
      btnApprove.innerHTML = `<span class="btn-icon">&#9989;</span> <span>${isHi ? 'प्रवेश अधिकृत • गेट पास देखें' : 'ENTRY AUTHORIZED • VIEW PASS'}</span>`;
      btnApprove.title = 'Vehicle arrival is already authorized. Tap to view or reprint pass slip.';
      btnApprove.onclick = () => {
        const slip = inspection.printedSlipData || {
          trialWatermark: 'TRIAL SHADOW PILOT — NOT AN OFFICIAL ENTRY PASS',
          slipNumber: `JUB-GP-${inspection.trip?.fretronTripNo || Date.now().toString().slice(-6)}`,
          timestamp: inspection.printedSlipData?.timestamp || inspection.timestamp || new Date().toISOString(),
          vehicleNo: inspection.vehicle?.plateNumber || state.currentVehicle,
          driverName: inspection.driver?.name || 'Driver',
          material: inspection.trip?.material || 'Chemical Tanker',
          gantry: inspection.trip?.loadingGantry || 'Gantry Bay 01'
        };
        showPrintModal(slip);
      };
    } else {
      // 100% COMPLIANT: All 39 points verified, 0 pending, 0 failed!
      btnApprove.disabled = false;
      btnApprove.style.opacity = '1';
      btnApprove.style.cursor = 'pointer';
      btnApprove.style.background = 'linear-gradient(135deg, #059669 0%, #10b981 100%)';
      btnApprove.innerHTML = `<span class="btn-icon">&#10004;</span> <span id="i18n_btn_approve">${isHi ? 'प्रवेश अधिकृत करें एवं बैरियर उठाएं' : 'Authorize Entry & Raise Barrier'}</span>`;
      btnApprove.title = '100% Checklist Verified. Tap to authorize entry and raise barrier.';
      btnApprove.onclick = handleGuardApproval;
    }
  }
}

/**
 * Format Human-Friendly Verification Source Label
 */
function formatVerificationSource(type, isHi) {
  const map = {
    'AUTOMATED_TMS': isHi ? 'जुबिलेंट TMS (फ्रेट्रॉन)' : 'Jubilant TMS (Fretron)',
    'AUTOMATED_VAHAN': isHi ? 'सरकारी वाहन (RC)' : 'Govt. VAHAN (RC)',
    'AUTOMATED_SARATHI': isHi ? 'सरकारी सारथी (DL)' : 'Govt. Sarathi (DL)',
    'KIOSK_BREATHALYZER': isHi ? 'ब्रेथलाइज़र (नशा जाँच)' : 'Breathalyzer (Alcohol)',
    'RFID_LOCKER': isHi ? 'गेट फोन लॉकर' : 'Gate Phone Locker',
    'GUARD_FRISKING': isHi ? 'गार्ड शारीरिक तलाशी' : 'Guard Physical Search',
    'AI_CAMERA_VISION': isHi ? 'AI कैमरा विज़न' : 'AI Camera Vision',
    'GUARD_CHECK': isHi ? 'गार्ड प्रत्यक्ष जाँच' : 'Guard Physical Check',
    'KIOSK_BRIEFING': isHi ? 'सुरक्षा ब्रीफिंग' : 'Plant Safety Briefing'
  };
  return map[type] || type.replace(/_/g, ' ');
}

/**
 * Handle Guard Approval
 */
let isSubmittingApproval = false;

async function handleGuardApproval() {
  if (isSubmittingApproval) return;
  isSubmittingApproval = true;

  try {
    if (!state.activeInspection) {
      showToast('APPROVAL BLOCKED: No active vehicle inspection loaded. Please select and inspect a valid vehicle first.', 'warning');
      return;
    }

    const isHi = (state.currentLanguage === 'hi');

    // 1. STRICT SAFETY CHECK: Verify that NO items are PENDING!
    const pendingItems = state.activeInspection.checklist.filter(i => i.status === 'PENDING_GUARD' || i.status === 'PENDING');
    if (pendingItems.length > 0) {
      showToast(
        isHi
          ? `🔒 प्रवेश अस्वीकृत: अभी ${pendingItems.length} सुरक्षा बिंदु लंबित हैं। कृपया पहले चेकलिस्ट 100% पूरी करें।`
          : `🔒 APPROVAL BLOCKED: ${pendingItems.length} mandatory checklist item(s) still pending. Complete all checks to 100% first.`,
        'warning',
        5000
      );
      return;
    }

    // 2. STRICT SAFETY CHECK: Verify that NO items are FAIL!
    const failedItems = state.activeInspection.checklist.filter(i => i.status === 'FAIL');
    if (failedItems.length > 0) {
      showToast(
        isHi
          ? `🔒 प्रवेश अस्वीकृत: वाहन में ${failedItems.length} सुरक्षा उल्लंघन मौजूद हैं।`
          : `🔒 APPROVAL BLOCKED: Vehicle has ${failedItems.length} unresolved safety violation(s).`,
        'error',
        5000
      );
      return;
    }

    // 3. If ALREADY authorized for this visit AND 100% compliant, show the original saved slip!
    if (state.activeInspection.gateDecision === 'ENTRY_AUTHORIZED' || state.activeInspection.isAlreadyAuthorized) {
      const slip = state.activeInspection.printedSlipData || {
        trialWatermark: 'TRIAL SHADOW PILOT — NOT AN OFFICIAL ENTRY PASS',
        slipNumber: `JUB-GP-${state.activeInspection.trip?.fretronTripNo || Date.now().toString().slice(-6)}`,
        timestamp: state.activeInspection.printedSlipData?.timestamp || state.activeInspection.timestamp || new Date().toISOString(),
        vehicleNo: state.activeInspection.vehicle?.plateNumber || state.currentVehicle,
        driverName: state.activeInspection.driver?.name || 'Driver',
        material: state.activeInspection.trip?.material || 'Chemical Tanker',
        gantry: state.activeInspection.trip?.loadingGantry || 'Gantry Bay 01'
      };
      showPrintModal(slip);
      return;
    }

    const btnApprove = document.getElementById('btnGuardApprove');
    if (btnApprove && btnApprove.disabled) {
      showToast('APPROVAL BLOCKED: Current vehicle has unresolved safety violations.', 'warning');
      return;
    }

    const authToken = localStorage.getItem('jubilant_auth_token') || sessionStorage.getItem('jubilant_auth_token');
    if (!authToken) {
      showToast('Security Error: No active guard session. Please authenticate with your PIN.', 'warning');
      document.getElementById('loginScreenModal').style.display = 'flex';
      return;
    }

    // Bind this approval submission to the active vehicle and visit session (Codex race-condition lock)
    const submittedVehicle = state.currentVehicle;
    const submittedInspectionId = state.activeInspection.inspectionId;

    try {
      const response = await fetch('/api/inspection/submit-guard', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          inspectionId: submittedInspectionId,
          remarks: `Physical frisking completed by Guard ${state.currentGuard.name} (${state.currentGuard.badge}). No contraband found.`
        })
      });

      if (response.status === 401) {
        showToast('Security Session Expired: Please re-authenticate with your PIN.', 'warning');
        localStorage.removeItem('jubilant_auth_token');
        sessionStorage.removeItem('jubilant_auth_token');
        localStorage.removeItem('jubilant_guard_logged_in');
        sessionStorage.removeItem('jubilant_guard_logged_in');
        document.getElementById('loginScreenModal').style.display = 'flex';
        return;
      }

      const result = await response.json();

      // BIND APPROVAL TO VISIT (Codex bug fix): If user switched vehicle/visit while request was in-flight,
      // NEVER touch the new vehicle's frisking state or trigger evaluate on the new vehicle!
      if (state.currentVehicle !== submittedVehicle || !state.activeInspection || state.activeInspection.inspectionId !== submittedInspectionId) {
        console.warn(`STALE_APPROVAL_RESPONSE_IGNORED: Late approval response for ${submittedVehicle} (${submittedInspectionId}) ignored. Current vehicle is ${state.currentVehicle}.`);
        return;
      }

      if (result.success) {
        showToast('Gate Entry Cleared! Official Pass Generated.', 'success');
        const passSlip = result.printedSlipData || {
          trialWatermark: 'TRIAL SHADOW PILOT — NOT AN OFFICIAL ENTRY PASS',
          slipNumber: `JUB-GP-${state.activeInspection.trip?.fretronTripNo || Date.now().toString().slice(-6)}`,
          timestamp: new Date().toISOString(),
          vehicleNo: state.currentVehicle,
          driverName: state.activeInspection.driver?.name || 'Driver',
          material: state.activeInspection.trip?.material || 'Chemical Tanker',
          gantry: state.activeInspection.trip?.loadingGantry || 'Gantry Bay 01'
        };
        showPrintModal(passSlip);
        await evaluateCurrentVehicle();
      } else {
        if (result.alreadyAuthorized || (result.error && result.error.includes('ALREADY AUTHORIZED'))) {
          showToast('Vehicle already received gate clearance for this arrival.', 'info', 4000);
          const passSlip = result.printedSlipData || state.activeInspection?.printedSlipData || {
            trialWatermark: 'TRIAL SHADOW PILOT — NOT AN OFFICIAL ENTRY PASS',
            slipNumber: `JUB-GP-${state.activeInspection.trip?.fretronTripNo || Date.now().toString().slice(-6)}`,
            timestamp: new Date().toISOString(),
            vehicleNo: state.currentVehicle,
            driverName: state.activeInspection.driver?.name || 'Driver',
            material: state.activeInspection.trip?.material || 'Chemical Tanker',
            gantry: state.activeInspection.trip?.loadingGantry || 'Gantry Bay 01'
          };
          showPrintModal(passSlip);
        } else {
          showToast(`Guard Approval Blocked: ${result.error}`, 'error', 5000);
        }
      }
    } catch (err) {
      showToast('Communication error with gate controller.', 'error');
    }
  } finally {
    isSubmittingApproval = false;
  }
}

/**
 * Lane Queue & Next Vehicle Flow (Real Gate Operation)
 */
const VEHICLE_LANE_QUEUE = [
  'GJ16AV7807', // Tanker 1: Acetic Anhydride - Gantry Bay 03 (Compliant)
  'UP14BT8899', // Tanker 2: Expired Fitness (Critical Statutory Lockout)
  'MH04AZ1234', // Tanker 3: Hazchem Endorsement Missing on DL
  'DL01AA5555'  // Tanker 4: Expired Commercial Insurance
];

function advanceNextVehicleInLane() {
  const isHi = (state.currentLanguage === 'hi');
  const prevVehicle = state.currentVehicle;
  const wasAuthorized = state.activeInspection && (state.activeInspection.gateDecision === 'ENTRY_AUTHORIZED' || state.activeInspection.isAlreadyAuthorized);

  // Find next vehicle in the queue
  let currentIdx = VEHICLE_LANE_QUEUE.indexOf(state.currentVehicle);
  if (currentIdx === -1) currentIdx = 0;
  const nextIdx = (currentIdx + 1) % VEHICLE_LANE_QUEUE.length;
  const nextPlate = VEHICLE_LANE_QUEUE[nextIdx];

  // Load the next vehicle into lane 1 ANPR feed
  loadVehiclePreset(nextPlate);

  const statusText = wasAuthorized
    ? (isHi ? `लेन 1 साफ़ (${prevVehicle} गेट पार कर चुका है)` : `Lane 1 Cleared (${prevVehicle} entered plant)`)
    : (isHi ? `लेन 1 रीसेट (${prevVehicle} को प्रवेश नहीं मिला)` : `Lane 1 Reset (${prevVehicle} was not cleared)`);

  showToast(
    isHi 
      ? `${statusText} • ANPR कैमरे ने अगला वाहन पहचाना: ${nextPlate}` 
      : `${statusText} • ANPR Camera Detected: ${nextPlate}`,
    wasAuthorized ? 'info' : 'warning',
    5000
  );
}

// Backward-compatible alias
function startNewArrivalVisit() {
  advanceNextVehicleInLane();
}

/**
 * Handle Emergency Lock (Simulation during Shadow Pilot)
 */
function handleEmergencyLock() {
  showToast('SHADOW PILOT: Simulated Emergency Lockdown. Hardware relays decoupled.', 'warning', 5000);
  const heading = document.getElementById('barrierStateText');
  if (heading) {
    heading.textContent = 'SIMULATED EMERGENCY LOCKDOWN (HARDWARE DECOUPLED)';
    heading.style.color = '#f43f5e';
  }
}

/**
 * Fast Operator PPE Toggle
 */
function togglePpeViolation() {
  const isCurrentlyViolated = state.itemOverrides['6.24'] && state.itemOverrides['6.24'].status === 'FAIL';

  if (isCurrentlyViolated) {
    delete state.itemOverrides['6.24'];
  } else {
    state.itemOverrides['6.24'] = {
      status: 'FAIL',
      details: 'MANUAL GUARD REJECTION: Driver not wearing mandatory safety helmet / vest'
    };
  }
  evaluateCurrentVehicle();
}

/**
 * Rejection Modal Controls
 */
function openRejectModal() {
  document.getElementById('rejectViolationModal').style.display = 'flex';
}

function closeRejectModal() {
  document.getElementById('rejectViolationModal').style.display = 'none';
}

function submitQuickViolation(type) {
  closeRejectModal();

  if (type === 'PPE_NO_HELMET') {
    state.itemOverrides['6.24'] = {
      status: 'FAIL',
      details: 'MANUAL GUARD REJECTION: Driver / cleaner missing safety helmet or vest (Row 6.24)'
    };
  } else if (type === 'FRISKING_CONTRABAND') {
    state.itemOverrides['4'] = {
      status: 'FAIL',
      details: 'CRITICAL: Flammable contraband (matches / lighter / bidi) seized during frisking (Row 4)'
    };
  } else if (type === 'ALCOHOL_DETECTED') {
    state.itemOverrides['2'] = {
      status: 'FAIL',
      details: 'CRITICAL: Driver intoxication / positive alcohol breathalyzer check (Row 2)'
    };
  } else if (type === 'VEHICLE_DEFECT') {
    state.itemOverrides['6.6'] = {
      status: 'FAIL',
      details: 'CRITICAL: Physical tanker defect / spark arrestor absent (Row 6.6)'
    };
  }
  evaluateCurrentVehicle();
}

/**
 * Interactive Row Override on Tab 2
 */
function toggleRowOverride(itemId, status) {
  const isHi = (state.currentLanguage === 'hi');
  const orig = state.lastEvaluation && state.lastEvaluation.checklist
    ? state.lastEvaluation.checklist.find(i => i.id === itemId)
    : null;

  if (status === 'CLEAR') {
    delete state.itemOverrides[itemId];
    showToast(
      isHi 
        ? `मद ${itemId} रीसेट: आधिकारिक डेटाबेस स्थिति बहाल की गई।` 
        : `Item ${itemId} reset: Restored to official database record.`,
      'info',
      3500
    );
  } else if (status === 'PASS') {
    state.itemOverrides[itemId] = {
      status: 'PASS',
      details: isHi 
        ? `गार्ड ${state.currentGuard.name} (${state.currentGuard.badge}) द्वारा भौतिक दस्तावेज़/विस्तार पत्र सत्यापित एवं स्वीकृत`
        : `Manually verified & cleared by Guard ${state.currentGuard.name} (${state.currentGuard.badge}) [Physical Verification]`
    };
    showToast(
      isHi ? `मद ${itemId} गार्ड द्वारा सत्यापित: पास किया गया` : `Item ${itemId} verified: PASSED by Guard`,
      'success',
      3000
    );
  } else if (status === 'FAIL') {
    state.itemOverrides[itemId] = {
      status: 'FAIL',
      details: isHi
        ? `गार्ड ${state.currentGuard.name} (${state.currentGuard.badge}) द्वारा सुरक्षा उल्लंघन दर्ज किया गया`
        : `Manual safety violation logged by Guard ${state.currentGuard.name} (${state.currentGuard.badge})`
    };
    showToast(
      isHi ? `मद ${itemId} पर सुरक्षा उल्लंघन दर्ज किया गया (FAIL)` : `Safety violation logged on Item ${itemId} (FAIL)`,
      'warning',
      3500
    );
  }

  evaluateCurrentVehicle();
}

function verifyAllPhysicalChecks() {
  const guardName = state.currentGuard.name || 'Guard Ramesh';
  const guardBadge = state.currentGuard.badge || 'G-104';

  state.friskingDone = true;
  state.alcoholTested = true;
  state.mobileDeposited = true;
  state.briefingAcknowledged = true;

  const currentChecklist = state.activeInspection ? state.activeInspection.checklist : [];

  currentChecklist.forEach(item => {
    // Only pass items that are PENDING_GUARD or not explicitly failed
    if (item.status === 'PENDING_GUARD' || item.status === 'PENDING') {
      state.itemOverrides[item.id] = {
        status: 'PASS',
        details: `Physically inspected & verified compliant by ${guardName} (${guardBadge})`
      };
    }
  });

  evaluateCurrentVehicle();
}

/**
 * Filter Checklist by Status
 */
function setChecklistFilter(filter) {
  state.currentFilter = filter;
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-filter') === filter);
  });
  if (state.activeInspection) {
    renderInspectionUI(state.activeInspection);
  }
}

/**
 * Modal Controls
 */
function showPrintModal(slip) {
  const modal = document.getElementById('slipModal');
  const content = document.getElementById('slipModalContent');

  content.innerHTML = `
    <p style="color:#b91c1c;font-weight:bold;font-size:0.75rem;margin-bottom:8px;">[ ${slip.trialWatermark || 'TRIAL SHADOW PILOT — NOT AN OFFICIAL ENTRY PASS'} ]</p>
    <p><strong>GATE PASS NO:</strong> ${slip.slipNumber}</p>
    <p><strong>TIMESTAMP:</strong> ${new Date(slip.timestamp).toLocaleString('en-IN')}</p>
    <p><strong>VEHICLE NO:</strong> ${slip.vehicleNo}</p>
    <p><strong>DRIVER NAME:</strong> ${slip.driverName}</p>
    <p><strong>MATERIAL:</strong> ${slip.material}</p>
    <p><strong>GANTRY BAY:</strong> ${slip.gantry}</p>
    <p><strong>ON-DUTY GUARD:</strong> ${state.currentGuard.name} (${state.currentGuard.badge})</p>
    <p><strong>SHIFT:</strong> ${state.currentGuard.shift}</p>
    <p style="margin-top: 10px; font-size: 0.72rem; color: #b91c1c;"><strong>NOTICE: PHYSICAL PAPER PASS MANDATORY FOR PLANT ENTRY</strong></p>
  `;

  modal.style.display = 'flex';
}

function closeModal() {
  document.getElementById('slipModal').style.display = 'none';
}
