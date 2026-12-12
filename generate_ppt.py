import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE

def create_revoice_presentation():
    prs = Presentation()
    # Set slide dimensions to Widescreen (16:9)
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)

    # Color Palette Definitions
    DARK_BG = RGBColor(7, 9, 19)        # #070913 (Dark Navy)
    CARD_BG = RGBColor(15, 23, 42)      # #0F172A (Slate 900)
    CYAN_ACCENT = RGBColor(6, 182, 212)  # #06B6D4 (Cyan 500)
    PURPLE_ACCENT = RGBColor(139, 92, 246) # #8B5CF6 (Purple 500)
    EMERALD_ACCENT = RGBColor(16, 185, 129) # #10B981 (Emerald 500)
    TEXT_LIGHT = RGBColor(226, 232, 240) # #E2E8F0 (Slate 200)
    TEXT_MUTED = RGBColor(148, 163, 184) # #94A3B8 (Slate 400)
    TEXT_GOLD = RGBColor(245, 158, 11)   # #F59E0B (Amber 500)

    blank_layout = prs.slide_layouts[6] # Blank slide layout

    slides_data = [
        {
            "badge": "EXECUTIVE OVERVIEW & CLINICAL RATIONALE",
            "title": "Revoice: Autonomous EOG Assistive Platform for Locked-in Syndrome",
            "boxes": [
                {
                    "title": "Clinical Problem & Disease Context",
                    "accent": CYAN_ACCENT,
                    "bullets": [
                        "Locked-in Syndrome (LIS) leaves patients with total motor paralysis (ALS, brainstem stroke, TBI) while retaining intact cognition & awareness.",
                        "Existing Eye-Tracking & EEG systems are prohibitively expensive ($3000-$10,000), sensitive to illumination, require bulky caps/gels, and fatigue patients.",
                        "Urgent demand for non-invasive, low-cost, ultra-reliable bio-potential assistive communication."
                    ]
                },
                {
                    "title": "Core System Novelty & Biosignal Rationale",
                    "accent": PURPLE_ACCENT,
                    "bullets": [
                        "Leverages Electrooculography (EOG) based on corneal-retinal standing dipole potential (20-200 µV micro-voltage shifts).",
                        "Dual-channel acquisition (CH0: Horizontal Saccades, CH1: Vertical Blinks) with sub-second temporal resolution.",
                        "Zero-Accidental-Trigger Protocol: Single blinks safely suppressed; Double Blink switches sections; Triple Blink confirms selections."
                    ]
                }
            ]
        },
        {
            "badge": "BIOSIGNAL ENGINEERING & ALGORITHMIC DESIGN",
            "title": "EOG Signal Physics & 1D CNN Deep Learning Architecture",
            "boxes": [
                {
                    "title": "Signal Processing & Noise Mitigation",
                    "accent": CYAN_ACCENT,
                    "bullets": [
                        "Corneal-retinal dipole generates positive potential toward cornea. Eye movement alters scalp electrode potential.",
                        "Hardware low-pass exponential smoothing (alpha = 0.12) @ 500 Hz sampling rate; dynamic baseline drift subtraction.",
                        "Traditional microvolt thresholds break under skin impedance & sweat; solved via temporal morphology learning."
                    ]
                },
                {
                    "title": "1D Convolutional Neural Network Engine",
                    "accent": EMERALD_ACCENT,
                    "bullets": [
                        "3-Layer 1D CNN: Conv1D(16) -> MaxPool -> Conv1D(32) -> MaxPool -> Conv1D(64) -> AdaptiveAvgPool -> Softmax.",
                        "Learns temporal waveform shapes across 200-sample windows (1.0 sec @ 200 Hz).",
                        "Ultra-lightweight footprint: ~31,000 parameters, 125 KB ONNX export, <4 ms CPU inference latency for real-time edge execution."
                    ]
                }
            ]
        },
        {
            "badge": "FULL-STACK HARDWARE & PLATFORM IMPLEMENTATION",
            "title": "Hardware Bridge, Web Microservices & Interactive Modules",
            "boxes": [
                {
                    "title": "Hardware & Firmware Infrastructure",
                    "accent": PURPLE_ACCENT,
                    "bullets": [
                        "Upside Down Labs BioAmp NPG Lite paired with ESP32-C6 / ESP32-C3 microcontroller.",
                        "Dual BLE 5.0 Notify characteristic stream & Web Serial API integration for low-latency browser pairing.",
                        "On-board RGB NeoPixel visual feedback indicator and multi-stage blink debounce timers."
                    ]
                },
                {
                    "title": "Full-Stack Web Platform Architecture",
                    "accent": CYAN_ACCENT,
                    "bullets": [
                        "Frontend: React 18 + TypeScript + Vite + Tailwind CSS offering 3 modules: Daily Needs, Virtual T9 Keyboard, & Games.",
                        "Backend: Node.js Express REST API + Socket.IO WebSockets for real-time caregiver remote HUD telemetry.",
                        "Data Persistence: MongoDB tier with LocalStorage fallback & in-UI live dataset collector + synthetic waveform generator."
                    ]
                }
            ]
        },
        {
            "badge": "EXPERIMENTAL VALIDATION & SUSTAINABILITY",
            "title": "Model Performance Benchmarking & Global SDG Alignment",
            "boxes": [
                {
                    "title": "Empirical Results & Classifier Benchmarking",
                    "accent": EMERALD_ACCENT,
                    "bullets": [
                        "Achieved 98.4% overall validation accuracy across 5 gesture classes (Look Left, Look Right, Double Blink, Triple Blink, Rest).",
                        "Precision & Recall > 97.5% per gesture class; 100% false-positive rejection of involuntary single blinks.",
                        "Sub-15ms end-to-end latency from bio-potential muscle twitch to Web Speech API text-to-speech audio output."
                    ]
                },
                {
                    "title": "Environmental Sustainability & SDG Impact",
                    "accent": TEXT_GOLD,
                    "bullets": [
                        "SDG 3 (Good Health & Well-Being): Restores voice, autonomy, and psychological dignity to non-verbal paralyzed patients.",
                        "SDG 9 & 10 (Industry Innovation & Reduced Inequalities): Lowers barrier to assistive tech by 98% compared to proprietary systems.",
                        "Eco-Friendly Engineering: Low-power ESP32 (<1.2W power draw), recyclable Ag/AgCl electrodes, zero hazardous waste."
                    ]
                }
            ]
        },
        {
            "badge": "CLINICAL SAFETY, GOVERNANCE & ECONOMICS",
            "title": "Failsafe Engineering, Patient Ethics & Cost Management",
            "boxes": [
                {
                    "title": "Safety Standards, Ethics & Privacy",
                    "accent": PURPLE_ACCENT,
                    "bullets": [
                        "Galvanic hardware isolation and non-invasive surface electrodes ensure 100% electrical patient safety.",
                        "Multi-stage selection confirmation prevents unintended emergency alerts or medical requests.",
                        "HIPAA & GDPR Compliant: Encrypted MongoDB telemetry logs, local-first offline storage option, strict data confidentiality."
                    ]
                },
                {
                    "title": "Cost Efficiency & Resource Optimization",
                    "accent": CYAN_ACCENT,
                    "bullets": [
                        "Total Bill of Materials (BOM) under $40 (ESP32-C6 + BioAmp NPG + Electrodes + Case), vs $3,000+ commercial alternatives.",
                        "Modular component architecture enables rapid deployment in low-resource hospitals and home care settings.",
                        "Agile project management lifecycle: iterative sprint planning, continuous integration, and test-driven validation."
                    ]
                }
            ]
        },
        {
            "badge": "TEAM EXECUTION, DOCUMENTATION & INTELLECTUAL PROPERTY",
            "title": "Interdisciplinary Collaboration, Copyrights & Publication Roadmap",
            "boxes": [
                {
                    "title": "Interdisciplinary Teamwork & Documentation",
                    "accent": CYAN_ACCENT,
                    "bullets": [
                        "Cross-functional domain matrix: Biomedical Signal Processing, Embedded Firmware, Edge AI, and Web Engineering.",
                        "Comprehensive documentation suite: Formal Module 2 specifications, API schemas, hardware pinouts, and setup guides.",
                        "Seamless team communication via Git version control, structured issue tracking, and weekly design reviews."
                    ]
                },
                {
                    "title": "Intellectual Property & Dissemination Roadmap",
                    "accent": EMERALD_ACCENT,
                    "bullets": [
                        "Software Copyright filing structure covering the 1D CNN EOG gesture engine & Revoice web platform UI.",
                        "Targeted publication: Manuscript structured for Scopus-indexed IEEE Transactions / Elsevier Biomedical Signal Processing.",
                        "Open-access community contribution plan to advance low-cost global assistive bio-technology."
                    ]
                }
            ]
        }
    ]

    for data in slides_data:
        slide = prs.slides.add_slide(blank_layout)

        # Background fill (Dark Navy)
        bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, prs.slide_height)
        bg.fill.solid()
        bg.fill.fore_color.rgb = DARK_BG
        bg.line.fill.background()

        # Slide Top Header: Badge + Title
        header_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(11.7), Inches(1.2))
        tf = header_box.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0

        p_badge = tf.paragraphs[0]
        p_badge.text = data["badge"]
        p_badge.font.size = Pt(11)
        p_badge.font.bold = True
        p_badge.font.color.rgb = CYAN_ACCENT
        p_badge.space_after = Pt(4)

        p_title = tf.add_paragraph()
        p_title.text = data["title"]
        p_title.font.size = Pt(22)
        p_title.font.bold = True
        p_title.font.color.rgb = TEXT_LIGHT

        # Render 2 Cards side-by-side
        box_width = Inches(5.6)
        box_height = Inches(5.1)
        top_pos = Inches(1.7)

        for idx, bdata in enumerate(data["boxes"]):
            left_pos = Inches(0.8 + idx * 6.1)

            # Card Container Box
            card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left_pos, top_pos, box_width, box_height)
            card.fill.solid()
            card.fill.fore_color.rgb = CARD_BG
            card.line.color.rgb = bdata["accent"]
            card.line.width = Pt(1.5)

            # Card Content Text
            tb = slide.shapes.add_textbox(left_pos + Inches(0.3), top_pos + Inches(0.3), box_width - Inches(0.6), box_height - Inches(0.6))
            ctf = tb.text_frame
            ctf.word_wrap = True
            ctf.margin_left = ctf.margin_top = ctf.margin_right = ctf.margin_bottom = 0

            p_box_title = ctf.paragraphs[0]
            p_box_title.text = bdata["title"]
            p_box_title.font.size = Pt(16)
            p_box_title.font.bold = True
            p_box_title.font.color.rgb = bdata["accent"]
            p_box_title.space_after = Pt(14)

            for bullet in bdata["bullets"]:
                bp = ctf.add_paragraph()
                bp.text = "•  " + bullet
                bp.font.size = Pt(12)
                bp.font.color.rgb = TEXT_LIGHT
                bp.space_after = Pt(10)

    output_path = "Revoice_Project_Presentation.pptx"
    prs.save(output_path)
    print(f"[SUCCESS] Successfully generated presentation at: {os.path.abspath(output_path)}")

if __name__ == "__main__":
    create_revoice_presentation()
