# Revoice Platform — Testing & Quality Assurance Suite

> **Project:** Revoice – An EOG-Based Communication Platform for Locked-In Patients  
> **Scope:** End-to-End Functional, UI/UX, Hardware/EOG, ML Inference, Backend API, and WebSocket Test Cases  
> **Date:** December 2026

---

## 1. Test Environment & Prerequisites

| Component | Configuration / Location |
| :--- | :--- |
| **Frontend** | React 19 + TypeScript + Vite (`frontend/`, default dev URL `http://localhost:5173`) |
| **Backend API & Socket.IO** | Node.js + Express + Socket.IO (`backend/server.js`, default port `5000`) |
| **Database** | MongoDB (`mongodb://127.0.0.1:27017/revoice_lis`) |
| **Hardware (Optional)** | Upside Down Labs NPG Lite (`ESP32-C6` / `ESP32-C3`) running `eog_eeg.io` via BLE or USB Serial (`115200` baud) |
| **Fallback Input** | Built-in Simulator footer buttons & Keyboard shortcuts (`←`/`A`, `→`/`D`, `2`/`B`, `3`/`T`/`Enter`) |

---

## 2. Automated Verification Summary (Executed)

The following automated checks and model evaluations have been executed directly against the repository:

| Check | Command / Source | Result | Scope & Notes |
| :--- | :--- | :--- | :--- |
| **TypeScript & Production Bundle** | `cd frontend && npm run build` (`tsc -b && vite build`) | **Passed** | `0` TypeScript errors; `1919` modules transformed; `dist/` built in `660ms`. |
| **Frontend Static Lint** | `cd frontend && npm run lint` (`oxlint`) | **Passed** | `0` errors (`25` non-blocking warnings across `13` files). |
| **Time-Aware SASRec Inference** | Node check on `backend/services/sasrecService.js` (`recommendNeeds`) | **Passed** | `ready: true`; returned ranked top-4 routine predictions with blended scores. |
| **Keyboard Recommender (Local UX)** | Node check on `backend/services/keyboardRecommendService.js` (`getLocalRecommendations`) | **Passed** | Returned prefix completion (`WATER`) and `3` ranked sentence suggestions for input `'wat'`. |
| **1D CNN Model Evaluation** | `ml/weights/cnn_report.json` (`EOG1DCNN`) | **Passed** | **`99.0%` accuracy** on `300` held-out test windows (`1,500` total samples, 5 classes). |
| **SASRec Offline Evaluation** | `ml/weights/sasrec_report.json` (`TimeAwareSASRec`) | **Passed** | `HR@1: 0.3235`, `HR@3: 0.4412`, `HR@5: 0.5882`, `MRR: 0.4298` across `36` catalog items (beats popularity baseline `HR@1: 0.0294`). |

---

## 3. Module 1: Eye Input, Hardware Integration & Navigation

Source files: [eyeInputManager.ts](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/frontend/src/services/eyeInputManager.ts), [App.tsx](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/frontend/src/App.tsx), [eog_eeg.io](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/eog_eeg.io)

| ID | Test Case | Preconditions | Steps | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-EOG-01** | Simulator & Keyboard Navigation | App loaded on section `1. Daily Communication` | Press `→` / `D` (or click **Look Right**); press `←` / `A` (or click **Look Left**). | Focus highlight moves forward/backward across items, wraps around ends (`0` ↔ `activeItemCount - 1`), footer **Eye Signal** flashes `LOOK_RIGHT` / `LOOK_LEFT`, and plays `587 Hz` / `440 Hz` triangle tone. | Ready for Manual QA |
| **TC-EOG-02** | Double-Blink Section Switching | On section `1. Daily Communication` | Press `2` / `B` or click **Double Blink [2]**. | Active tab advances (`1` → `2` → `3` → `1`), `focusedIndex` resets to `0`, `isSubMenu` resets to `false`, section chime plays, and TTS speaks `"Switched to <Section Label>"`. | Ready for Manual QA |
| **TC-EOG-03** | Triple-Blink Selection | Focus highlight on a category card | Press `3` / `T` / `Enter` or click **Triple Blink [3]**. | `triggerSelect` fires for the focused index, plays 3-note selection chime (`D5-F#5-A5`), and opens the category submenu or executes action. | Ready for Manual QA |
| **TC-EOG-04** | Web Bluetooth (BLE) Connection & Settling Guard | Chrome/Edge with NPG Lite powered on | Open **Caregiver Settings → Hardware Connection** and click **Web Bluetooth (BLE)**; pair `NPG` / `ESP32` device. | Connects to service `6910123a-...` / char `5f4f1107-...`; ignores incoming BLE gestures for `4000 ms` (`SETTLING_DELAY_MS`) while baseline settles, then accepts `'L'`, `'R'`, `'D'`, `'T'`. | Hardware Required |
| **TC-EOG-05** | Hardware Noise Debounce | Hardware connected (`ble` or `serial`) | Send two identical `'L'` events within `< 600 ms`. | Second event is dropped by `FRONTEND_DEBOUNCE_MS` (`600 ms`) to prevent double-skipping items. | Hardware Required |
| **TC-EOG-06** | Web Serial `RAW:H,V` Telemetry Buffering | NPG Lite connected via USB-C Serial (`115200` baud) | Stream `RAW:<H>,<V>` lines followed by `EVENT:LEFT,L`. | Rolling `rawHBuffer` and `rawVBuffer` retain the latest `200` samples and feed the 1D CNN classifier when CNN mode is enabled. | Hardware Required |

---

## 4. Module 2: 1D CNN Command Recognition & Dataset Collector

Source files: [cnnClassifier.ts](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/frontend/src/services/cnnClassifier.ts), [SettingsModal.tsx](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/frontend/src/components/SettingsModal.tsx), [dataset.js](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/backend/routes/dataset.js)

| ID | Test Case | Preconditions | Steps | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-CNN-01** | Classification Mode Toggle | App open | Open **Caregiver Settings → EOG Calibration**, toggle **Use 1D CNN** ON, and click **Save Changes**. | Footer badge updates to `1D CNN`, mode persists in `localStorage` (`revoice_use_1d_cnn`) and MongoDB (`aiControl.use1dCnn`). | Ready for Manual QA |
| **TC-CNN-02** | In-Browser 1D CNN Inference & Confidence Tag | `1D CNN` mode enabled | Trigger `Look Left`, `Look Right`, `Double Blink`, or `Triple Blink`. | `cnnClassifier.predict(hWin, vWin)` runs client-side on a 200-point z-score normalized window and displays predicted class + confidence % in the footer. | Ready for Manual QA |
| **TC-CNN-03** | Low-Confidence & `REST` Suppression | `1D CNN` mode enabled with gate `0.85` | Feed noisy/`REST` waveform or prediction below `minConfidence`. | Gesture is suppressed (`return` before emitting to UI listeners) so involuntary blinks/noise do not move focus. | Ready for Manual QA |
| **TC-CNN-04** | Dataset Staging & SVG Preview | Open **Settings → AI Dataset (Module 2)** | Click **← Look Left** (or trigger live gesture) with Live Capture ON. | Staged card displays class badge, `200 pts (1.0s @ 200Hz)`, Peak H / Peak V / RMS metrics, and dual-channel SVG trace (`CH0` teal, `CH1` crimson). | Ready for Manual QA |
| **TC-CNN-05** | Keyboard Commit (`Enter`) & Discard (`Esc`) | A staged sample is visible | Press `Esc` to discard; trigger another sample and press `Enter`. | `Esc` clears staged preview without saving; `Enter` saves sample via `POST /api/dataset/samples`, increments class counter, and appends to recent samples list. | Ready for Manual QA |
| **TC-CNN-06** | Dataset Export & Offline Fallback | At least 1 sample saved | Click **Export Dataset (.JSON)**; repeat capture test with backend stopped. | Export downloads `revoice_eog_dataset.json` from `GET /api/dataset/export`; when backend is offline, samples cache in `localStorage` (`revoice_dataset_samples`). | Ready for Manual QA |

---

## 5. Module 3: Daily Communication, Speech & SASRec Recommendations

Source files: [DailyCommunication.tsx](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/frontend/src/components/DailyCommunication.tsx), [speechService.ts](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/frontend/src/services/speechService.ts), [sasrecService.js](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/backend/services/sasrecService.js)

| ID | Test Case | Preconditions | Steps | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-COM-01** | Personalized Quick Needs Bar | Backend running with `sasrec_bundle.json` | Open `1. Daily Communication`. | Top **Personalized Quick Needs (TimeAwareSASRec)** panel renders up to `4` 1-step items; `focusedIndex` `0..3` targets quick needs before main categories (`4..11`). | Ready for Manual QA |
| **TC-COM-02** | Category Drill-Down & Return | On main category grid | Select **Water / Drink** (click or Triple-Blink), then select **Return / Back**. | Enters submenu showing 5 water options + Back card at index `0`; selecting Back restores main grid and resets `focusedIndex` to `0`. | Ready for Manual QA |
| **TC-COM-03** | Request Speech, DB Log & Refresh | Backend + MongoDB running | Select **Sip of Water** inside submenu. | Plays selection chime, speaks `"Please give me a sip of water with a straw."` via `speechSynthesis`, shows green confirmation banner, posts `POST /api/requests`, and refreshes SASRec quick needs. | Ready for Manual QA |
| **TC-COM-04** | Emergency SOS Broadcast | On main category grid | Select **EMERGENCY SOS** (click or Triple-Blink). | Plays 4-cycle alternating `900 Hz / 600 Hz` sawtooth alarm, speaks urgent alert, displays `"EMERGENCY SOS BROADCASTED TO CAREGIVER!"`, and emits `new_patient_request` + `emergency_alarm` over Socket.IO. | Ready for Manual QA |
| **TC-COM-05** | Caregiver Voice Configuration | Open **Settings → Voice & Speech** | Change synthesizer voice, rate, or pitch and click **Test Pronunciation**. | `SpeechAudioService` applies updated voice/rate/pitch and speaks sample phrase immediately without overlapping prior speech (`cancel()`). | Ready for Manual QA |

---

## 6. Module 4: Keyboard Assistant & Hybrid Autocomplete

Source files: [KeyboardAssistant.tsx](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/frontend/src/components/KeyboardAssistant.tsx), [keyboardRecommendService.js](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/backend/services/keyboardRecommendService.js)

| ID | Test Case | Preconditions | Steps | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-KEY-01** | Eye-Controlled Character Typing | On `2. Keyboard Assistant` | Focus `H`, Triple-Blink; focus `I`, Triple-Blink; focus `SPACE`, Triple-Blink. | Display updates to `"HI "` with live character count (`3 characters`). | Ready for Manual QA |
| **TC-KEY-02** | Utility Keys (`DEL`, `CLEAR`, `SPEAK`) | Display contains `"HELLO"` | Trigger `DEL`, then `SPEAK`, then `CLEAR`. | `DEL` removes last character (`"HELL"`); `SPEAK` speaks `"HELL"`, logs `category: 'keyboard'` to MongoDB, and shows toast; `CLEAR` empties text and plays `300 Hz` sawtooth tone. | Ready for Manual QA |
| **TC-KEY-03** | Empty Speak Guard | Display text is empty (`""`) | Trigger `SPEAK`. | Does not post an empty request; speaks `"Please type something first."`. | Ready for Manual QA |
| **TC-KEY-04** | Prefix Word & Sentence Suggestions | Backend running; type `"WAT"` | Wait `> 150 ms` debounce after typing `"WAT"`. | `POST /api/recommendations/keyboard` returns `WATER` in Word Suggestions and relevant hydration sentences; Triple-Blinking a word chip replaces partial prefix `"WAT"` with `"WATER "`. | Ready for Manual QA |
| **TC-KEY-05** | Offline / LLM Fallback Resilience | `LLM_API_KEY` unset (or invalid) | Type `"PA"` in keyboard. | `recommendKeyboard` falls back cleanly within timeout to `source: 'ux+general'` with zero UI errors. | Ready for Manual QA |

---

## 7. Module 5: Accessible Games & Tic-Tac-Toe Bot

Source file: [GamesSection.tsx](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/frontend/src/components/GamesSection.tsx)

| ID | Test Case | Preconditions | Steps | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-GAM-01** | Game Menu Navigation | On `3. Accessible Games` menu | Navigate Left/Right across the 3 game cards (`Shape Match`, `Memory Match`, `Tic-Tac-Toe`) and Triple-Blink. | Focus moves cleanly (`activeItemCount = 3`); Triple-Blink launches the selected game and announces it via TTS. | Ready for Manual QA |
| **TC-GAM-02** | Calm Shape Match — Correct & Streak | Inside **Shape Match** | Select the card matching the top target prompt 5 times consecutively. | Each match adds `+10` to Score, increments Streak, shuffles next round with no timer pressure, and triggers confetti at Streak `5`. | Ready for Manual QA |
| **TC-GAM-03** | Calm Shape Match — Wrong Pick | Inside **Shape Match** | Select a non-matching card. | Resets Streak to `0` (keeps Score), plays gentle `240 Hz` tone, and displays hint `"That was <Picked>. Try finding <Target>."` without ending game. | Ready for Manual QA |
| **TC-GAM-04** | Card Memory Match | Inside **Memory Match** | Flip 2 non-matching cards, wait `1s`; then flip 2 matching cards. | Mismatched cards flip back after `1000 ms`; matching cards turn green and increment `Pairs Found`; matching all 4 pairs triggers confetti + congratulatory speech. | Ready for Manual QA |
| **TC-GAM-05** | Tic-Tac-Toe (`vs Bot`) Turn & Tactics | Inside **Tic-Tac-Toe** in `vs Bot` mode | Place `X` on square `0` via click or Triple-Blink; repeat to complete a line or set up 2-in-a-row. | Status shows `"Bot thinking..."` for `550 ms`, then Bot places `O` automatically (`chooseBotMove` wins if possible or blocks threats); patient cannot move while `isBotThinking` is true. | Ready for Manual QA |
| **TC-GAM-06** | Tic-Tac-Toe (`vs Caretaker`) 2-Player | Click **vs Caretaker** toggle | Patient places `X` (eye gaze or click); Caretaker clicks an empty square for `O`. | Turn alternates `Patient (X)` ↔ `Caretaker (O)` without automatic bot moves; scoreboard increments `Patient (X)`, `Caretaker (O)`, or `Draws`. | Ready for Manual QA |
| **TC-GAM-07** | Tic-Tac-Toe Occupied Cell & Round Restart | Round in progress, then finished | Triple-Blink on an occupied square; finish a round (win/draw) and Triple-Blink. | Occupied square plays `220 Hz` warning tone without overwriting mark; when round ends, winning 3-cell line highlights green and `activeItemCount` switches to `1` so Triple-Blink activates **Play Again**. | Ready for Manual QA |

---

## 8. Module 6: Caregiver Health Monitoring & Settings Console

Source files: [HealthMonitoringModal.tsx](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/frontend/src/components/HealthMonitoringModal.tsx), [SettingsModal.tsx](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/frontend/src/components/SettingsModal.tsx)

| ID | Test Case | Preconditions | Steps | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-HLT-01** | Modal Layout with 50+ Requests | MongoDB contains `50` `PatientRequest` documents | Click **Health Monitoring & Vitals** in top-right header. | Modal stays bounded (`max-h-[90vh]`), header (`Close` button) and footer remain visible, and the requests feed scrolls smoothly inside `max-h-80` without breaking page layout. | Verified Layout Fix |
| **TC-HLT-02** | Unread Badge Reset & Live Socket Sync | Health modal closed; trigger a request from another tab or API | Observe header badge increment, then open **Health Monitoring & Vitals** and submit another request. | Badge increments on `new_patient_request`, resets to `0` on open, and new requests prepend once (deduplicated by `_id`) in the live feed. | Ready for Manual QA |
| **TC-HLT-03** | Mark Request Attended | Pending request visible in feed | Click **Mark Attended** on a pending request. | Sends `PATCH /api/requests/:id/attend`, updates item UI to green **Attended** state, and emits `request_attended` to connected clients. | Ready for Manual QA |
| **TC-HLT-04** | Malformed Request & Offline Safety | Request item missing `category` or `createdAt`, or backend offline | Open **Health Monitoring & Vitals**. | No crash (`TypeError`) occurs; category badge falls back to `'R'`, timestamp falls back to `'Just now'`, and `loading` spinner stops cleanly via `try/finally`. | Verified Code Guard |
| **TC-HLT-05** | Modal Dismissal | Health or Settings modal open | Press `Esc` or click the dimmed backdrop outside the modal card. | Modal closes cleanly without affecting underlying workspace state. | Ready for Manual QA |
| **TC-HLT-06** | Resting Baseline Calibration & Save | Open **Settings → EOG Calibration** | Click **Calibrate Resting Baseline**, wait `2s`, adjust sliders, click **Save Changes**. | Countdown runs `2s → 0s`, updates status message, persists configuration via `PUT /api/settings`, and broadcasts `settings_updated`. | Ready for Manual QA |

---

## 9. Module 7: Backend REST API Verification Cases

Source files: [server.js](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/backend/server.js), [requests.js](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/backend/routes/requests.js), [health.js](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/backend/routes/health.js), [settings.js](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/backend/routes/settings.js), [recommendations.js](file:///d:/04_final%20year/Documentation/Tushar_repo/Revoice-An-EOG-Based-Communication-Platform-For-Locked-in-Patients/backend/routes/recommendations.js)

| ID | Endpoint | Method | Test Input | Expected Response |
| :--- | :--- | :--- | :--- | :--- |
| **TC-API-01** | `/api/status` | `GET` | None | `200 OK` with `{ name, status: 'online', mongodb: 'connected' \| 'disconnected' }` |
| **TC-API-02** | `/api/requests` | `GET` | Optional `?status=pending&limit=50` | `200 OK` with `{ success: true, count, data: [...] }` sorted newest-first |
| **TC-API-03** | `/api/requests` | `POST` | Missing `category`, `label`, or `speechText` | `400 Bad Request` with `{ success: false, error: 'Category, label, and speechText are required' }` |
| **TC-API-04** | `/api/requests/:id/attend` | `PATCH` | `{ attendedBy: 'Nurse / Caregiver' }` | `200 OK` updating `status = 'attended'`, `attendedAt`, and emitting `request_attended` (`404` if invalid ID) |
| **TC-API-05** | `/api/health/latest` | `GET` | None | `200 OK` returning latest `HealthLog` document or default simulator telemetry object |
| **TC-API-06** | `/api/health/telemetry` | `POST` | `{ blinkRatePerMinute, batteryPercentage, signalQuality }` | `201 Created`, persists `HealthLog`, emits `health_telemetry` via Socket.IO |
| **TC-API-07** | `/api/recommendations/needs` | `GET` | `?limit=4&hour=13` | `200 OK` returning `{ success: true, ready: true, modelName: 'TimeAwareSASRec', suggestions: [...] }` |
| **TC-API-08** | `/api/recommendations/keyboard` | `POST` | `{ text: 'wat', hour: 13 }` | `200 OK` returning `{ success: true, source, wordSuggestions, sentenceSuggestions }` |
| **TC-API-09** | `/api/recommendations/models` | `GET` | None | `200 OK` returning `cnn` (`cnn_report.json`) and `sasrec` (`sasrec_report.json`) evaluation metrics |
| **TC-API-10** | `/api/settings` | `GET` / `PUT` | Calibration, speech, caregiver, and `aiControl` JSON | `200 OK`, auto-creates `'default'` document on first `GET`, emits `settings_updated` on `PUT` |
| **TC-API-11** | `/api/dataset/stats` & `/export` | `GET` | None | `stats` returns per-class counts + `total`; `/export` returns downloadable `revoice_eog_dataset.json` |
