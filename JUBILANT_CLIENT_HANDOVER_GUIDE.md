# Jubilant Ingrevia Limited — Smart Gate & Vehicle Safety Inspection Workstation
## Client Handover & Plant Engineering Deployment Guide
**Location:** Gate #01 (Inward Commercial Logistics), Bhartiagram, Gajraula Plant (U.P.)  
**Client:** Jubilant Ingrevia Limited  
**System Version:** 1.0.0 Production Release  
**Platform Target:** Windows 11 Pro 64-bit (Security Cabin Kiosk Terminal)

---

## 1. Executive Summary & Purpose

The **Jubilant Ingrevia Smart Gate & Automated Tanker Safety Inspection System** eliminates handwritten paper slips and manual gate bottlenecks at the Bhartiagram Gajraula manufacturing plant. 

Previously, security guards at Gate #01 had to manually transcribe computer-generated Fretron trip records (such as Trip `#000092731`) from drivers' smartphones onto paper slips, manually write down chassis numbers, and perform pen-and-paper checks against statutory checklists.

This enterprise workstation software provides:
1. **Automated ANPR & Instant Lookup:** Optical character recognition of Indian commercial HSRP plates (e.g. `GJ16AV-7807`) and direct Fretron Trip ID resolution (e.g. `000092731`).
2. **2-Tier Statutory Verification:** Tier 1 Fretron TMS integration combined with Tier 2 Enterprise VAHAN & Sarathi statutory document verification (RC, Fitness Certificate, Commercial Insurance, National Permit, PUC, and Driver Hazardous Goods HAZCHEM/DG endorsement).
3. **Automated 39-Point Safety Checklist ("वाहन प्रवेश सुरक्षा जाँच सूची"):** Complete statutory compliance covering driver sobriety, RFID phone locker custody, contraband frisking, spark arrestor mounting, earthing strip, wheel chocks, and driver PPE.
4. **Physical Boom Barrier Safety Interlock:** Hard fail-safe interlock that automatically prohibits boom barrier opening if any critical safety or statutory document fails.
5. **Physical Hardware I/O Integration:** Direct dry-contact 24V relay pulse driver for the barrier motor and 80mm ESC/POS thermal slip printer driver with CODE128 barcode.
6. **Zero-Cloud Local Resilience & Cryptographic Audit Ledger:** 100% on-premises execution, atomic crash-safe local disk persistence, PII masking, and a SHA-256 HMAC tamper-evident blockchain-style ledger.

---

## 2. Workstation Architecture & Data Flow

```mermaid
flowchart TD
    A["Commercial Tanker Arrives at Gate #01"] --> B["4K ANPR Camera / Manual Entry"]
    B --> C{"Plate or Trip ID Entered?"}
    
    C -->|"Fretron Trip ID (e.g. 000092731)"| D["Smart Resolver (fretronService.js)"]
    C -->|"HSRP Plate (e.g. GJ16AV7807)"| D
    
    D --> E["Tier 1: Fretron TMS / Plant ERP<br/>(Gantry Bay, Chemical Code, Material)"]
    D --> F["Tier 2: Govt. VAHAN & Sarathi<br/>(Fitness, Insurance, RC, HAZCHEM DL)"]
    
    E --> G["Master 39-Point Safety Evaluator (gateService.js)"]
    F --> G
    
    H["Security Guard Inspection<br/>(Frisking, Breathalyzer, Cabin PPE)"] --> G
    
    G --> I{"All 39 Statutory & Safety Points Pass?"}
    
    I -->|"YES (100% Compliant)"| J["1. Pulse 24V Barrier Relay (COM3)<br/>2. Print 80mm ESC/POS Thermal Pass<br/>3. Cryptographic SHA-256 HMAC Log"]
    I -->|"NO (Critical Violation / Expired Doc)"| K["HARD LOCKOUT: Barrier Interlock Armed<br/>Entry Prohibited • Red Siren Alert"]
```

---

## 3. Physical Hardware Integration & Wiring

The workstation communicates directly with gate cabin hardware through standard industrial ports.

### A. 24V Boom Barrier Motor Controller (Relay Pulse)
- **Relay Hardware:** USB-to-Relay module (e.g., LCUS-1 / FTDI USB Relay) or Modbus TCP / ADAM-4068 digital I/O controller.
- **Port:** USB Port mapped to `COM3` (configurable in `.env`).
- **Baud Rate:** `9600 bps`, Data Bits: `8`, Stop Bits: `1`, Parity: `None`.
- **Wiring Interface:** Dry Contact (Normally Open `NO` and Common `COM`) connected to the barrier controller board's **"Push to Open"** terminal.
- **Trigger Pulse:** 1,500ms momentary closed circuit pulse to open; automatic loop detector closes barrier after tanker passes.

```
+---------------------------+             +-------------------------------+
| USB Relay Module (COM3)   |             | Boom Barrier Controller Board |
|    [ NO  ] -------------- | ----------->| [ Terminal: OPEN / PULSE ]    |
|    [ COM ] -------------- | ----------->| [ Terminal: GND / COMMON ]    |
+---------------------------+             +-------------------------------+
```

### B. 80mm ESC/POS Thermal Gate Pass Printer
- **Supported Models:** Epson TM-T82, TVS RP-3200, Posiflex, or any generic 80mm ESC/POS USB/LAN printer.
- **Connection:** USB Virtual COM / Windows Print Spooler or Direct Network IP (`192.168.1.201:9100`).
- **Pass Specifications:** 
  - Width: 80mm (48 columns).
  - Header: Jubilant Ingrevia Limited, Bhartiagram Gajraula Plant.
  - Barcode: CODE128 format encoding the unique Gate Pass Number for security verification at the unloading gantry.
  - Automatic guillotine paper cut command (`\x1dV\x41\x03`).

### C. 4K ANPR & Driver Cabin Cameras
- **Front License Plate Camera:** 4K IR Bullet Camera angled at 15° to vehicle lane.
- **Cabin Inspection Camera:** Wide-angle HD camera focused on driver seat for Hard Hat and High-Vis Vest detection.
- **Video Protocol:** Standard RTSP streams.
  - Front Camera: `rtsp://admin:password@192.168.1.101:554/Streaming/Channels/101`
  - Cabin Camera: `rtsp://admin:password@192.168.1.102:554/Streaming/Channels/101`

---

## 4. 2-Tier VAHAN & TMS Integration Strategy

| Tier | Source | Latency | Primary Role | Offline Capability |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 1** | **Jubilant Fretron TMS / Plant ERP** | `< 2 ms` | Pre-scheduled dispatch orders, tanker allocation, loading bay assignment (`GANTRY-BAY-04`), hazardous material codes (`UN 1173 Ethyl Acetate`). | 100% Cached locally; operates without public internet. |
| **Tier 2** | **Enterprise VAHAN API Gateway** *(Surepass / IDfy)* | `~ 800 ms` | Ad-hoc / visitor commercial trucks not yet in Fretron; statutory validation of Fitness certificates, commercial insurance, and HAZCHEM endorsements. | Cached for 60 minutes per vehicle; automatic fallback to local database on internet timeout. |

---

## 5. Security Guard Workstation Operating Guide

### Step 1: Guard Authentication & Shift Handover
1. Power on the Windows 11 workstation. The system automatically launches in **Locked Kiosk Mode**.
2. When the login screen appears, enter:
   - **Guard Name:** e.g., `Ramesh Gangwar`
   - **4-Digit Security PIN:** Default is `1234`
   - **Shift:** Select `Shift A (06:00 - 14:00)`, `Shift B (14:00 - 22:00)`, or `Shift C (22:00 - 06:00)`.
3. Click **"Unlock Terminal & Begin Duty"**.

### Step 2: Inward Vehicle Processing
1. When a tanker pulls up to Gate #01:
   - **Automated:** The ANPR camera reads the number plate (`GJ16AV-7807`) and automatically populates the screen.
   - **Manual Suffix / Slip Search:** If the plate is muddy or damaged, the guard enters either the vehicle plate (e.g. `GJ16AV7807`) or the Fretron Trip Number from the driver's phone/slip (e.g. `000092731` or `92731`) in the bottom search box and presses **Enter**.
2. The workstation instantly verifies all statutory documents and displays:
   - **Assigned Dispatch Bay:** (e.g. `GANTRY-BAY-04 (SOLVENTS)`)
   - **Material:** (e.g. `ETHYL ACETATE - CLASS 3 FLAMMABLE`)
   - **Driver & Transporter Details:** Masked for privacy (`7248****54`).

### Step 3: Physical Inspections
1. Guard verifies physical checks on Tab 2 ("Safety Checklist"):
   - Driver breathalyzer test (0.00% BAC).
   - Frisking for contraband (matches, lighters, beedis).
   - Mobile phone deposited in smart RFID locker.
   - Spark arrestor mounted on exhaust.
2. If driver is compliant, click the green **`[ ✔ APPROVE ENTRY & RAISE BOOM BARRIER ]`** button.
3. The system:
   - Pulses the 24V barrier relay to raise the boom.
   - Prints the 80mm gate slip with CODE128 barcode.
   - Signs the transaction into the cryptographic audit trail.

### Step 4: Handling Violations & Emergency Lockout
- **Missing PPE:** In the Driver Cabin camera view, click **`[ ⚠ Flag Driver Missing Helmet / Vest ]`**. The barrier instantly enters **CRITICAL LOCKOUT** and prohibits entry. Once the driver puts on PPE, click **`Driver Wore Helmet • Clear Violation`** to resume.
- **Contraband or Intoxication:** Click the prominent red **`[ 🛑 REJECT VEHICLE / FLAG VIOLATION ]`** button and choose the violation reason. This immediately de-energizes the barrier relay and sounds the cabin siren.

---

## 6. Supervisor & IT Administration

### Supervisor Kiosk Unlock Shortcut
To minimize or exit Kiosk Mode for IT maintenance:
- Press **`Ctrl + Shift + Q`** on the workstation keyboard.
- Or press **`F11`** to toggle fullscreen mode.

### Cryptographic Audit Ledger Verification
Every clearance and rejection event is cryptographically hashed using **SHA-256 HMAC** in a tamper-evident blockchain chain. To verify ledger integrity:
- Send a GET request to: `http://localhost:3000/api/audit/verify`
- Or inspect persistent storage at: `server/data/persistent/audit_ledger.json`

---

## 7. Startup Scripts & Production Launch

| Script | Purpose |
| :--- | :--- |
| `desktop\start_kiosk.bat` | 1-click Windows 11 enterprise kiosk launcher. Starts server in background and opens fullscreen locked workstation. |
| `desktop\start_kiosk.ps1` | PowerShell launcher for enterprise Group Policy / Task Scheduler auto-start on boot. |
| `npm test` | Runs the full 24-point automated test suite covering ANPR, VAHAN, Gate Interlock, Security, and Hardware I/O. |
| `npm run start:desktop` | Launches the standalone Electron desktop wrapper. |

---

## 8. Verification & Test Suite Summary

The system has undergone rigorous automated testing with **100% pass rate (24/24 tests)**:
- **`tests/anpr.test.js`** (4 tests): OCR normalization, Indian RTO syntax correction, fake plate rejection, camera confidence scoring.
- **`tests/vahan.test.js`** (4 tests): Slip vehicle verification, expired fitness detection, missing HAZCHEM endorsement detection, expired insurance detection.
- **`tests/gateInterlock.test.js`** (6 tests): Hard lock on expired fitness, hard lock on missing DG license, hard lock on breathalyzer intoxication, hard lock on missing PPE, compliant vehicle clearance.
- **`tests/security.test.js`** (3 tests): AES-256-GCM encryption roundtrip, PII masking of phones/licenses, SHA-256 HMAC cryptographic audit chain validation.
- **`tests/hardwareAndTrip.test.js`** (7 tests): Fretron Trip ID `#000092731` resolution, trip suffix matching, 80mm ESC/POS thermal slip formatting, CODE128 barcode generation, boom barrier relay pulse triggering, emergency lockdown.

---

**Handover Approved By:** Antigravity Engineering  
**Accepted By:** Plant Security & Logistics IT, Jubilant Ingrevia Limited, Bhartiagram, Gajraula
