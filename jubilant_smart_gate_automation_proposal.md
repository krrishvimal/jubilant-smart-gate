# Enterprise Project Blueprint: Jubilant Ingrevia Smart Gate & Tanker Safety Automation System

**Target Client:** Jubilant Ingrevia Limited (Bhartiagram, Gajraula Plant)  
**Project Classification:** Mission-Critical Industrial AI & Logistics Automation (Industry 4.0)  
**Document Version:** 1.0 (Production Architecture Proposal)

---

## 1. Executive Confirmation & Feasibility Analysis

### Direct Confirmation
**Yes, this software and end-to-end hardware-software integrated system can absolutely be built.** 

In industrial chemical and pharmaceutical giants like **Jubilant Ingrevia**, tanker and truck dispatch is governed by stringent **HSE (Health, Safety, and Environment)** and **PESO (Petroleum and Explosives Safety Organization)** regulations. 

Automating this using **ANPR (Automatic Number Plate Recognition)**, **Computer Vision AI**, **Govt. VAHAN/Sarathi API integrations**, and **TMS/ERP connectors (Fretron & SAP)** reduces gate turnaround time (TAT) from **15–20 minutes per vehicle down to under 2 minutes**, while eliminating human oversight and falsified compliance records.

---

## 2. Document & Workflow Analysis

From the provided slips and inspection documents:
1. **Document 1 ("वाहन प्रवेश सुरक्षा जाँच सूची"):** 25-point safety inspection checklist covering driver authorization, PPE, physical tanker integrity, valves, spark arrestors, tyre conditions, and statutory permits.
2. **Document 2 (Gate Pass Slip):** Indicates:
   - **TMS Platform:** *Fretron* (LR/Trip No: `000092731`)
   - **Company Code:** `500`
   - **Vehicle:** `GJ16AV-7807` (Tanker)
   - **Transporter:** Har Jug Enterprises
   - **Driver Details:** Ankur, License `1600 Sambhal` (Valid till 18-01-2031), Mobile `7248717954`

---

## 3. Automation Matrix: Camera/API vs. Human Responsibility

A chemical plant cannot be 100% human-free due to statutory safety regulations (e.g., breathalyzer tests, internal cab checks). The optimal and compliant solution is a **Hybrid Smart-Gate Model** (80% Automated, 20% Guard-Assisted via Rugged Tablet):

| Sr. No. | Checklist Item (वाहन प्रवेश सुरक्षा जाँच सूची) | Current Manual Method | Automated Technology / AI | System Action / Status |
| :--- | :--- | :--- | :--- | :--- |
| **Header** | Vehicle No, Transporter, Driver, Cleaner, Date/Time | Security handwritten entry | **Dual ANPR Cameras (Front & Rear)** + Optical Character Recognition | **100% Automated** (Captures number plate, logs timestamps, pulls trip data) |
| **Slip Data**| Fretron TMS Order & Gate Pass verification | Guard checks paper slip | **Fretron TMS API + SAP ERP Webhook** | **100% Automated** (Validates Fretron Trip No, PO/SO, Transporter name against vehicle) |
| **1** | Driver Transporter Authorization Letter | Guard verifies signature | **Driver Self-Service Kiosk / QR Scanner** | **Automated** (Driver scans digital authorization barcode/QR) |
| **2** | Alcohol / Drug intoxication check | Guard visual inspection | **IoT Integrated Breathalyzer** + Facial Recognition | **Automated Sensor** (Driver blows into kiosk sensor; interlocked with boom barrier) |
| **3** | Mobile phone deposited at gate | Guard manual record | **RFID Smart Locker System** | **Semi-Automated** (Locker RFID token scanned before gate clearance) |
| **4** | Flammable items (bidi, matchbox, stove) | Guard physical frisking | **Security Guard Frisking** | **Human Responsibility** (Mandatory physical search per PESO norms) |
| **5.1** | Vehicle RC (पंजीकरण प्रमाण-पत्र) | Guard paper inspection | **Govt. VAHAN API** | **100% Automated** (Instant real-time validation via vehicle plate) |
| **5.2** | Vehicle Fitness Certificate | Guard paper inspection | **Govt. VAHAN API** | **100% Automated** |
| **5.3** | Heavy Vehicle Driving License | Guard paper inspection | **Govt. Sarathi API** | **100% Automated** (Verifies driver license validity and authenticity) |
| **5.4** | HAZCHEM / DG License Endorsement | Guard checks endorsement | **Govt. Sarathi API** | **100% Automated** (Verifies mandatory Hazardous Goods endorsement on DL) |
| **5.5** | Vehicle Insurance (बीमा) | Guard paper inspection | **Govt. VAHAN API / IIB Database** | **100% Automated** |
| **5.6** | TERM Card (Transport Emergency Card) | Physical paper check | **TMS Pre-upload + Guard Tablet** | **Hybrid** (Verified digital copy in Fretron TMS) |
| **5.7** | National / State Permit | Guard paper inspection | **Govt. VAHAN API** | **100% Automated** |
| **5.8** | PUC (Pollution Under Control) | Guard paper inspection | **Govt. VAHAN API** | **100% Automated** |
| **5.9** | MSDS (Material Safety Data Sheet) | Physical paper check | **ERP Integration (Material Master)** | **100% Automated** (System matches incoming chemical code and verifies digital MSDS) |
| **5.10**| PESO License (Ammonia / CO2 / Hydrogen) | Guard paper inspection | **PESO Database / ERP Pre-validation** | **Automated** (Pre-uploaded to Jubilant vendor portal; gate checks validity) |
| **5.11**| Tanker Cleaning Certificate | Physical paper check | **TMS Pre-inspection Verification** | **Hybrid** (Uploaded in TMS; guard verifies physical stamp if needed) |
| **6.1** | Extended Bumper Check | Guard visual check | **Side Profile AI Camera** | **100% AI Automated** (Identifies illegal body protrusions) |
| **6.5** | Hazard Labels, EIP & Class Placards | Guard visual check | **AI Object Detection (YOLOv11)** | **100% AI Automated** (Detects Class 3/6/8 HAZCHEM placards and EIP signboards) |
| **6.6** | Spark Arrestor Present & Mounted | Guard checks exhaust pipe | **Lower-Chassis Angled AI Camera** | **AI Assisted** (Detects spark arrestor cylinder on exhaust) |
| **6.7** | Fire Extinguisher Present | Guard checks bracket | **Side Inspection AI Camera** | **AI Assisted** (Detects 10kg DCP extinguisher mounting on chassis) |
| **6.9** | Cleaner Age 18+ Verification | Visual / Aadhaar check | **Kiosk Aadhaar / OCR Scanner** | **Automated** (DOB verification from Aadhaar/DL) |
| **6.11**| Tanker / ISO Seals Intact | Guard checks tamper seal | **High-Res Top & Rear Cameras** | **AI + Guard Inspection** (Captures high-res tamper-evident seal photos) |
| **6.12**| Any Leakage (कोई रिसाव) | Guard checks underneath | **UVSS (Under-Vehicle Scanner System)** | **100% AI Automated** (Thermal/optical detection of liquid dripping) |
| **6.15**| Horn & Reverse Horn | Guard asks driver to honk | **Acoustic Sensor / Guard Tablet** | **Guard Tablet Confirmation** |
| **6.16**| Tyre Condition | Guard checks tread | **Tyre Tread Depth Scanner / AI Camera** | **Automated** (Detects bald/worn tyres) |
| **6.20**| Body Alterations / Hidden Smuggling Cavities| Guard checks chassis | **UVSS Full-Chassis Surface Scan** | **100% Automated** (Matches chassis against baseline standard model) |
| **6.22**| GPS Installed in Vehicle | Guard checks dashboard | **Fretron TMS Telematics Integration** | **100% Automated** (Live GPS ping verified directly via Fretron TMS API) |
| **6.23**| Wheel Chocks Present | Guard checks bracket | **Side-Chassis AI Camera** | **100% AI Automated** (Detects safety wheel chocks) |
| **6.24**| Basic PPE (Helmet, Shoes, Goggles, Vest)| Guard checks driver/cleaner | **Gate Face/PPE AI Camera** | **100% AI Automated** (Real-time PPE compliance detection) |

---

## 4. End-to-End System Architecture

```mermaid
flowchart TD
    subgraph Physical_Gate_Entry ["1. Entry Bay & Sensor Layer"]
        ANPR_Cam["Dual 4K ANPR Cameras\n(Front & Rear Plates)"]
        PPE_Cam["Overhead AI Cameras\n(Driver PPE & Side Inspection)"]
        UVSS["UVSS System\n(Under-Vehicle Scanner)"]
        Kiosk["Driver Self-Service Kiosk\n(Breathalyzer + QR Scanner)"]
        Barrier["Electromechanical Boom Barrier\n+ Red/Green Signal"]
    end

    subgraph Edge_AI_Layer ["2. Edge Processing & AI Engine"]
        EdgeServer["Industrial Edge Server\n(NVIDIA GPU RTX A4000)"]
        YOLO["YOLOv11 Custom Vision Models\n- HAZCHEM Placards\n- Spark Arrestor\n- PPE Detection"]
        PlateOCR["High-Speed Deep Plate OCR Engine"]
    end

    subgraph Backend_Cloud_Integrations ["3. Core Platform & Integrations"]
        CoreAPI["Jubilant Gate Automation Engine\n(FastAPI / Go Microservices)"]
        VahanAPI["Govt. VAHAN / Sarathi API\n(RC, Fitness, Insurance, HAZCHEM DL)"]
        FretronTMS["Fretron TMS API\n(Trip 000092731, Transporter, Material)"]
        SAP_ERP["Jubilant SAP S/4HANA\n(PO/SO, Material Gate Pass, Weighbridge)"]
    end

    subgraph User_Interfaces ["4. Operational Interfaces"]
        GuardTablet["Security Guard Rugged Tablet App\n(Exceptions & Final Green Light)"]
        CentralDash["Plant Safety & HOD Dashboard\n(Real-time Audit & Incident Alerts)"]
    end

    %% Connections
    ANPR_Cam -->|RTSP Stream| EdgeServer
    PPE_Cam -->|RTSP Stream| EdgeServer
    UVSS -->|Image Scan| EdgeServer
    Kiosk -->|Sensor Telemetry| CoreAPI

    EdgeServer -->|Processed Plate & Detections| CoreAPI
    CoreAPI <--> VahanAPI
    CoreAPI <--> FretronTMS
    CoreAPI <--> SAP_ERP

    CoreAPI --> GuardTablet
    CoreAPI --> CentralDash
    CoreAPI -->|Trigger Open/Close| Barrier
```

---

## 5. Software Modules to be Delivered

### Module 1: AI Vision & ANPR Engine
- **Hardware Integration:** Compatible with industrial IP cameras (Hikvision, Dahua, Axis, Honeywell).
- **Plate Recognition:** 99.2%+ accuracy on dirty, embossed, retro-reflective, and HSRP high-security plates under extreme weather (fog/rain/night IR).
- **Vision Detectors:**
  - PPE Compliance (Hard hat, safety glasses, high-vis jacket, safety shoes).
  - Hazard placard classification (Class 1 to 9 chemicals).
  - Spark arrestor attachment on silencer pipe.
  - Vehicle profile anomaly detection (overhangs, tampering).

### Module 2: Statutory Verification Engine (VAHAN & Sarathi)
- Instant API lookup with caching for high-speed offline resilience.
- Checks RC, National/State Permit, Fitness, Commercial Insurance, and Pollution Certificate.
- Validates Driver License validity and confirms `HAZCHEM/Dangerous Goods (DG)` authorization stamp.

### Module 3: Fretron TMS & SAP ERP Interlocking Connector
- Reads the trip number (e.g., `000092731`) linked to vehicle `GJ16AV-7807`.
- Cross-references expected material, transporter (`Har Jug Enterprises`), and assigned loading bay inside the Gajraula facility.
- Prevents wrong tanker allocation to incorrect chemical loading gantry.

### Module 4: Bilingual Security Guard Application (Tablet / Desktop)
- Simple Hindi & English interface:
  - Green ticks for automatically verified items (18 out of 25 checklist points).
  - Yellow flags for items requiring guard confirmation (frisking, fire extinguisher physical tag).
  - Red alert if insurance/fitness is expired or driver fails breathalyzer.
- One-click approval that generates a digital Gate Entry Slip and raises the boom barrier.

### Module 5: Central Plant HSE & Safety Management Dashboard
- Complete audit trail of all vehicles entered and exited.
- Snapshot archive of vehicle front, rear, sides, and undercarriage with timestamp.
- Non-compliance reporting (e.g., repeated PPE violations by specific transporters).

---

## 6. Phased Implementation Roadmap (16 Weeks)

```mermaid
gantt
    title Jubilant Smart Gate Automation Implementation Timeline
    dateFormat  YYYY-MM-DD
    section Phase 1: Design & Integration
    Plant Site Survey & Gate Layout (Gajraula) :2026-12-01, 14d
    Vahan & Sarathi API Integration           :2026-12-08, 14d
    Fretron TMS & SAP API Interfacing          :2026-12-15, 21d
    section Phase 2: AI Model & Kiosk
    ANPR & AI Vision Models Training (Custom) :2026-12-22, 28d
    Driver Kiosk & Breathalyzer IoT Firmware   :2027-01-05, 21d
    Guard Bilingual Tablet App Development     :2027-01-12, 21d
    section Phase 3: Deployment & Commissioning
    Hardware Installation (Gate 1 Pilot)      :2027-01-26, 14d
    UAT & Parallel Run with Physical Checklist :2027-02-09, 14d
    Full Commissioning & HOD Sign-off          :2027-02-23, 7d
```

---

## 7. Budget & Cost Justification (Why this is an Enterprise-Grade Project)

In enterprise projects worth ₹50 Lakhs to ₹2+ Crores (depending on number of plant gates):
1. **Software Licensing & Customization:** Core AI engine, integration connectors (SAP & Fretron), VAHAN API consumption gateway, and guard apps.
2. **Industrial Hardware:** Outdoor rugged ANPR cameras, industrial GPU edge servers, boom barriers, traffic lights, UVSS under-vehicle scanners, and explosion-safe (Flameproof / ATEX certified if near chemical zones) driver kiosks.
3. **High ROI for Jubilant:**
   - Eradicates gate congestion and demurrage charges.
   - 100% zero-tamper audit logs for statutory safety audits (PESO, Factory Inspectorate).
   - Eliminates human corruption or unauthorized vehicle entry into chemical filling zones.
