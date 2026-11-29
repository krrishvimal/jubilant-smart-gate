# Jubilant Ingrevia - Smart Gate & Tanker Safety Automation System

**Deployment Location:** Jubilant Ingrevia Limited, Bhartiagram, Gajraula Plant (U.P.)  
**Project Classification:** Enterprise Industry 4.0 Logistics & HSE Safety Automation  
**Technology Stack:** Node.js v22 (Zero external runtime dependencies), Computer Vision / Edge AI, Govt. Parivahan VAHAN & Sarathi API Gateway, Fretron TMS Interlock.

---

## 1. Project Overview

This system replaces the manual, paper-based inspection of chemical trucks and tankers entering and exiting Jubilant Ingrevia's manufacturing facilities with an automated, high-speed, and tamper-proof **Smart Gate Inspection Platform**.

### What Was Automated from the Client's Documents:
1. **Gate Pass Slip (Document 2):**
   - **Vehicle Number:** `GJ16AV-7807`
   - **TMS Integration:** Interlocked with **Fretron TMS** (Trip No: `000092731`)
   - **Order Details:** Commercial Dispatch `CD-GAJ-2026-9812`, Material: *Ethyl Acetate (Class 3 Flammable Liquid)*, Gantry Bay: *Gantry-04 (Solvents)*
   - **Driver & Transporter:** Har Jug Enterprises, Driver: Ankur, License: `1600 Sambhal`
2. **25-Point Safety Inspection ("वाहन प्रवेश सुरक्षा जाँच सूची" - Document 1):**
   - All 39 granular line items (Sections 1-4, 5.1-5.11, 6.1-6.24) are evaluated in real-time.
   - 75%+ of statutory and safety items are **automatically cleared via ANPR Camera and VAHAN API** within 2 seconds.
   - Statutory physical checks (frisking for lighters/matches) are routed to a **Bilingual Guard Tablet** with pre-filled validation.

---

## 2. Privacy & Security Implementation

Because this is a mission-critical chemical plant project:
- **PII Data Masking:** All driver mobile numbers (`7248****54`) and license details are masked across all logs and standard UI screens.
- **AES-256-GCM Symmetric Encryption:** Confidential transporter contracts, Aadhaar IDs, and driver telematics are encrypted at rest.
- **Tamper-Evident Cryptographic Audit Ledger:** Every vehicle scan, guard approval, and barrier event is signed with a **SHA-256 HMAC block chained to the previous record** (blockchain-style). Any manual database tampering is flagged immediately.
- **Fail-Safe Boom Barrier Interlock:** The electromechanical barrier **CANNOT** be raised if:
  - Fitness certificate is expired (`UP14BT8899`).
  - Driver lacks mandatory HAZCHEM endorsement (`MH04AZ1234`).
  - Commercial insurance or PUC is expired.
  - Driver breathalyzer test detects alcohol (>0.00% BAC).
  - Spark arrestor is missing from the tanker exhaust.

---

## 3. How to Run the System

### 1. Run Automated Unit & Integration Tests (16/16 Tests Passing)
```bash
npm test
# Or:
node --test tests/anpr.test.js tests/vahan.test.js tests/gateInterlock.test.js tests/security.test.js
```

### 2. Start the Production Server
```bash
npm start
# Or:
node server/app.js
```
The application will launch on `http://localhost:3000`.

---

## 4. Web Application Features

Open `http://localhost:3000` in any modern web browser to access:

1. **Tab 1: Live ANPR & Gate View**
   - Front 4K ANPR Camera HUD with real-time plate recognition.
   - Overhead Driver Cab Camera with PPE detection (Hard Hat, High-Vis Vest).
   - Under-Vehicle UVSS Scanner with chassis integrity and leakage monitoring.
   - Real-time Boom Barrier status (Armed / Locked / Raised).
   - **Client Test Presets:** Instant 1-click testing of Jubilant Slip `GJ16AV7807` vs. test failure cases.

2. **Tab 2: सुरक्षा जाँच सूची (39-Point Checklist Table)**
   - Complete bilingual Hindi & English table matching Jubilant's official paper format.
   - Color-coded badges: Green (Pass), Yellow (Pending Guard Check), Red (Critical Violation).

3. **Tab 3: Driver Self-Service Kiosk**
   - Interactive Alcohol Breathalyzer blow test (0.00% vs. Intoxication).
   - Smart RFID Mobile Phone Locker verification.
   - Audio-visual plant speed limit (15 km/h) safety briefing acknowledgement.

4. **Tab 4: HSE Audit & Cryptographic Chain Ledger**
   - View recent gate entries with sequence numbers and timestamps.
   - **Verify Ledger Integrity Button:** Mathematically verifies all SHA-256 HMAC block signatures to prove zero data tampering.

---

## 5. Project Directory Structure

```
jubilant/
├── server/
│   ├── config/
│   │   └── security.js          # AES-256-GCM encryption, HMAC audit chains, PII masking
│   ├── services/
│   │   ├── anprService.js       # Indian plate normalization, RTO regex, camera OCR
│   │   ├── visionService.js     # PPE, Hazchem placards, spark arrestors, UVSS leak scan
│   │   ├── vahanService.js      # Parivahan VAHAN & Sarathi API adapter
│   │   ├── fretronService.js    # Jubilant Fretron TMS & SAP ERP connector
│   │   ├── auditService.js      # Immutable cryptographic audit ledger
│   │   └── gateService.js       # 39-Point checklist evaluator & barrier interlock
│   ├── data/
│   │   ├── mockVahanDb.js       # VAHAN vehicle registry (GJ16AV7807, UP14BT8899, etc.)
│   │   └── mockFretronDb.js     # Fretron active trips (Trip #000092731)
│   └── app.js                   # Master HTTP REST API server & static file host
├── public/                      # Modern, sleek bilingual UI
│   ├── index.html               # Multi-tab UI (Live Gate, Checklist, Kiosk, HSE Audit)
│   ├── css/styles.css           # Industrial dark/light mode responsive styles
│   └── js/app.js                # Frontend REST API controller & state management
├── tests/
│   ├── anpr.test.js             # Plate OCR normalization & regex tests
│   ├── vahan.test.js            # Statutory VAHAN/Sarathi document tests
│   ├── gateInterlock.test.js    # Boom barrier safety interlock tests
│   └── security.test.js         # PII masking & HMAC audit chain tests
├── jubilant_smart_gate_automation_proposal.md # Client presentation blueprint
├── package.json
└── README.md
```
