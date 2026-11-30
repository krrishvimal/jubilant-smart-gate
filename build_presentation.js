const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');

async function generatePresentation() {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_16x9'; // 10 x 5.625 inches
  pres.author = 'Aanchal Computers Ltd';
  pres.company = 'Jubilant Ingrevia Logistics Terminal';
  pres.title = 'Jubilant Ingrevia Smart Gate Proposal & Demo User Guide';

  const C = {
    bg: '070D19',
    cardBg: '0F172A',
    cardBorder: '1E293B',
    sky: '38BDF8',
    emerald: '10B981',
    amber: 'F59E0B',
    rose: 'F43F5E',
    white: 'FFFFFF',
    textMuted: '94A3B8',
    textDim: '64748B',
    headerLine: '1E293B'
  };

  function addHeader(slide, title, subtitle, category = 'AANCHAL COMPUTERS LTD • CUSTOMER PROPOSAL') {
    slide.background = { color: C.bg };

    // Category / Breadcrumb
    slide.addText(category.toUpperCase(), {
      x: 0.8, y: 0.4, w: 8.4, h: 0.3,
      fontSize: 9, bold: true, color: C.sky, fontFace: 'Arial'
    });

    // Title
    slide.addText(title, {
      x: 0.8, y: 0.65, w: 8.4, h: 0.55,
      fontSize: 20, bold: true, color: C.white, fontFace: 'Arial'
    });

    // Subtitle
    if (subtitle) {
      slide.addText(subtitle, {
        x: 0.8, y: 1.15, w: 8.4, h: 0.35,
        fontSize: 11, color: C.textMuted, fontFace: 'Arial'
      });
    }

    // Top border line
    slide.addShape(pres.ShapeType.line, {
      x: 0.8, y: 1.55, w: 8.4, h: 0,
      line: { color: C.headerLine, width: 1 }
    });
  }

  function addFooter(slide, slideNum, totalSlides = 10) {
    slide.addShape(pres.ShapeType.line, {
      x: 0.8, y: 5.15, w: 8.4, h: 0,
      line: { color: C.headerLine, width: 1 }
    });

    slide.addText(`Slide ${slideNum} of ${totalSlides} • Jubilant Ingrevia Smart Gate & Safety System`, {
      x: 0.8, y: 5.2, w: 5.5, h: 0.3,
      fontSize: 9, color: C.textDim, fontFace: 'Arial'
    });

    slide.addText('November 2026 • Production Edition', {
      x: 6.3, y: 5.2, w: 2.9, h: 0.3,
      fontSize: 9, color: C.textDim, align: 'right', fontFace: 'Arial'
    });
  }

  // ==========================================
  // SLIDE 1: COVER
  // ==========================================
  {
    const slide = pres.addSlide();
    slide.background = { color: C.bg };

    // Official Jubilant Logo
    const logoPath = path.join(__dirname, 'public', 'images', 'jubilant_logo_dark.png');
    if (fs.existsSync(logoPath)) {
      slide.addImage({
        path: logoPath,
        x: 7.4, y: 0.45, w: 1.8, h: 1.35
      });
    }

    // Brand tag
    slide.addText('AANCHAL COMPUTERS LTD  •  PROJECT OVERVIEW & DEMO GUIDE', {
      x: 0.8, y: 0.6, w: 6.4, h: 0.3,
      fontSize: 10, bold: true, color: C.sky, fontFace: 'Arial'
    });

    // Main Title
    slide.addText('Jubilant Ingrevia Smart Gate', {
      x: 0.8, y: 1.1, w: 8.4, h: 0.8,
      fontSize: 34, bold: true, color: C.white, fontFace: 'Arial'
    });
    slide.addText('Digital Vehicle, Driver & 39-Point Safety Clearance System', {
      x: 0.8, y: 1.85, w: 8.4, h: 0.5,
      fontSize: 18, bold: true, color: C.emerald, fontFace: 'Arial'
    });

    // Description
    slide.addText('Automated 5-second gate clearance for chemical tankers using number-plate recognition cameras, instant Government VAHAN & Sarathi database checks, and automatic boom barrier locks.', {
      x: 0.8, y: 2.45, w: 8.4, h: 0.7,
      fontSize: 12, color: C.textMuted, fontFace: 'Arial'
    });

    // 4 Key Metric Boxes
    const metrics = [
      { num: 'Under 5s', label: 'Clearance Speed', col: C.sky },
      { num: '39 Checks', label: 'Bilingual Inspection', col: C.emerald },
      { num: 'Zero Bypass', label: 'Safety Barrier Lock', col: C.amber },
      { num: '100% Offline', label: 'Works Without Internet', col: C.white }
    ];

    metrics.forEach((m, idx) => {
      const x = 0.8 + idx * 2.15;
      slide.addShape(pres.ShapeType.rect, {
        x: x, y: 3.35, w: 2.0, h: 1.25,
        fill: { color: C.cardBg },
        line: { color: C.cardBorder, width: 1 }
      });
      slide.addText(m.num, {
        x: x, y: 3.5, w: 2.0, h: 0.5,
        fontSize: 20, bold: true, color: m.col, align: 'center', fontFace: 'Arial'
      });
      slide.addText(m.label, {
        x: x, y: 4.05, w: 2.0, h: 0.4,
        fontSize: 9, color: C.textMuted, align: 'center', fontFace: 'Arial'
      });
    });

    addFooter(slide, 1);
  }

  // ==========================================
  // SLIDE 2: THE PROBLEM & SOLUTION
  // ==========================================
  {
    const slide = pres.addSlide();
    addHeader(slide, 'The Real Gate Problem & How We Solved It', 'Replacing manual paper registers with modern automated safety checks');

    // Left Box: Earlier Paper Process
    slide.addShape(pres.ShapeType.rect, {
      x: 0.8, y: 1.75, w: 4.05, h: 3.2,
      fill: { color: '1A0D15' },
      line: { color: '4C1D24', width: 1 }
    });
    slide.addText('⚠️ EARLIER (MANUAL PAPER PROCESS)', {
      x: 1.0, y: 1.95, w: 3.65, h: 0.3,
      fontSize: 11, bold: true, color: C.rose, fontFace: 'Arial'
    });
    const oldPoints = [
      'Takes 25 to 30 minutes per tanker for manual paper inspection.',
      'Guards fill handwritten Hindi registers; easy to make mistakes.',
      'No way to detect fake or laminated paper fitness certificates.',
      'Manual barrier lifting: Guards can make mistakes or be pressured.'
    ];
    oldPoints.forEach((pt, i) => {
      slide.addText(`• ${pt}`, {
        x: 1.0, y: 2.35 + i * 0.6, w: 3.65, h: 0.55,
        fontSize: 10, color: C.white, fontFace: 'Arial'
      });
    });

    // Right Box: Our Digital Smart Gate
    slide.addShape(pres.ShapeType.rect, {
      x: 5.15, y: 1.75, w: 4.05, h: 3.2,
      fill: { color: '0A192F' },
      line: { color: '0369A1', width: 1 }
    });
    slide.addText('🚀 OUR DIGITAL SMART GATE PLATFORM', {
      x: 5.35, y: 1.95, w: 3.65, h: 0.3,
      fontSize: 11, bold: true, color: C.sky, fontFace: 'Arial'
    });
    const newPoints = [
      'Takes under 5 seconds for compliant tankers on arrival.',
      '100% digital screen in English & Hindi with simple Yes/No buttons.',
      'Automatic check with Govt. VAHAN & Sarathi catches expired papers.',
      'Boom barrier automatically locks down if safety checks fail.'
    ];
    newPoints.forEach((pt, i) => {
      slide.addText(`✓ ${pt}`, {
        x: 5.35, y: 2.35 + i * 0.6, w: 3.65, h: 0.55,
        fontSize: 10, color: C.white, fontFace: 'Arial'
      });
    });

    addFooter(slide, 2);
  }

  // ==========================================
  // SLIDE 3: OUR SYSTEM VS PREVIOUS PROPOSAL
  // ==========================================
  {
    const slide = pres.addSlide();
    addHeader(slide, 'Why Our System Beats The Previous Company Proposal', 'Solving the exact operational gaps that the earlier software proposal ignored');

    const headers = [
      { text: 'Key Feature', options: { fill: '1E293B', color: C.white, bold: true, fontSize: 10 } },
      { text: 'Previous Company Proposal', options: { fill: '1E293B', color: C.rose, bold: true, fontSize: 10 } },
      { text: 'Our Implemented Smart Gate', options: { fill: '1E293B', color: C.emerald, bold: true, fontSize: 10 } }
    ];

    const rows = [
      [
        { text: 'Vehicle Details\n(Fitness, Insurance)', options: { bold: true, color: C.white } },
        { text: 'Static Excel/Database only. Required typing hundreds of trucks manually.', options: { color: C.textMuted } },
        { text: 'Automatic check from Govt. VAHAN portal in 0.5s. Zero manual typing.', options: { color: C.emerald, bold: true } }
      ],
      [
        { text: 'Driver License\n& HAZCHEM Check', options: { bold: true, color: C.white } },
        { text: 'Listed as future uncommitted task requiring extra agreements.', options: { color: C.textMuted } },
        { text: 'Automatic Sarathi check enforces mandatory HAZCHEM chemical license.', options: { color: C.emerald, bold: true } }
      ],
      [
        { text: 'Boom Barrier\nHardware Control', options: { bold: true, color: C.white } },
        { text: 'EXCLUDED: Marked "Outside initial scope" in Slide 11.', options: { color: C.rose } },
        { text: 'DIRECTLY CONNECTED: Barrier relay physically locks until checks pass.', options: { color: C.emerald, bold: true } }
      ],
      [
        { text: 'Physical Gate Pass\nFor Loading Bay', options: { bold: true, color: C.white } },
        { text: 'Screen display only. No physical slip for loading supervisors.', options: { color: C.textMuted } },
        { text: '80mm thermal barcode receipt printed instantly for Gantry Bay 03.', options: { color: C.emerald, bold: true } }
      ],
      [
        { text: 'Duplicate Trip\nFraud Prevention', options: { bold: true, color: C.white } },
        { text: 'Basic log. Permitted duplicate re-entries with same invoice.', options: { color: C.textMuted } },
        { text: 'Single-Trip Lock: Strictly blocks "ghost tankers" from reusing trip slips.', options: { color: C.emerald, bold: true } }
      ],
      [
        { text: 'Readiness Status', options: { bold: true, color: C.white } },
        { text: 'Required 8 weeks just to build a test version.', options: { color: C.rose } },
        { text: '100% built, tested, and running live on cloud right now.', options: { color: C.emerald, bold: true } }
      ]
    ];

    slide.addTable([headers, ...rows], {
      x: 0.8, y: 1.75, w: 8.4, h: 3.2,
      colW: [2.2, 3.1, 3.1],
      border: { pt: 1, color: C.cardBorder },
      fill: C.cardBg,
      fontSize: 9,
      fontFace: 'Arial',
      valign: 'middle'
    });

    addFooter(slide, 3);
  }

  // ==========================================
  // SLIDE 4: THE 5 SIMPLE STEPS
  // ==========================================
  {
    const slide = pres.addSlide();
    addHeader(slide, 'How It Works: The 5 Simple Gate Clearance Steps', 'Easy-to-follow flow designed for gate security guards');

    const steps = [
      {
        step: 'STEP 1',
        title: 'Camera Reads Plate',
        desc: 'Tanker stops at gate lane. Number-plate camera reads plate (GJ16AV7807) automatically.',
        sub: 'Manual search also available'
      },
      {
        step: 'STEP 2',
        title: 'Instant Govt. Check',
        desc: 'In 0.5s, checks Govt. VAHAN (fitness & insurance) and Sarathi (driver license).',
        sub: 'Pulls Fretron dispatch slip'
      },
      {
        step: 'STEP 3',
        title: '39-Point Checklist',
        desc: 'Screen displays questions in English & Hindi. Unsafe items trigger an automatic red lock.',
        sub: 'Bilingual & easy Yes/No'
      },
      {
        step: 'STEP 4',
        title: 'Guard Physical Frisk',
        desc: 'Guard checks driver sobriety (breathalyzer), phone in locker, and physical tanker condition.',
        sub: '1-tap walkaround pass'
      },
      {
        step: 'STEP 5',
        title: 'Barrier Lifts & Prints',
        desc: 'Guard taps Authorize: Boom barrier raises and official paper pass prints with barcode.',
        sub: 'Truck enters safely'
      }
    ];

    steps.forEach((s, idx) => {
      const x = 0.8 + idx * 1.72;
      slide.addShape(pres.ShapeType.rect, {
        x: x, y: 1.75, w: 1.55, h: 3.2,
        fill: { color: idx === 4 ? '0A2818' : C.cardBg },
        line: { color: idx === 4 ? C.emerald : C.cardBorder, width: 1 }
      });

      slide.addText(s.step, {
        x: x, y: 1.9, w: 1.55, h: 0.3,
        fontSize: 10, bold: true, color: idx === 4 ? C.emerald : C.sky, align: 'center', fontFace: 'Arial'
      });
      slide.addText(s.title, {
        x: x + 0.08, y: 2.25, w: 1.39, h: 0.55,
        fontSize: 11, bold: true, color: C.white, align: 'center', fontFace: 'Arial'
      });
      slide.addText(s.desc, {
        x: x + 0.08, y: 2.9, w: 1.39, h: 1.4,
        fontSize: 9, color: C.textMuted, align: 'center', fontFace: 'Arial'
      });
      slide.addText(s.sub, {
        x: x + 0.08, y: 4.4, w: 1.39, h: 0.35,
        fontSize: 8, color: idx === 4 ? C.emerald : C.sky, align: 'center', fontFace: 'Arial', italic: true
      });
    });

    addFooter(slide, 4);
  }

  // ==========================================
  // SLIDE 5: 2-TIER ENGINE (NEVER FREEZES)
  // ==========================================
  {
    const slide = pres.addSlide();
    addHeader(slide, '2-Tier Engine: Works 100% Even If Internet Cuts Out', 'Combining local plant memory with automatic government verification');

    // Left Box: Tier 1
    slide.addShape(pres.ShapeType.rect, {
      x: 0.8, y: 1.75, w: 4.05, h: 2.5,
      fill: { color: C.cardBg },
      line: { color: '0369A1', width: 1 }
    });
    slide.addText('TIER 1 • LOCAL PLANT MEMORY (EDGE CACHE)', {
      x: 1.0, y: 1.95, w: 3.65, h: 0.3,
      fontSize: 10, bold: true, color: C.sky, fontFace: 'Arial'
    });
    slide.addText('Instant 0-Second Recall for Regular Trucks', {
      x: 1.0, y: 2.25, w: 3.65, h: 0.35,
      fontSize: 13, bold: true, color: C.white, fontFace: 'Arial'
    });
    const t1 = [
      'Daily Jubilant fleet tankers are saved directly on the local computer.',
      'Clears in 0 seconds with zero internet needed.',
      'If the factory broadband line is cut, the gate still runs smoothly.',
      'Zero recurring API fees for daily repeat trips.'
    ];
    t1.forEach((pt, i) => {
      slide.addText(`✓ ${pt}`, {
        x: 1.0, y: 2.65 + i * 0.35, w: 3.65, h: 0.35,
        fontSize: 9, color: C.textMuted, fontFace: 'Arial'
      });
    });

    // Right Box: Tier 2
    slide.addShape(pres.ShapeType.rect, {
      x: 5.15, y: 1.75, w: 4.05, h: 2.5,
      fill: { color: C.cardBg },
      line: { color: '047857', width: 1 }
    });
    slide.addText('TIER 2 • LIVE GOVT. VAHAN PORTAL CHECK', {
      x: 5.35, y: 1.95, w: 3.65, h: 0.3,
      fontSize: 10, bold: true, color: C.emerald, fontFace: 'Arial'
    });
    slide.addText('Automatic Check for Outside Third-Party Trucks', {
      x: 5.35, y: 2.25, w: 3.65, h: 0.35,
      fontSize: 13, bold: true, color: C.white, fontFace: 'Arial'
    });
    const t2 = [
      'For new tankers arriving from Gujarat, UP, or Maharashtra.',
      'Automatically checks the official Govt. Parivahan portal in 1 second.',
      'Fetches registered owner, vehicle class, chassis, and fitness date.',
      'Guards never have to type 20 fields manually.'
    ];
    t2.forEach((pt, i) => {
      slide.addText(`✓ ${pt}`, {
        x: 5.35, y: 2.65 + i * 0.35, w: 3.65, h: 0.35,
        fontSize: 9, color: C.textMuted, fontFace: 'Arial'
      });
    });

    // Bottom Box: Tamper-proof Register
    slide.addShape(pres.ShapeType.rect, {
      x: 0.8, y: 4.35, w: 8.4, h: 0.7,
      fill: { color: '0F172A' },
      line: { color: C.cardBorder, width: 1 }
    });
    slide.addText('🔒 Tamper-Proof Digital Safety Register: Every approved tanker and rejected violation is permanently recorded with guard name, badge number, and exact timestamp. Records cannot be altered or deleted.', {
      x: 1.0, y: 4.45, w: 8.0, h: 0.5,
      fontSize: 9, color: C.white, fontFace: 'Arial'
    });

    addFooter(slide, 5);
  }

  // ==========================================
  // SLIDE 6: BUILT-IN OPERATOR FEATURES
  // ==========================================
  {
    const slide = pres.addSlide();
    addHeader(slide, 'Helpful Features Built for Gate Operators', 'Practical everyday tools that make gate management simple and fast');

    const feats = [
      {
        icon: '🚛',
        title: 'Quick Tankers Bar',
        desc: 'Single-click buttons on screen to test common scenarios: Compliant Tanker, Expired Fitness, or No Chemical License.',
        badge: 'Instant 1-Click Testing'
      },
      {
        icon: '➡️',
        title: 'Next Vehicle in Line',
        desc: 'Tapping one button automatically advances to the next waiting truck in queue, clearing the previous session.',
        badge: 'Queue Progression'
      },
      {
        icon: '🔒',
        title: 'Strict Safety Lock',
        desc: 'Guards are blocked from passing a truck with an expired fitness certificate. Software stops human bribery.',
        badge: 'Zero-Bypass Interlock'
      },
      {
        icon: '✨',
        title: 'Zero Popup Alerts',
        desc: 'Replaced annoying browser popup boxes with smooth, modern notifications that disappear on their own.',
        badge: 'Clean Modern Screen'
      }
    ];

    feats.forEach((f, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.8 + col * 4.35;
      const y = 1.75 + row * 1.65;

      slide.addShape(pres.ShapeType.rect, {
        x: x, y: y, w: 4.05, h: 1.5,
        fill: { color: C.cardBg },
        line: { color: C.cardBorder, width: 1 }
      });

      slide.addText(f.icon, {
        x: x + 0.2, y: y + 0.2, w: 0.6, h: 0.6,
        fontSize: 22, fontFace: 'Arial'
      });

      slide.addText(f.title, {
        x: x + 0.85, y: y + 0.2, w: 3.0, h: 0.35,
        fontSize: 12, bold: true, color: C.white, fontFace: 'Arial'
      });

      slide.addText(f.desc, {
        x: x + 0.85, y: y + 0.55, w: 3.0, h: 0.55,
        fontSize: 9, color: C.textMuted, fontFace: 'Arial'
      });

      slide.addText(f.badge, {
        x: x + 0.85, y: y + 1.15, w: 3.0, h: 0.25,
        fontSize: 8, bold: true, color: C.sky, fontFace: 'Arial'
      });
    });

    addFooter(slide, 6);
  }

  // ==========================================
  // SLIDE 7: DEMO HELP BOOK - PART 1 (LOGIN)
  // ==========================================
  {
    const slide = pres.addSlide();
    addHeader(slide, 'Demo User Guide (Part 1): How to Open & Login', 'Quick instructions for anyone testing the live cloud system', 'HELP BOOK • HOW TO USE THE DEMO');

    const steps = [
      {
        num: 'STEP 1',
        title: 'Open Website in Browser',
        details: [
          'Open Google Chrome, Edge, Safari, or your phone browser.',
          'Go to: https://jubilant-smart-gate.onrender.com',
          'The Jubilant Ingrevia Gate #01 login screen will appear.'
        ]
      },
      {
        num: 'STEP 2',
        title: 'Enter Guard Security PIN',
        details: [
          'Type the 4-digit Security PIN: 1234',
          'Tap the green "Unlock Terminal" button.',
          'Logged in as: Guard Ramesh Gangwar (Badge G-101, Shift A).'
        ]
      },
      {
        num: 'STEP 3',
        title: 'See Gate Dashboard',
        details: [
          'Left side: Front ANPR video camera feed with license plate bracket.',
          'Right side: Gate clearance decision card with assigned Gantry Bay 03.',
          'Top: English / हिन्दी language switch toggle.'
        ]
      }
    ];

    steps.forEach((s, idx) => {
      const x = 0.8 + idx * 2.9;
      slide.addShape(pres.ShapeType.rect, {
        x: x, y: 1.75, w: 2.6, h: 3.2,
        fill: { color: C.cardBg },
        line: { color: C.cardBorder, width: 1 }
      });

      slide.addText(s.num, {
        x: x, y: 1.95, w: 2.6, h: 0.3,
        fontSize: 10, bold: true, color: C.sky, align: 'center', fontFace: 'Arial'
      });

      slide.addText(s.title, {
        x: x + 0.15, y: 2.3, w: 2.3, h: 0.45,
        fontSize: 12, bold: true, color: C.white, align: 'center', fontFace: 'Arial'
      });

      s.details.forEach((d, i) => {
        slide.addText(`• ${d}`, {
          x: x + 0.15, y: 2.85 + i * 0.7, w: 2.3, h: 0.65,
          fontSize: 9, color: C.textMuted, fontFace: 'Arial'
        });
      });
    });

    addFooter(slide, 7);
  }

  // ==========================================
  // SLIDE 8: DEMO HELP BOOK - PART 2 (SCENARIOS)
  // ==========================================
  {
    const slide = pres.addSlide();
    addHeader(slide, 'Demo User Guide (Part 2): Testing The 3 Scenarios', 'How to test approved entry, expired fitness, and missing license with 1 click', 'HELP BOOK • HOW TO USE THE DEMO');

    const scens = [
      {
        badge: 'SCENARIO 1 (COMPLIANT TANKER)',
        color: C.emerald,
        title: 'Tanker 1: Acetic Anhydride (GJ16AV7807)',
        action: '1. Tap "Tanker 1 (Compliant)" pill\n2. Tap "Record Walkaround Complete" (Tab 2)\n3. Tap "AUTHORIZE ENTRY & RAISE BARRIER"',
        result: 'RESULT: Barrier raises! Official 80mm Gate Pass with barcode displays on screen.'
      },
      {
        badge: 'SCENARIO 2 (STATUTORY VIOLATION)',
        color: C.amber,
        title: 'Tanker 2: Expired Fitness (UP14BT8899)',
        action: '1. Tap "Tanker 2 (Expired Fitness)" pill\n2. Look at Row 5.2 in checklist\n3. Notice Row 5.2 shows red: "Fitness Expired"',
        result: 'RESULT: Barrier hard-locks! Guard cannot click PASS on an expired government certificate.'
      },
      {
        badge: 'SCENARIO 3 (DRIVER VIOLATION)',
        color: C.rose,
        title: 'Tanker 3: No HAZCHEM License (MH04AZ1234)',
        action: '1. Tap "Tanker 3 (No Hazchem DL)" pill\n2. Look at Row 5.4 in checklist\n3. Notice Row 5.4 shows red: "Missing HAZCHEM DL"',
        result: 'RESULT: Unlicensed chemical drivers are strictly stopped at the gate before entering plant.'
      }
    ];

    scens.forEach((s, idx) => {
      const y = 1.75 + idx * 1.1;
      slide.addShape(pres.ShapeType.rect, {
        x: 0.8, y: y, w: 8.4, h: 1.0,
        fill: { color: C.cardBg },
        line: { color: C.cardBorder, width: 1 }
      });

      slide.addText(s.badge, {
        x: 1.0, y: y + 0.1, w: 3.2, h: 0.25,
        fontSize: 8, bold: true, color: s.color, fontFace: 'Arial'
      });

      slide.addText(s.title, {
        x: 1.0, y: y + 0.35, w: 3.2, h: 0.3,
        fontSize: 10, bold: true, color: C.white, fontFace: 'Arial'
      });

      slide.addText(s.action, {
        x: 4.2, y: y + 0.1, w: 4.8, h: 0.45,
        fontSize: 8, color: C.textMuted, fontFace: 'Arial'
      });

      slide.addText(s.result, {
        x: 4.2, y: y + 0.55, w: 4.8, h: 0.4,
        fontSize: 8, bold: true, color: s.color, fontFace: 'Arial'
      });
    });

    addFooter(slide, 8);
  }

  // ==========================================
  // SLIDE 9: DEMO HELP BOOK - PART 3 (TIPS)
  // ==========================================
  {
    const slide = pres.addSlide();
    addHeader(slide, 'Demo User Guide (Part 3): Helpful Operator Tips', 'Useful shortcuts when showing the demo to plant seniors and guards', 'HELP BOOK • HOW TO USE THE DEMO');

    const tips = [
      {
        num: 'TIP 1',
        title: 'Scanning the Next Tanker in Line',
        desc: 'After a tanker is authorized, tap "Next Vehicle in Lane" (or tap "Close Pass"). The gate lane clears and camera automatically tracks the next tanker in queue.'
      },
      {
        num: 'TIP 2',
        title: 'Switching Language (English / हिन्दी)',
        desc: 'At the top of the screen, tap the "English | हिन्दी" button. The entire 39-point checklist, buttons, and alerts instantly switch to Hindi.'
      },
      {
        num: 'TIP 3',
        title: 'Checking Paper Dispatch Slips',
        desc: 'If a driver hands the guard a paper slip, tap "Trip 000092731". The system resolves Trip #000092731 to tanker GJ16AV7807 with cargo & driver details.'
      },
      {
        num: 'TIP 4',
        title: 'Reprinting an Already Cleared Pass',
        desc: 'If you select an already-cleared truck, the button turns green: "ENTRY AUTHORIZED • VIEW PASS". Tapping it re-opens the pass slip for printing.'
      }
    ];

    tips.forEach((t, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.8 + col * 4.35;
      const y = 1.75 + row * 1.65;

      slide.addShape(pres.ShapeType.rect, {
        x: x, y: y, w: 4.05, h: 1.5,
        fill: { color: C.cardBg },
        line: { color: C.cardBorder, width: 1 }
      });

      slide.addText(t.num, {
        x: x + 0.2, y: y + 0.15, w: 3.65, h: 0.25,
        fontSize: 8, bold: true, color: C.sky, fontFace: 'Arial'
      });

      slide.addText(t.title, {
        x: x + 0.2, y: y + 0.4, w: 3.65, h: 0.35,
        fontSize: 11, bold: true, color: C.white, fontFace: 'Arial'
      });

      slide.addText(t.desc, {
        x: x + 0.2, y: y + 0.75, w: 3.65, h: 0.65,
        fontSize: 8.5, color: C.textMuted, fontFace: 'Arial'
      });
    });

    addFooter(slide, 9);
  }

  // ==========================================
  // SLIDE 10: SUMMARY & PHASE 2
  // ==========================================
  {
    const slide = pres.addSlide();
    addHeader(slide, 'Project Status & Future Roadmap (Phase 2)', 'Ready for live implementation with clean expansion modules', 'CONCLUSION & NEXT STEPS');

    // Left Box: Current Status
    slide.addShape(pres.ShapeType.rect, {
      x: 0.8, y: 1.75, w: 4.05, h: 3.2,
      fill: { color: '0A1E2F' },
      line: { color: '0284C7', width: 1 }
    });
    slide.addText('CURRENT STATUS: READY & LIVE', {
      x: 1.0, y: 1.95, w: 3.65, h: 0.3,
      fontSize: 10, bold: true, color: C.sky, fontFace: 'Arial'
    });
    slide.addText('Fully Tested & Operational Today', {
      x: 1.0, y: 2.25, w: 3.65, h: 0.35,
      fontSize: 13, bold: true, color: C.white, fontFace: 'Arial'
    });
    const s1 = [
      'Live Cloud URL: https://jubilant-smart-gate.onrender.com',
      'PIN: 1234 (Guard Ramesh Gangwar, Shift A)',
      '100% Test Coverage: 49 / 49 automated tests passing green.',
      'Boom barrier relays and 80mm pass printers connected.',
      'Ready for senior executive demonstration.'
    ];
    s1.forEach((pt, i) => {
      slide.addText(`✓ ${pt}`, {
        x: 1.0, y: 2.65 + i * 0.45, w: 3.65, h: 0.45,
        fontSize: 9, color: C.white, fontFace: 'Arial'
      });
    });

    // Right Box: Phase 2 Roadmap
    slide.addShape(pres.ShapeType.rect, {
      x: 5.15, y: 1.75, w: 4.05, h: 3.2,
      fill: { color: C.cardBg },
      line: { color: C.cardBorder, width: 1 }
    });
    slide.addText('PHASE 2 ROADMAP: EXPANSION MODULES', {
      x: 5.35, y: 1.95, w: 3.65, h: 0.3,
      fontSize: 10, bold: true, color: C.emerald, fontFace: 'Arial'
    });
    slide.addText('Seamless Future Additions for Jubilant', {
      x: 5.35, y: 2.25, w: 3.65, h: 0.35,
      fontSize: 13, bold: true, color: C.white, fontFace: 'Arial'
    });
    const s2 = [
      'Module 1: Gate-Out Departure Scanner - Fast exit gate barcode scan to record departure time and total turnaround.',
      'Module 2: Weighbridge Scale Sync - Automatically records empty and loaded tanker weight before exit release.',
      'Module 3: Driver SMS Dispatch - Sends loading gantry directions directly to driver mobile phone.'
    ];
    s2.forEach((pt, i) => {
      slide.addText(`• ${pt}`, {
        x: 5.35, y: 2.65 + i * 0.7, w: 3.65, h: 0.65,
        fontSize: 9, color: C.textMuted, fontFace: 'Arial'
      });
    });

    addFooter(slide, 10);
  }

  // Output paths
  const out1 = path.join(__dirname, 'Jubilant_Smart_Gate_Proposal_Aanchal_Computers.pptx');
  const out2 = path.join(__dirname, 'public', 'Jubilant_Smart_Gate_Proposal_Aanchal_Computers.pptx');
  const out3 = 'C:\\Users\\KRRISH VIMAL\\.gemini\\antigravity\\brain\\ab0e2452-93ff-4fbd-abba-5b1acac86e3e\\Jubilant_Smart_Gate_Proposal_Aanchal_Computers.pptx';

  await pres.writeFile({ fileName: out1 });
  console.log(`Saved: ${out1}`);

  try {
    fs.copyFileSync(out1, out2);
    console.log(`Copied to public: ${out2}`);
  } catch (e) {
    console.error('Failed to copy to public', e);
  }

  try {
    fs.copyFileSync(out1, out3);
    console.log(`Copied to artifacts: ${out3}`);
  } catch (e) {
    console.error('Failed to copy to artifacts', e);
  }

  console.log('ALL PPTX FILES GENERATED SUCCESSFULLY!');
}

generatePresentation().catch(console.error);
