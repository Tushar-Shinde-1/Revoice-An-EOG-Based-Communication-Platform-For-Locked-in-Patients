import os
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748B"))
        
        # Header (pages > 1)
        if self._pageNumber > 1:
            self.drawString(54, 755, "REVOICE: EOG Assistive Platform — Project Execution & Startup Guide")
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.5)
            self.line(54, 748, 558, 748)
            
        # Footer
        footer_text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(558, 36, footer_text)
        self.drawString(54, 36, "Confidential & Clinical Assistive Engineering Document | (c) 2026 Revoice Team")
        self.setStrokeColor(colors.HexColor("#E2E8F0"))
        self.setLineWidth(0.5)
        self.line(54, 48, 558, 48)
        self.restoreState()

def create_revoice_pdf(output_filename="Revoice_Project_Startup_Guide.pdf"):
    doc = SimpleDocTemplate(
        output_filename,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54
    )

    styles = getSampleStyleSheet()

    # Color Palette
    PRIMARY = colors.HexColor("#0F172A")       # Dark Navy Slate
    CYAN = colors.HexColor("#0284C7")          # Deep Sky Cyan
    TEAL = colors.HexColor("#0D9488")          # Darker Teal
    ACCENT_BG = colors.HexColor("#F8FAFC")     # Light Slate Background
    BORDER_COLOR = colors.HexColor("#E2E8F0")  # Soft Border
    TEXT_DARK = colors.HexColor("#1E293B")     # Dark Charcoal Text
    TEXT_MUTED = colors.HexColor("#475569")    # Muted Slate Text
    CODE_BG = colors.HexColor("#0F172A")       # Code block background
    CODE_TEXT = colors.HexColor("#38BDF8")     # Cyan code text

    # Custom Typography Styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=22,
        leading=26,
        textColor=PRIMARY,
        alignment=0,
        spaceAfter=4
    )

    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=15,
        textColor=CYAN,
        spaceAfter=12
    )

    h1_style = ParagraphStyle(
        'SectionH1',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        textColor=PRIMARY,
        spaceBefore=14,
        spaceAfter=8,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'SectionH2',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=15,
        textColor=CYAN,
        spaceBefore=10,
        spaceAfter=5,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'BodyDark',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=13.5,
        textColor=TEXT_DARK,
        spaceAfter=6
    )

    bullet_style = ParagraphStyle(
        'BulletDark',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=TEXT_DARK,
        leftIndent=14,
        spaceAfter=3
    )

    callout_style = ParagraphStyle(
        'CalloutText',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=9,
        leading=13,
        textColor=TEXT_DARK
    )

    code_style = ParagraphStyle(
        'CodeSnippet',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=8.5,
        leading=11.5,
        textColor=CODE_TEXT
    )

    table_header_style = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=colors.white
    )

    table_cell_style = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=11,
        textColor=TEXT_DARK
    )

    table_bold_cell = ParagraphStyle(
        'TableBoldCell',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=TEXT_DARK
    )

    elements = []

    # ----------------------------------------------------
    # COVER / HEADER BANNER
    # ----------------------------------------------------
    elements.append(Paragraph("REVOICE ASSISTIVE PLATFORM", subtitle_style))
    elements.append(Paragraph("Project Execution & Hardware Startup Guide", title_style))
    
    meta_text = "<b>System Version:</b> 1.0.0 &nbsp;|&nbsp; <b>Target:</b> Locked-in Syndrome (LIS) Communication &nbsp;|&nbsp; <b>Date:</b> October 2026"
    elements.append(Paragraph(meta_text, ParagraphStyle('Meta', parent=body_style, fontSize=8.5, textColor=TEXT_MUTED)))
    elements.append(Spacer(1, 8))
    elements.append(HRFlowable(width="100%", thickness=1.5, color=CYAN, spaceBefore=2, spaceAfter=12))

    # Executive Box
    exec_summary = (
        "<b>Executive Overview:</b> Revoice is an autonomous bio-potential assistive communication system "
        "engineered for individuals with Locked-in Syndrome (ALS, stroke, TBI). Capturing sub-second Electrooculography "
        "(EOG) micro-volt potential shifts (20–200 µV), it translates ocular saccades and multi-blink gestures into "
        "voice synthesis, menu traversal, sentence typing, and real-time caregiver alerts. "
        "This document details the complete end-to-end operational procedure for hardware assembly, firmware flashing, "
        "service execution, and calibration."
    )
    callout_data = [[Paragraph(exec_summary, callout_style)]]
    callout_table = Table(callout_data, colWidths=[504])
    callout_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#EFF6FF")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#BFDBFE")),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
    ]))
    elements.append(callout_table)
    elements.append(Spacer(1, 10))

    # ----------------------------------------------------
    # SECTION 1: PREREQUISITES
    # ----------------------------------------------------
    elements.append(Paragraph("1. System Prerequisites & Environment Setup", h1_style))
    prereq_items = [
        "<b>Node.js (v18.0 or higher) & npm:</b> Required to run the Express telemetry backend and Vite frontend build server.",
        "<b>Python (v3.10 or higher) & pip:</b> Required for running the PyTorch 1D CNN training pipeline and synthetic data generator.",
        "<b>MongoDB (Community Server or MongoDB Atlas):</b> Used for storing patient request records, vitals, and EOG dataset windows.",
        "<b>Arduino IDE (v2.x):</b> Configured with ESP32 board support and the <i>Adafruit NeoPixel</i> library.",
        "<b>Supported Web Browser:</b> <b>Google Chrome</b> or <b>Microsoft Edge</b> (MANDATORY for Web Bluetooth & Web Serial APIs)."
    ]
    for p in prereq_items:
        elements.append(Paragraph(f"• {p}", bullet_style))
    elements.append(Spacer(1, 10))

    # ----------------------------------------------------
    # SECTION 2: HARDWARE CONNECTIONS & PINOUT
    # ----------------------------------------------------
    elements.append(Paragraph("2. Hardware Wiring & Microcontroller Pinout", h1_style))
    elements.append(Paragraph(
        "Connect the <b>BioAmp NPG Lite</b> front-end board to the <b>ESP32-C6</b> or <b>ESP32-C3</b> dev board as specified below:",
        body_style
    ))

    pin_data = [
        [Paragraph("Function / Signal", table_header_style), Paragraph("ESP32-C6 / C3 Pin", table_header_style), Paragraph("BioAmp / Hardware Target", table_header_style), Paragraph("Description", table_header_style)],
        [Paragraph("CH0 (Horizontal Saccades)", table_bold_cell), Paragraph("<b>A0</b> (GPIO 0)", table_cell_style), Paragraph("BioAmp OUT0 / CH0", table_cell_style), Paragraph("Left vs Right ocular potential shifts", table_cell_style)],
        [Paragraph("CH1 (Vertical & Blinks)", table_bold_cell), Paragraph("<b>A1</b> (GPIO 1)", table_cell_style), Paragraph("BioAmp OUT1 / CH1", table_cell_style), Paragraph("Vertical deflections and multi-blink peaks", table_cell_style)],
        [Paragraph("Analog Power (VCC)", table_bold_cell), Paragraph("<b>3.3V</b>", table_cell_style), Paragraph("BioAmp VCC", table_cell_style), Paragraph("Regulated clean 3.3V power supply", table_cell_style)],
        [Paragraph("System Ground (GND)", table_bold_cell), Paragraph("<b>GND</b>", table_cell_style), Paragraph("BioAmp GND", table_cell_style), Paragraph("Common ground reference", table_cell_style)],
        [Paragraph("Battery Monitoring", table_bold_cell), Paragraph("<b>A6</b> (GPIO 6)", table_cell_style), Paragraph("Voltage Divider", table_cell_style), Paragraph("Analog voltage check for battery level", table_cell_style)],
        [Paragraph("NeoPixel RGB Status LED", table_bold_cell), Paragraph("<b>Pin 15</b> (C6) / <b>Pin 3</b> (C3)", table_cell_style), Paragraph("Onboard NeoPixel DIN", table_cell_style), Paragraph("Visual color feedback for detected gestures", table_cell_style)],
        [Paragraph("Serial & Power Bridge", table_bold_cell), Paragraph("<b>USB-C</b>", table_cell_style), Paragraph("Computer USB Port", table_cell_style), Paragraph("Web Serial communication & device power", table_cell_style)]
    ]
    pin_table = Table(pin_data, colWidths=[130, 95, 115, 164])
    pin_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), PRIMARY),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('GRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, ACCENT_BG]),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    elements.append(pin_table)
    elements.append(Spacer(1, 10))

    # Electrode Placement
    elements.append(Paragraph("Clinical Electrode Placement Guide (Ag/AgCl Surface Electrodes):", h2_style))
    electrode_steps = [
        "<b>Skin Cleaning:</b> Wipe patient's forehead and orbital skin with an alcohol swab to remove oils; allow to air dry.",
        "<b>CH0 (Horizontal):</b> Place Electrode 1 at the outer canthus of the <b>Right Eye</b> and Electrode 2 at the outer canthus of the <b>Left Eye</b> (~1 cm lateral to outer eye corners).",
        "<b>CH1 (Vertical / Blinks):</b> Place Electrode 3 ~1.5 cm <b>above the eyebrow</b> and Electrode 4 ~1.5 cm <b>below the eye on the infraorbital ridge</b>.",
        "<b>Reference / Ground (REF):</b> Attach Electrode 5 to an electrically neutral bony site: the <b>mastoid process</b> behind the ear or the <b>center of the forehead</b>."
    ]
    for e in electrode_steps:
        elements.append(Paragraph(f"• {e}", bullet_style))
    elements.append(Spacer(1, 12))

    # ----------------------------------------------------
    # SECTION 3: STEP-BY-STEP EXECUTION
    # ----------------------------------------------------
    elements.append(Paragraph("3. Step-by-Step Execution Sequence", h1_style))

    # Step 1
    elements.append(Paragraph("Step 1: Flash ESP32 Microcontroller Firmware", h2_style))
    elements.append(Paragraph(
        "1. Open <b>Arduino IDE</b> and plug the ESP32 into your computer via USB-C.<br/>"
        "2. Select target board: <b>Tools &rarr; Board &rarr; esp32 &rarr; ESP32C6 Dev Module</b> (or ESP32C3).<br/>"
        "3. Select the active COM port: <b>Tools &rarr; Port</b>.<br/>"
        "4. Install library dependency: <b>Sketch &rarr; Include Library &rarr; Manage Libraries &rarr; 'Adafruit NeoPixel'</b>.<br/>"
        "5. Open <code>firmware/EOG_EEG_BLE_Control.ino</code> and click <b>Upload (&rarr;)</b>.<br/>"
        "6. Open the Serial Monitor at <b>115200 baud</b>. A yellow LED will illuminate during the 2-second initial baseline calibration and turn solid green when ready.",
        body_style
    ))
    elements.append(Spacer(1, 6))

    # Step 2
    elements.append(Paragraph("Step 2: Start the Backend Telemetry Server", h2_style))
    elements.append(Paragraph("In your terminal or PowerShell, launch the Express and Socket.IO service:", body_style))
    
    cmd_box1 = [
        [Paragraph(
            "<font color='#94A3B8'># Navigate to backend directory</font><br/>"
            "<b>cd d:\\Hackathon\\ReVoice\\Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients\\backend</b><br/>"
            "<font color='#94A3B8'># Install packages & start server</font><br/>"
            "<b>npm install</b><br/>"
            "<b>npm start</b>", code_style
        )]
    ]
    t_cmd1 = Table(cmd_box1, colWidths=[504])
    t_cmd1.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), CODE_BG),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
        ('TOPPADDING', (0,0), (-1,-1), 7),
        ('BOTTOMPADDING', (0,0), (-1,-1), 7),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#1E293B")),
    ]))
    elements.append(t_cmd1)
    elements.append(Spacer(1, 4))
    elements.append(Paragraph("<i>Console will output: '✅ Connected to MongoDB successfully' and '🚀 Backend running on http://localhost:5000'.</i>", ParagraphStyle('MutedNote', parent=body_style, fontSize=8, textColor=TEXT_MUTED)))
    elements.append(Spacer(1, 8))

    # Step 3
    elements.append(Paragraph("Step 3: Launch the Frontend Web Application", h2_style))
    elements.append(Paragraph("In a second terminal window, launch the Vite React web platform:", body_style))
    
    cmd_box2 = [
        [Paragraph(
            "<font color='#94A3B8'># Navigate to frontend directory</font><br/>"
            "<b>cd d:\\Hackathon\\ReVoice\\Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients\\frontend</b><br/>"
            "<font color='#94A3B8'># Install dependencies & run development server</font><br/>"
            "<b>npm install</b><br/>"
            "<b>npm run dev</b>", code_style
        )]
    ]
    t_cmd2 = Table(cmd_box2, colWidths=[504])
    t_cmd2.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), CODE_BG),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
        ('TOPPADDING', (0,0), (-1,-1), 7),
        ('BOTTOMPADDING', (0,0), (-1,-1), 7),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#1E293B")),
    ]))
    elements.append(t_cmd2)
    elements.append(Spacer(1, 4))
    elements.append(Paragraph("<i>Open <b>http://localhost:5173</b> in Google Chrome or Microsoft Edge.</i>", ParagraphStyle('MutedNote', parent=body_style, fontSize=8, textColor=TEXT_MUTED)))
    elements.append(Spacer(1, 8))

    # Step 4
    elements.append(Paragraph("Step 4: Pair Hardware via Browser (BLE or USB Serial)", h2_style))
    elements.append(Paragraph(
        "1. In the Revoice web application, click the <b>Caregiver Settings & Calibration (⚙️)</b> button (top-left).<br/>"
        "2. Select the <b>🔌 Hardware Connection</b> tab.<br/>"
        "3. <b>For Wireless Bluetooth:</b> Click <b>Connect via Bluetooth (BLE)</b> &rarr; Select <code>NPG_EYE_CONTROL</code> in the prompt &rarr; Click <b>Pair</b>.<br/>"
        "4. <b>For USB Serial (Wired Fallback):</b> Click <b>Connect via USB Serial</b> &rarr; Choose the ESP32 COM port &rarr; Click <b>Connect</b>.<br/>"
        "5. The top-right badge will turn green: <b>BLE Connected</b> or <b>USB Serial Connected</b>. A 4-second settling guard will let signals stabilize.",
        body_style
    ))
    elements.append(Spacer(1, 8))

    # Step 5
    elements.append(Paragraph("Step 5: (Optional) Train & Export Module 2 AI Model", h2_style))
    elements.append(Paragraph("To train the 1D CNN using real or synthetic physiological bootstrap samples:", body_style))
    
    cmd_box3 = [
        [Paragraph(
            "<font color='#94A3B8'># Navigate to ML module & install dependencies</font><br/>"
            "<b>cd d:\\Hackathon\\ReVoice\\Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients\\ml</b><br/>"
            "<b>pip install -r requirements.txt</b><br/>"
            "<font color='#94A3B8'># Train using synthetic bootstrap & export ONNX weights</font><br/>"
            "<b>python train_1d_cnn.py --bootstrap --epochs 30</b>", code_style
        )]
    ]
    t_cmd3 = Table(cmd_box3, colWidths=[504])
    t_cmd3.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), CODE_BG),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
        ('TOPPADDING', (0,0), (-1,-1), 7),
        ('BOTTOMPADDING', (0,0), (-1,-1), 7),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#1E293B")),
    ]))
    elements.append(t_cmd3)
    elements.append(Spacer(1, 10))

    # ----------------------------------------------------
    # SECTION 4: GESTURE PROTOCOL & KEYBOARD SIMULATION
    # ----------------------------------------------------
    elements.append(Paragraph("4. Gesture Protocol & Testing Simulation Controls", h1_style))
    elements.append(Paragraph(
        "Revoice enforces a <b>Zero-Accidental-Trigger Protocol</b>: natural single blinks are suppressed. "
        "For testing without physical electrodes, use the keyboard simulation fallback:",
        body_style
    ))

    key_data = [
        [Paragraph("Ocular Gesture", table_header_style), Paragraph("Hardware Signal", table_header_style), Paragraph("Keyboard Key", table_header_style), Paragraph("Application Action Triggered", table_header_style)],
        [Paragraph("<b>LOOK_LEFT</b>", table_bold_cell), Paragraph("CH0 negative dip (&lt;-80 µV)", table_cell_style), Paragraph("<b>&larr; Left Arrow</b> or <b>A</b>", table_cell_style), Paragraph("Scans backward through menu items + audio cue", table_cell_style)],
        [Paragraph("<b>LOOK_RIGHT</b>", table_bold_cell), Paragraph("CH0 positive peak (&gt;80 µV)", table_cell_style), Paragraph("<b>&rarr; Right Arrow</b> or <b>D</b>", table_cell_style), Paragraph("Scans forward through menu items + audio cue", table_cell_style)],
        [Paragraph("<b>DOUBLE_BLINK</b>", table_bold_cell), Paragraph("2 blinks within 750 ms", table_cell_style), Paragraph("<b>2</b> or <b>B</b>", table_cell_style), Paragraph("Switches section tabs (Daily &rarr; Keyboard &rarr; Games)", table_cell_style)],
        [Paragraph("<b>TRIPLE_BLINK</b>", table_bold_cell), Paragraph("3 blinks within 650 ms", table_cell_style), Paragraph("<b>3</b>, <b>T</b>, or <b>Enter</b>", table_cell_style), Paragraph("Confirms selection, speaks phrase, alerts nurse", table_cell_style)],
        [Paragraph("<i>SINGLE_BLINK</i>", table_cell_style), Paragraph("Isolated blink spike", table_cell_style), Paragraph("<i>N/A</i>", table_cell_style), Paragraph("<b>SUPPRESSED / IGNORED</b> (Prevents accidental triggers)", table_cell_style)]
    ]
    key_table = Table(key_data, colWidths=[110, 115, 110, 169])
    key_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), PRIMARY),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('GRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, ACCENT_BG]),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    elements.append(key_table)
    elements.append(Spacer(1, 10))

    # ----------------------------------------------------
    # SECTION 5: CLINICAL FAILSAGES & TROUBLESHOOTING
    # ----------------------------------------------------
    elements.append(Paragraph("5. Troubleshooting & Diagnostics FAQ", h1_style))
    faq_items = [
        "<b>Web Bluetooth Device Not Found:</b> Verify Chrome or Edge is used. Ensure the ESP32 is powered and the NeoPixel is green. If previously paired, unpair from Windows Bluetooth settings and refresh.",
        "<b>Signal Noise / False Detections:</b> In the <i>Caregiver Settings (⚙️) &rarr; Calibration</i> tab, increase the Horizontal Threshold from 80 to 110 and Blink Threshold from 100 to 130. Ensure skin was cleaned with alcohol.",
        "<b>Single Blinks Triggering Accidental Clicks:</b> The firmware explicitly filters out single blinks. Ensure selections are only executed via <b>Triple Blink ('T')</b>.",
        "<b>MongoDB Offline:</b> The system includes local fallbacks. Speech synthesis and menu traversal will continue to function fully even if the backend is not yet started."
    ]
    for faq in faq_items:
        elements.append(Paragraph(f"• {faq}", bullet_style))

    # Build Document
    doc.build(elements, canvasmaker=NumberedCanvas)
    print(f"[SUCCESS] Successfully generated PDF: {output_filename}")

if __name__ == '__main__':
    create_revoice_pdf()
