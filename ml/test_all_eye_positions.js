/**
 * ReVoice Platform - Node.js Eye Position & Gesture Test Suite
 * Loads ml/test_dataset_all_eye_positions.json and verifies every single eye position
 * against the firmware DSP state machine and frontend Event Coordinator.
 */

const fs = require('fs');
const path = require('path');

const DATASET_PATH = path.join(__dirname, 'test_dataset_all_eye_positions.json');

class FirmwareDSPEmulator {
  constructor(hThresh = 80.0, vThresh = 100.0, alpha = 0.12) {
    this.hThresh = hThresh;
    this.vThresh = vThresh;
    this.alpha = alpha;
    this.reset();
  }

  reset() {
    this.hFiltered = 0.0;
    this.vFiltered = 0.0;
    this.blinkCount = 0;
    this.firstBlinkTime = 0;
    this.secondBlinkTime = 0;
    this.lastBlinkTime = -5000;
    this.lastEyeMovement = -5000;
  }

  processWindow(ch0, ch1, timeOffsetMs = 0) {
    const events = [];
    const n = ch0.length;
    const dtMs = 2; // 500 Hz

    for (let i = 0; i < n; i++) {
      const currentTime = timeOffsetMs + (i * dtMs);

      // Low-pass exponential smoothing filter
      this.hFiltered = this.hFiltered + this.alpha * (ch0[i] - this.hFiltered);
      this.vFiltered = this.vFiltered + this.alpha * (ch1[i] - this.vFiltered);

      // 1. Horizontal saccade detection (Aligned with electrode polarity)
      if ((currentTime - this.lastEyeMovement) > 450) {
        if (this.hFiltered < -this.hThresh) {
          events.push({ gesture: 'LOOK_LEFT', timeMs: currentTime });
          this.lastEyeMovement = currentTime;
        } else if (this.hFiltered > this.hThresh) {
          events.push({ gesture: 'LOOK_RIGHT', timeMs: currentTime });
          this.lastEyeMovement = currentTime;
        }
      }

      // 2. Blink detection
      const blinkDetected = (Math.abs(this.vFiltered) > this.vThresh) &&
                            ((currentTime - this.lastBlinkTime) >= 220);

      if (blinkDetected) {
        this.lastBlinkTime = currentTime;

        if (this.blinkCount === 0) {
          this.firstBlinkTime = currentTime;
          this.blinkCount = 1;
        } else if (this.blinkCount === 1 && (currentTime - this.firstBlinkTime) <= 750) {
          this.secondBlinkTime = currentTime;
          this.blinkCount = 2;
        } else if (this.blinkCount === 2 && (currentTime - this.secondBlinkTime) <= 650) {
          events.push({ gesture: 'TRIPLE_BLINK', timeMs: currentTime });
          this.blinkCount = 0;
        } else {
          this.firstBlinkTime = currentTime;
          this.blinkCount = 1;
        }
      }

      // Double blink timeout check
      if (this.blinkCount === 2 && (currentTime - this.secondBlinkTime) > 650) {
        events.push({ gesture: 'DOUBLE_BLINK', timeMs: currentTime });
        this.blinkCount = 0;
      }

      // Single blink timeout -> Silently discard
      if (this.blinkCount === 1 && (currentTime - this.firstBlinkTime) > 750) {
        this.blinkCount = 0;
      }
    }

    // Post-window simulation (resolve pending double-blink confirmation window)
    const postTime = timeOffsetMs + (n * dtMs);
    for (let tStep = postTime; tStep <= postTime + 750; tStep += 10) {
      if (this.blinkCount === 2 && (tStep - this.secondBlinkTime) > 650) {
        events.push({ gesture: 'DOUBLE_BLINK', timeMs: tStep });
        this.blinkCount = 0;
        break;
      }
      if (this.blinkCount === 1 && (tStep - this.firstBlinkTime) > 750) {
        this.blinkCount = 0;
        break;
      }
    }

    return events;
  }
}

class FrontendEventCoordinator {
  constructor(lockoutMs = 900) {
    this.lockoutMs = lockoutMs;
    this.lastDirGesture = null;
    this.lastDirTime = -5000;
  }

  processGesture(gesture, timestampMs) {
    // 1. Directional lockout
    if (
      (gesture === 'LOOK_LEFT' && this.lastDirGesture === 'LOOK_RIGHT') ||
      (gesture === 'LOOK_RIGHT' && this.lastDirGesture === 'LOOK_LEFT')
    ) {
      if ((timestampMs - this.lastDirTime) < this.lockoutMs) {
        return { allowed: false, reason: 'SUPPRESSED_BY_DIRECTIONAL_LOCKOUT', action: 'Maintain focus' };
      }
    }

    if (gesture === 'LOOK_LEFT' || gesture === 'LOOK_RIGHT') {
      this.lastDirGesture = gesture;
      this.lastDirTime = timestampMs;
    }

    // 2. Action routing (matches updated mapping)
    let action = 'None (REST)';
    if (gesture === 'LOOK_LEFT') action = 'Navigate Left / Previous';
    else if (gesture === 'LOOK_RIGHT') action = 'Navigate Right / Next';
    else if (gesture === 'DOUBLE_BLINK') action = 'SELECT / Speak item aloud (TTS)';
    else if (gesture === 'TRIPLE_BLINK') action = 'SWITCH SECTION TAB (1 -> 2 -> 3)';

    return { allowed: true, action };
  }
}

function runNodeTestSuite() {
  if (!fs.existsSync(DATASET_PATH)) {
    console.error(`Dataset not found at: ${DATASET_PATH}`);
    process.exit(1);
  }

  const dataset = JSON.parse(fs.readFileSync(DATASET_PATH, 'utf8'));
  const dsp = new FirmwareDSPEmulator(80.0, 100.0, 0.12);
  const frontend = new FrontendEventCoordinator(900);

  console.log('\n==========================================================================================');
  console.log(' 👁️  REVOICE NODE.JS EYE POSITION & GESTURE TEST SUITE  👁️');
  console.log('==========================================================================================');
  console.log(` Dataset: ${dataset.metadata.name} | Total Test Cases: ${dataset.cases.length}`);
  console.log('==========================================================================================\n');

  let passedCount = 0;

  dataset.cases.forEach((caseItem, idx) => {
    const { case_id, category, expected_gesture, channels } = caseItem;
    const ch0 = channels.ch0_horizontal;
    const ch1 = channels.ch1_vertical;

    dsp.reset();

    let dspEvents = [];
    if (case_id.includes('RETURN_RIGHT_TO_CENTER')) {
      frontend.lastDirGesture = 'LOOK_RIGHT';
      frontend.lastDirTime = 0;
      dsp.lastEyeMovement = 0;
      dspEvents = dsp.processWindow(ch0, ch1, 500);
    } else if (case_id.includes('RETURN_LEFT_TO_CENTER')) {
      frontend.lastDirGesture = 'LOOK_LEFT';
      frontend.lastDirTime = 0;
      dsp.lastEyeMovement = 0;
      dspEvents = dsp.processWindow(ch0, ch1, 500);
    } else {
      frontend.lastDirGesture = null;
      frontend.lastDirTime = -5000;
      dspEvents = dsp.processWindow(ch0, ch1, 0);
    }

    let finalGesture = 'REST';
    let finalAction = 'Maintain current selection';

    if (dspEvents.length > 0) {
      dspEvents.forEach(ev => {
        const res = frontend.processGesture(ev.gesture, ev.timeMs);
        if (res.allowed) {
          finalGesture = ev.gesture;
          finalAction = res.action;
        } else {
          finalGesture = 'REST (Suppressed)';
          finalAction = res.action;
        }
      });
    }

    let passed = false;
    if (expected_gesture === 'REST') {
      passed = (finalGesture === 'REST' || finalGesture === 'REST (Suppressed)');
    } else {
      passed = (finalGesture === expected_gesture);
    }

    if (passed) passedCount++;

    const statusBadge = passed ? '✅ PASS' : '❌ FAIL';
    const num = (idx + 1).toString().padStart(2, '0');
    console.log(`[${num}/21] ${statusBadge} | ${case_id.padEnd(28)} | ${category.padEnd(20)} | Expected: ${expected_gesture.padEnd(12)} -> Detected: ${finalGesture}`);
  });

  console.log('\n==========================================================================================');
  console.log(`  SUMMARY: ${passedCount}/${dataset.cases.length} PASSED (${((passedCount / dataset.cases.length) * 100).toFixed(1)}%)`);
  console.log('==========================================================================================\n');

  return passedCount === dataset.cases.length;
}

if (require.main === module) {
  const allPassed = runNodeTestSuite();
  process.exit(allPassed ? 0 : 1);
}

module.exports = { runNodeTestSuite };
