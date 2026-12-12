# Revoice: Comprehensive Code Explanation & Project Execution Guide

> **Project:** Revoice – An EOG-Based Assistive Communication Platform for Locked-in Patients  
> **Document Type:** System Code Walkthrough, Hardware Schematics, & Deployment Manual  
> **Target Audience:** Developers, Researchers, Hardware Engineers, and Clinical Reviewers  

---

## 📋 Table of Contents
1. [System Architecture Overview](#1-system-architecture-overview)
2. [Hardware Connections & Electrode Placement](#2-hardware-connections--electrode-placement)
3. [File-by-File Code Explanation](#3-file-by-file-code-explanation)
   - [Firmware & Embedded C++ Sketches](#31-firmware--embedded-c-sketches)
   - [Machine Learning & AI Core (Module 2)](#32-machine-learning--ai-core-module-2)
   - [Backend API & Telemetry Server](#33-backend-api--telemetry-server)
   - [Frontend Assistive Web Platform](#34-frontend-assistive-web-platform)
   - [Auxiliary Scripts](#35-auxiliary-scripts)
4. [Step-by-Step Project Execution Guide](#4-step-by-step-project-execution-guide)
   - [Prerequisites & Environment Setup](#prerequisites--environment-setup)
   - [Step 1: Flashing Microcontroller Firmware](#step-1-flashing-microcontroller-firmware)
   - [Step 2: Starting the Backend Server](#step-2-starting-the-backend-server)
   - [Step 3: Launching the Frontend Web Application](#step-3-launching-the-frontend-web-application)
   - [Step 4: Pairing Hardware via Browser (BLE / Web Serial)](#step-4-pairing-hardware-via-browser-ble--web-serial)
   - [Step 5: Training & Exporting the 1D CNN AI Model](#step-5-training--exporting-the-1d-cnn-ai-model)
5. [Testing & Keyboard Simulation Mode](#5-testing--keyboard-simulation-mode)
6. [Troubleshooting & FAQs](#6-troubleshooting--faqs)

---

## 1. System Architecture Overview

Revoice bridges biological eye movements to assistive communication through 5 distinct operational stages:

```
[ Ag/AgCl Surface Electrodes ]
               │
               ▼ (Microvolt Standing Dipole Potential: 20-200 µV)
[ BioAmp NPG Lite Biosensing Front-End ]
               │
               ▼ (Dual-Channel Analog: CH0 Horiz, CH1 Vert)
[ ESP32-C6 / ESP32-C3 Firmware ] ── (500 Hz Sampling, Low-pass Filter, Peak Logic)
               │
      ┌────────┴──────────────────────────┐
      ▼                                   ▼
[ BLE 5.0 GATT Notify ]           [ Web Serial USB-C ]
      │                                   │
      └────────┬──────────────────────────┘
               ▼
[ Frontend eyeInputManager (Browser) ]
               │
               ├─► [ 1D CNN AI Classifier (Module 2) ] ── (5-class inference)
               │
               ▼
[ Assistive Web UI (React 19 + TypeScript) ]
   ├── 1. Daily Communication Grid (Needs, Urgencies)
   ├── 2. Virtual T9 Keyboard & Phrase Builder
   └── 3. Accessible Rehabilitation Games
               │
               ├─► Web Speech API (Text-to-Speech) & Web Audio (Earcons)
               │
               ▼
[ Backend Telemetry & Caregiver HUD (Node.js + Socket.IO + MongoDB) ]
```

---

## 2. Hardware Connections & Electrode Placement

### 2.1. Microcontroller Pin Mapping (`ESP32-C6` / `ESP32-C3`)

| Component / Function | Microcontroller Pin | Signal Description |
| :--- | :--- | :--- |
| **Horizontal Channel (CH0)** | `A0` (GPIO 0) | Measures Left/Right ocular saccades |
| **Vertical Channel (CH1)** | `A1` (GPIO 1) | Measures Vertical deflections & multi-blinks |
| **Battery Voltage Monitor** | `A6` (GPIO 6) | Analog voltage divider for battery percentage |
| **Addressable RGB LED (NeoPixel)** | `Pin 15` (C6) / `Pin 3` (C3) | Visual status & gesture feedback indicator |
| **Built-in Status LED** | `Pin 7` (C6) / `Pin 6` (C3) | Heartbeat / BLE connection indicator |
| **Sensor VCC Power** | `3.3V` | Regulated DC power to BioAmp board |
| **Ground Reference** | `GND` | Common ground reference |

---

### 2.2. Wiring Diagram

```
 BioAmp NPG Lite                     ESP32-C6 / ESP32-C3
┌─────────────────┐                 ┌──────────────────┐
│             VCC ├─────────────────┤ 3.3V             │
│             GND ├─────────────────┤ GND              │
│       OUT0(CH0) ├─────────────────┤ A0 (GPIO 0)      │  (Horizontal Saccades)
│       OUT1(CH1) ├─────────────────┤ A1 (GPIO 1)      │  (Vertical & Blinks)
└─────────────────┘                 │                  │
                                    │ Pin 15 / Pin 3   ├──► NeoPixel Din
                                    │ A6 (GPIO 6)      ├──► Battery Divider
                                    │ USB-C Port       ├──► PC (Web Serial/Power)
                                    └──────────────────┘
```

---

### 2.3. Clinical Electrode Placement Guide (Ag/AgCl Disposable Electrodes)

To capture clear electrooculographic dipole deflections, 5 skin-contact electrodes (or 3 minimum for single-channel) must be positioned as follows:

1. **Horizontal Channel (CH0 - Saccades):**
   * **Electrode 1 (CH0+):** Placed at the outer canthus of the **Right Eye** (~1 cm lateral to the outer corner).
   * **Electrode 2 (CH0-):** Placed at the outer canthus of the **Left Eye** (~1 cm lateral to the outer corner).
2. **Vertical Channel (CH1 - Blinks & Vertical Deflections):**
   * **Electrode 3 (CH1+):** Placed ~1.5 cm directly **above the eyebrow** centered on one eye.
   * **Electrode 4 (CH1-):** Placed ~1.5 cm directly **below the eye on the infraorbital ridge**.
3. **Reference / Ground (REF):**
   * **Electrode 5 (REF / GND):** Placed on an electrically neutral bony surface: **behind the ear on the mastoid process** or on the **center of the forehead**.

> [!TIP]
> **Skin Preparation:** Clean the skin area thoroughly with an alcohol swab to remove sebum and dead skin cells. Allow it to dry before applying gel electrodes. This lowers skin-contact impedance from $>50\text{ k}\Omega$ to $<5\text{ k}\Omega$, dramatically reducing baseline wander.

---

## 3. File-by-File Code Explanation

### 3.1. Firmware & Embedded C++ Sketches

#### 1. `firmware/EOG_EEG_BLE_Control.ino`
* **Purpose:** Production firmware running on the ESP32-C6/ESP32-C3 microcontroller.
* **Core Mechanisms:**
  * **500 Hz Sampling Timer:** Measures analog voltage every 2000 microseconds using `analogRead()`.
  * **Exponential Low-Pass Filter (`lowPass()`):** Applies `previous + alpha * (input - previous)` with $\alpha = 0.12$ to suppress high-frequency muscle twitching and line hum.
  * **Baseline Drift Correction:** Dynamic rolling baseline tracking (`horizontalBaseline`, `verticalBaseline`) automatically compensates for skin sweat and electrode chemical polarization.
  * **Zero-Accidental-Trigger State Machine:**
    * Filters out single blinks (`blinkCount == 1`) to ignore natural involuntary blinking.
    * Detects **Double Blink (`'D'`)** if a second blink occurs within 750 ms of the first.
    * Detects **Triple Blink (`'T'`)** if a third blink occurs within 650 ms of the second.
    * Detects **Left (`'L'`)** and **Right (`'R'`)** horizontal saccades when `horizontalFiltered` exceeds `HORIZONTAL_THRESHOLD` (80.0) with a 450 ms debounce.
  * **BLE GATT Server:** Advertises as `NPG_EYE_CONTROL` using Service UUID `6910123a-eb0d-4c35-9a60-bebe1dcb549d` and Characteristic UUID `5f4f1107-7fc1-43b2-a540-0aa1a9f1ce78`. Sends single-byte notifications (`L`, `R`, `D`, `T`).
  * **Web Serial Output:** Emits formatted strings `EVENT:LEFT,L`, `EVENT:RIGHT,R`, etc., over 115200 baud USB Serial.
  * **NeoPixel Visual Feedback:** Displays real-time LED colors (Cyan for Left, Magenta for Right, Yellow for Double Blink, Bright Green for Triple Blink).

#### 2. `BCI-Blink-BLE.ino`
* **Purpose:** Specialized single-channel blink detection firmware designed by Upside Down Labs.
* **Core Mechanisms:**
  * Implements 512 Hz ADC sampling with envelope window smoothing (`ENVELOPE_WINDOW_MS = 100`).
  * Integrates with `esp_dsp.h` for digital signal filtering.
  * Broadcasts blink triggers over BLE for lightweight single-channel setups.

#### 3. `NPG-LITE-BLE.ino`
* **Purpose:** Comprehensive hardware driver sketch for the BioAmp NPG Lite development board.
* **Core Mechanisms:**
  * Uses ESP-IDF continuous ADC DMA driver (`esp_adc/adc_continuous.h`) for high-throughput zero-CPU analog sampling.
  * Employs FreeRTOS tasks and semaphores for multitasking.
  * Supports multiple hardware daughterboards (Proto, Vibz, Vibz Plus) and gain configurations.

#### 4. `eog_eeg.io`
* **Purpose:** Secondary configuration and dual-channel firmware sketch targeting `ESP32C6_EEG` identifier for backwards compatibility with earlier hardware revisions.

---

### 3.2. Machine Learning & AI Core (Module 2)

#### 1. `ml/train_1d_cnn.py`
* **Purpose:** PyTorch model architecture definition, synthetic dataset generator, training pipeline, and ONNX exporter.
* **Key Classes & Functions:**
  * `EOG1DCNN(nn.Module)`:
    * 3 Conv1D blocks with kernel sizes 15, 7, and 3, BatchNorm1D, ReLU, and MaxPool1D.
    * Global Average Pooling (`AdaptiveAvgPool1d(1)`) to make the network robust to minor shifts in gesture onset.
    * Regularized classifier head with `Dropout(0.35)` and `Dropout(0.20)` producing 5 logits.
  * `normalize_signal(horizontal, vertical, target_len=200)`: Resizes dual-channel windows to 200 time steps and performs per-window z-score normalization: $\frac{x - \mu}{\sigma + 10^{-6}}$.
  * `generate_synthetic_samples(samples_per_class=100)`: Generates physiologically accurate synthetic waveforms:
    * `LOOK_LEFT` / `LOOK_RIGHT`: Biphasic step deflections with relaxation plateaus.
    * `DOUBLE_BLINK` / `TRIPLE_BLINK`: Two and three sharp bell-shaped impulses spaced 220–350 ms apart.
    * `REST`: Low-power Gaussian noise and baseline drift.
  * `train_model()`: Executes training with Adam optimizer, CrossEntropyLoss, validation splitting, and early stopping.
  * `export_onnx()`: Serializes the trained weights into `weights/eog_1d_cnn.onnx` with dynamic batch axis for browser or edge deployment.

#### 2. `ml/requirements.txt`
* **Purpose:** Specifies Python dependencies (`torch`, `torchvision`, `numpy`, `scikit-learn`, `onnx`, `onnxruntime`).

#### 3. `docs/MODULE_2_AI_COMMAND_RECOGNITION.md`
* **Purpose:** Comprehensive technical documentation covering why 1D CNNs are chosen over 2D CNNs, temporal morphology feature maps, dataset acquisition schemas, and clinical rationale.

---

### 3.3. Backend API & Telemetry Server

#### 1. `backend/server.js`
* **Purpose:** Node.js Express server and Socket.IO real-time WebSocket hub.
* **Core Responsibilities:**
  * Initializes HTTP and WebSocket servers with permissive CORS policies.
  * Connects to MongoDB (`mongodb://127.0.0.1:27017/revoice_lis`).
  * Mounts 4 REST route handlers (`/api/requests`, `/api/health`, `/api/settings`, `/api/dataset`).
  * Manages live WebSocket event routing: forwards `eye_gesture` from browser to remote caregiver monitors as `live_eye_gesture`.

#### 2. `backend/package.json`
* **Purpose:** Lists server dependencies (`express`, `socket.io`, `mongoose`, `cors`, `morgan`, `dotenv`, `nodemon`).

#### 3. Database Schemas (`backend/models/`)
* **`PatientRequest.js`:** Stores communication logs from the patient. Fields: `category` (food, water, toilet, etc.), `subCategory`, `label`, `speechText`, `urgency` (`normal`, `urgent`, `emergency`), `status` (`pending`, `attended`), `attendedBy`, `attendedAt`.
* **`HealthLog.js`:** Captures periodic device telemetry. Fields: `blinkRatePerMinute`, `saccadeCount` (`{ left, right }`), `batteryPercentage`, `signalQuality`, `connectionType`, `deviceState`.
* **`DatasetSample.js`:** Stores raw EOG time-series windows collected during patient sessions. Fields: `label`, `gestureCode`, `source`, `sampleRate`, `windowSize`, `signal` (`{ horizontal: [Number], vertical: [Number] }`), `metrics` (peaks, RMS).
* **`Settings.js`:** Stores persistent caregiver calibration settings, voice synthesis configurations, and caregiver contact information.

#### 4. REST API Route Handlers (`backend/routes/`)
* **`requests.js`:**
  * `GET /api/requests`: Retrieves patient requests sorted chronologically.
  * `POST /api/requests`: Creates a new patient request and broadcasts `new_patient_request` (and `emergency_alarm` if urgent) via Socket.IO.
  * `PATCH /api/requests/:id/attend`: Marks a request as attended by a nurse/caregiver.
* **`health.js`:**
  * `GET /api/health/latest`: Returns current patient vitals and battery levels.
  * `GET /api/health/history`: Returns historical health logs for charting.
  * `POST /api/health/telemetry`: Ingests health status snapshots from the device.
* **`settings.js`:**
  * `GET /api/settings`: Fetches current threshold and speech parameters.
  * `PUT /api/settings`: Updates parameters and notifies connected clients via `settings_updated`.
* **`dataset.js`:**
  * `GET /api/dataset/stats`: Returns sample counts grouped by gesture class (`LOOK_LEFT`, `LOOK_RIGHT`, etc.).
  * `GET /api/dataset/samples`: Returns summary metadata of recorded samples.
  * `POST /api/dataset/samples`: Saves a newly recorded dual-channel EOG window to MongoDB and emits `dataset_sample_added`.
  * `GET /api/dataset/export`: Exports the complete dataset as a downloadable JSON file for direct training in PyTorch.

---

### 3.4. Frontend Assistive Web Platform

#### 1. `frontend/src/App.tsx`
* **Purpose:** Central coordinator and main user interface shell.
* **Core Responsibilities:**
  * Coordinates 3 main functional sections: **1. Daily Communication**, **2. Keyboard Assistant**, and **3. Accessible Games**.
  * Subscribes to `eyeInputManager`:
    * `LOOK_LEFT` $\rightarrow$ Decrements focused index with acoustic navigation chime.
    * `LOOK_RIGHT` $\rightarrow$ Increments focused index with acoustic navigation chime.
    * `DOUBLE_BLINK` $\rightarrow$ Cycles through the 3 main section tabs and triggers voice confirmation ("Switched to Keyboard Assistant").
    * `TRIPLE_BLINK` $\rightarrow$ Triggers selection or drill-down into sub-menus.
  * Displays top header with caregiver modal triggers, live patient status badge, and gesture indicator.

#### 2. `frontend/src/services/eyeInputManager.ts`
* **Purpose:** Central hardware abstraction layer and gesture event broker.
* **Key Features:**
  * **Web Bluetooth (BLE):** Scans for `NPG_EYE_CONTROL` or `ESP32`, subscribes to notifications, decodes incoming ASCII characters (`L`, `R`, `D`, `T`).
  * **Web Serial (USB):** Opens USB port at 115200 baud, streams text lines using `TextDecoderStream`, and extracts `EVENT:` payloads.
  * **Keyboard Fallback:** Listens for `←`/`A` (Left), `→`/`D` (Right), `2`/`B` (Double Blink), and `3`/`T`/`Enter` (Triple Blink).
  * **Anti-Noise Guard:** Implements a 4000 ms settling delay after connection to ignore electrode contact settling spikes, and a 600 ms frontend deduplication window.
  * **Waveform Window Capture:** Generates and normalizes 200-sample physiological EOG windows for live visualization and dataset recording.

#### 3. `frontend/src/services/speechService.ts`
* **Purpose:** Multimodal audio synthesis engine.
* **Key Features:**
  * **Speech Synthesis:** Uses browser `window.speechSynthesis` to speak patient selections aloud with customizable rate, pitch, and voice index.
  * **Audio Cues (Web Audio API):** Generates real-time sound cues using synthetic oscillators (440 Hz for Left, 587 Hz for Right, ascending chords for section changes and selections).

#### 4. `frontend/src/services/apiService.ts`
* **Purpose:** HTTP client communicating with the backend REST endpoints. Includes automatic fallback error handling if MongoDB is offline.

#### 5. `frontend/src/services/socketService.ts`
* **Purpose:** Socket.IO client managing bidirectional real-time events (`new_patient_request`, `request_attended`, `eye_gesture`).

#### 6. `frontend/src/components/DailyCommunication.tsx`
* **Purpose:** Categorized daily communication grid with 8 primary categories (Food, Water, Washroom, Clothing, Position & Comfort, Pain Management, Family Call, Emergency SOS).
* **Key Features:**
  * Two-tier navigation: Top-level category cards $\rightarrow$ Nested sub-item cards (e.g., Food $\rightarrow$ Main Meal, Soup, Soft Food, Fruits, Snack).
  * On selection: triggers Web Speech TTS, emits audio confirmation, and sends an urgent patient request to the caregiver telemetry backend.

#### 7. `frontend/src/components/KeyboardAssistant.tsx`
* **Purpose:** Virtual T9 keyboard enabling custom sentence construction.
* **Key Features:**
  * 30-key grid: A–Z, Space, Backspace, Clear, and Speak.
  * Dynamic word prediction dictionary suggesting matched words in real-time.
  * Quick-access phrases ("I love you", "Thank you for caring", "Please adjust my pillow").

#### 8. `frontend/src/components/GamesSection.tsx`
* **Purpose:** Oculomotor rehabilitation and cognitive training games.
* **Key Features:**
  * **Eye Pong:** Paddle moves left and right based on eye saccades to bounce a ball.
  * **Card Memory Match:** Flip card pairs by looking left/right and triple-blinking.
  * **Reflex Lane Runner:** Dodge incoming obstacles across 3 lanes using rapid eye saccades.
  * Confetti celebrations (`canvas-confetti`) on victory.

#### 9. `frontend/src/components/SettingsModal.tsx`
* **Purpose:** Multi-tab caregiver configuration and dataset recording interface.
* **Tabs:**
  1. *Calibration:* Adjust horizontal threshold, blink threshold, and debounce times.
  2. *Speech:* Configure TTS voice, speech rate, pitch, and audio cues.
  3. *Hardware:* BLE and Web Serial connection status and connect/disconnect buttons.
  4. *Caregiver:* Caregiver name, room number, emergency phone number.
  5. *AI Dataset (Module 2):* Live SVG dual-channel waveform visualizer, sample counter per gesture class, `Enter` to save sample, `Esc` to discard, and one-click JSON dataset export.

#### 10. `frontend/src/components/HealthMonitoringModal.tsx`
* **Purpose:** Caregiver telemetry dashboard. Displays real-time request queue with "Mark Attended" actions, battery indicator, and patient saccade count statistics.

#### 11. `frontend/src/index.css` & `frontend/src/App.css`
* **Purpose:** Design system tokens, Outfit & JetBrains Mono typography, dark mode glassmorphism panels, and high-visibility cyan focus halos (`eye-focus-active`).

---

### 3.5. Auxiliary Scripts

#### 1. `generate_ppt.py`
* **Purpose:** Python presentation deck generator using `python-pptx`.
* Generates a 16:9 widescreen presentation deck ([`Revoice_Project_Presentation.pptx`](file:///d:/Hackathon/ReVoice/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/Revoice_Project_Presentation.pptx)) with 6 executive slides summarizing clinical rationale, EOG signal physics, 1D CNN architecture, assistive UI features, and UN SDG alignment.

---

## 4. Step-by-Step Project Execution Guide

### Prerequisites & Environment Setup
Ensure the following tools are installed:
1. **Node.js** (v18.0.0 or higher) & **npm**
2. **Python** (v3.10 or higher) with `pip`
3. **MongoDB** (Local Community Server running on `mongodb://127.0.0.1:27017` or MongoDB Atlas URI)
4. **Arduino IDE** (v2.x recommended) with ESP32 board support package installed
5. A Chromium-based browser (**Google Chrome** or **Microsoft Edge**) for Web Bluetooth and Web Serial support.

---

### Step 1: Flashing Microcontroller Firmware

1. Connect the ESP32 board to your computer via USB-C.
2. Open **Arduino IDE**.
3. Go to **Tools $\rightarrow$ Board $\rightarrow$ esp32** and select your board:
   * `ESP32C6 Dev Module` (or `ESP32C3 Dev Module`).
4. Select the matching COM Port under **Tools $\rightarrow$ Port**.
5. Install required Arduino libraries via **Sketch $\rightarrow$ Include Library $\rightarrow$ Manage Libraries**:
   * `Adafruit NeoPixel` by Adafruit.
6. Open the sketch file:
   [`firmware/EOG_EEG_BLE_Control.ino`](file:///d:/Hackathon/ReVoice/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/firmware/EOG_EEG_BLE_Control.ino)
7. Click the **Upload** button ($\rightarrow$).
8. Once uploaded, open the **Serial Monitor** at **115200 baud**. The onboard LED will light up yellow during 2-second baseline calibration and then turn green, signaling readiness.

---

### Step 2: Starting the Backend Server

1. Open a terminal and navigate to the `backend` directory:
   ```bash
   cd d:\Hackathon\ReVoice\Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients\backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   npm start
   # Or for auto-reload during development:
   npm run dev
   ```
4. Output should display:
   ```
   ✅ Connected to MongoDB successfully at: mongodb://127.0.0.1:27017/revoice_lis
   🚀 Revoice Backend running on http://localhost:5000
   ```

---

### Step 3: Launching the Frontend Web Application

1. Open a new terminal and navigate to the `frontend` directory:
   ```bash
   cd d:\Hackathon\ReVoice\Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients\frontend
   ```
2. Install frontend dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to:
   ```
   http://localhost:5173
   ```

---

### Step 4: Pairing Hardware via Browser (BLE / Web Serial)

1. In the Revoice web application, click the **Caregiver Settings & Calibration (⚙️)** button at the top-left corner.
2. Go to the **🔌 Hardware Connection** tab.
3. Choose your preferred connection mode:
   * **Option A: Web Bluetooth (Wireless):**
     * Click **Connect via Bluetooth (BLE)**.
     * In the browser pairing popup, select `NPG_EYE_CONTROL` and click **Pair**.
     * A 4-second settling guard activates, after which live eye gestures are received.
   * **Option B: Web Serial (USB Cable):**
     * Click **Connect via USB Serial**.
     * In the serial port selection popup, choose the ESP32 COM port and click **Connect**.
4. The status indicator at the top right of the dashboard will turn green with **BLE Connected** or **USB Serial Connected**.

---

### Step 5: Training & Exporting the 1D CNN AI Model

1. Open a terminal in the `ml` directory:
   ```bash
   cd d:\Hackathon\ReVoice\Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients\ml
   ```
2. Install Python machine learning packages:
   ```bash
   pip install -r requirements.txt
   ```
3. **Option A: Train with Real Exported Data:**
   * Export the dataset from the web app (**Settings $\rightarrow$ 🧠 AI Dataset $\rightarrow$ Export Dataset**).
   * Run:
     ```bash
     python train_1d_cnn.py --dataset path/to/revoice_eog_dataset.json --epochs 35
     ```
4. **Option B: Train Immediately with Physiological Synthetic Generator:**
   * Run:
     ```bash
     python train_1d_cnn.py --bootstrap --epochs 30
     ```
5. The script outputs:
   * `weights/eog_1d_cnn_best.pt`: Best PyTorch weights.
   * `weights/eog_1d_cnn.onnx`: Exported ONNX format for deployment.
   * Terminal confusion matrix and precision/recall/F1 metrics.

---

## 5. Testing & Keyboard Simulation Mode

If physical electrodes or the ESP32 board are not yet connected, the platform includes a full **Keyboard Simulation Fallback**:

| Keyboard Key | Associated Eye Gesture | Action Triggered in Web App |
| :---: | :---: | :--- |
| `←` (Left Arrow) or `A` | **LOOK_LEFT** | Move focus to the previous card / item |
| `→` (Right Arrow) or `D` | **LOOK_RIGHT** | Move focus to the next card / item |
| `2` or `B` | **DOUBLE_BLINK** | Cycle through main tabs: Daily Needs $\rightarrow$ Keyboard $\rightarrow$ Games |
| `3`, `T`, or `Enter` | **TRIPLE_BLINK** | Confirm selection, open sub-menu, or speak phrase |

---

## 6. Troubleshooting & FAQs

### Q1: Web Bluetooth does not show my ESP32 device
* Ensure you are using **Google Chrome** or **Microsoft Edge**. Web Bluetooth is not supported on Firefox or Safari.
* Verify the ESP32 is powered and the green LED is blinking/advertising.
* If paired previously, unpair it from your OS Bluetooth settings and restart the browser.

### Q2: Gestures trigger too easily or are missed
* Open **Caregiver Settings (⚙️) $\rightarrow$ 🎛️ Calibration**.
* If noisy twitches cause false triggers: Increase **Horizontal Threshold** (from 80 to 100–120) and **Blink Threshold** (from 100 to 130).
* If genuine eye saccades are missed: Lower **Horizontal Threshold** to 60–70.

### Q3: Single blinks are firing unintended selections
* Revoice firmware and frontend explicitly suppress single blinks. Ensure selections are made exclusively using **Triple Blink (`'T'`)**, and section switches using **Double Blink (`'D'`)**.

### Q4: MongoDB connection error on backend start
* Verify the MongoDB service is running (`net start MongoDB` on Windows).
* The frontend includes automatic offline fallbacks; core navigation and voice synthesis continue to function even without a database.

---
*Document Version: 1.0.0 | (c) 2026 Revoice Project Team*
