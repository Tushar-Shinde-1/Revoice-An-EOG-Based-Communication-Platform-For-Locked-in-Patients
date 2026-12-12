"""
ReVoice Platform - Comprehensive Eye Position & Gesture Test Suite Runner
Tests and evaluates all 21 eye positions, saccades, blinks, and boundary conditions
against the dual-channel firmware DSP pipeline, blink state machine,
and frontend Event Coordinator (Directional Lockout & Action Router).
"""

import json
import math
import sys
import os

class FirmwareDSPEmulator:
    """Emulates ESP32 firmware DSP: baseline subtraction, low-pass filter, and state machine."""
    def __init__(self, h_thresh=80.0, v_thresh=100.0, alpha=0.12):
        self.h_thresh = h_thresh
        self.v_thresh = v_thresh
        self.alpha = alpha
        self.reset()

    def reset(self):
        self.h_filtered = 0.0
        self.v_filtered = 0.0
        self.blink_count = 0
        self.first_blink_time = 0
        self.second_blink_time = 0
        self.last_blink_time = -5000
        self.last_eye_movement = -5000  # Initialized well in the past (post-calibration state)
        self.detected_events = []

    def process_window(self, ch0, ch1, time_offset_ms=0, simulate_time=True):
        """Processes 200 samples at 500 Hz (2 ms per sample)."""
        events = []
        n = len(ch0)
        dt_ms = 2  # 500 Hz

        for i in range(n):
            current_time = time_offset_ms + (i * dt_ms)

            # Low-pass filter
            self.h_filtered = self.h_filtered + self.alpha * (ch0[i] - self.h_filtered)
            self.v_filtered = self.v_filtered + self.alpha * (ch1[i] - self.v_filtered)

            # 1. Horizontal saccade detection (Aligned with electrode polarity)
            if (current_time - self.last_eye_movement) > 450:
                if self.h_filtered < -self.h_thresh:
                    events.append({"gesture": "LOOK_LEFT", "time_ms": current_time, "val": self.h_filtered})
                    self.last_eye_movement = current_time
                elif self.h_filtered > self.h_thresh:
                    events.append({"gesture": "LOOK_RIGHT", "time_ms": current_time, "val": self.h_filtered})
                    self.last_eye_movement = current_time

            # 2. Blink detection
            blink_detected = (abs(self.v_filtered) > self.v_thresh) and \
                             ((current_time - self.last_blink_time) >= 220)

            if blink_detected:
                self.last_blink_time = current_time

                if self.blink_count == 0:
                    self.first_blink_time = current_time
                    self.blink_count = 1
                elif self.blink_count == 1 and (current_time - self.first_blink_time) <= 750:
                    self.second_blink_time = current_time
                    self.blink_count = 2
                elif self.blink_count == 2 and (current_time - self.second_blink_time) <= 650:
                    events.append({"gesture": "TRIPLE_BLINK", "time_ms": current_time, "val": self.v_filtered})
                    self.blink_count = 0
                else:
                    self.first_blink_time = current_time
                    self.blink_count = 1

            # Check double blink timeout (no 3rd blink arrived within 650 ms)
            if self.blink_count == 2 and (current_time - self.second_blink_time) > 650:
                events.append({"gesture": "DOUBLE_BLINK", "time_ms": current_time, "val": self.v_filtered})
                self.blink_count = 0

            # Single blink timeout -> Silently discard (zero accidental trigger)
            if self.blink_count == 1 and (current_time - self.first_blink_time) > 750:
                self.blink_count = 0

        # Post-window time resolution (simulates subsequent loop ticks while eyes rest)
        # Allows double-blink confirmation window (650ms after 2nd blink) or single blink timeout to resolve
        post_time = time_offset_ms + (n * dt_ms)
        for t_step in range(post_time, post_time + 750, 10):
            # Check double blink timeout
            if self.blink_count == 2 and (t_step - self.second_blink_time) > 650:
                events.append({"gesture": "DOUBLE_BLINK", "time_ms": t_step, "val": self.v_filtered})
                self.blink_count = 0
                break
            # Check single blink timeout
            if self.blink_count == 1 and (t_step - self.first_blink_time) > 750:
                self.blink_count = 0
                break

        return events


class FrontendEventCoordinator:
    """Emulates App.tsx and eyeInputManager.ts logic (Directional lockout & Action mapping)."""
    def __init__(self, lockout_ms=900):
        self.lockout_ms = lockout_ms
        self.last_dir_gesture = None
        self.last_dir_time = 0

    def process_gesture(self, gesture, timestamp_ms):
        # 1. Directional lockout check
        if (gesture == "LOOK_LEFT" and self.last_dir_gesture == "LOOK_RIGHT") or \
           (gesture == "LOOK_RIGHT" and self.last_dir_gesture == "LOOK_LEFT"):
            if (timestamp_ms - self.last_dir_time) < self.lockout_ms:
                return {"allowed": False, "reason": "SUPPRESSED_BY_DIRECTIONAL_LOCKOUT", "action": "None (Held position)"}

        if gesture in ["LOOK_LEFT", "LOOK_RIGHT"]:
            self.last_dir_gesture = gesture
            self.last_dir_time = timestamp_ms

        # 2. Action routing (matches current updated ReVoice mapping)
        if gesture == "LOOK_LEFT":
            action = "Navigate Left / Decrement Focus"
        elif gesture == "LOOK_RIGHT":
            action = "Navigate Right / Increment Focus"
        elif gesture == "DOUBLE_BLINK":
            action = "SELECT / Speak item aloud (TTS)"
        elif gesture == "TRIPLE_BLINK":
            action = "SWITCH SECTION TAB (1 -> 2 -> 3)"
        else:
            action = "None (REST)"

        return {"allowed": True, "action": action}


def run_all_tests(dataset_path="ml/test_dataset_all_eye_positions.json"):
    if not os.path.exists(dataset_path):
        from generate_test_suite_dataset import generate_full_test_dataset
        generate_full_test_dataset(dataset_path)

    with open(dataset_path, "r") as f:
        data = json.load(f)

    dsp = FirmwareDSPEmulator(h_thresh=80.0, v_thresh=100.0, alpha=0.12)
    frontend = FrontendEventCoordinator(lockout_ms=900)

    print("\n" + "=" * 90)
    print(" 👁️  REVOICE COMPREHENSIVE EYE POSITION & GESTURE TEST SUITE  👁️")
    print("=" * 90)
    print(f" Dataset: {data['metadata']['name']} (v{data['metadata']['version']})")
    print(f" Sample Rate: {data['metadata']['sample_rate_hz']} Hz | Total Test Cases: {len(data['cases'])}")
    print("=" * 90 + "\n")

    results = []
    passed_count = 0

    for idx, case in enumerate(data["cases"], 1):
        case_id = case["case_id"]
        name = case["name"]
        category = case["category"]
        expected_gesture = case["expected_gesture"]
        ch0 = case["channels"]["ch0_horizontal"]
        ch1 = case["channels"]["ch1_vertical"]

        # Run DSP
        dsp.reset()

        # Handle return-to-center special setup (simulate prior directional state within lockout window)
        if "RETURN_RIGHT_TO_CENTER" in case_id:
            frontend.last_dir_gesture = "LOOK_RIGHT"
            frontend.last_dir_time = 0   # Prior right saccade happened at t=0
            dsp.last_eye_movement = 0    # 500ms has elapsed since prior saccade (past 450ms firmware debounce)
            dsp_events = dsp.process_window(ch0, ch1, time_offset_ms=500)
        elif "RETURN_LEFT_TO_CENTER" in case_id:
            frontend.last_dir_gesture = "LOOK_LEFT"
            frontend.last_dir_time = 0   # Prior left saccade happened at t=0
            dsp.last_eye_movement = 0
            dsp_events = dsp.process_window(ch0, ch1, time_offset_ms=500)
        else:
            # Independent unit test - fresh coordinator state
            frontend.last_dir_gesture = None
            frontend.last_dir_time = -5000
            dsp_events = dsp.process_window(ch0, ch1, time_offset_ms=0)

        # Evaluate through frontend
        final_gesture = "REST"
        final_action = "Maintain current state"

        if dsp_events:
            for ev in dsp_events:
                res = frontend.process_gesture(ev["gesture"], ev["time_ms"])
                if res["allowed"]:
                    final_gesture = ev["gesture"]
                    final_action = res["action"]
                else:
                    final_gesture = "REST (Suppressed)"
                    final_action = res["action"]
        else:
            final_gesture = "REST"
            final_action = "Maintain current state"

        # Verification logic
        if expected_gesture == "REST":
            passed = (final_gesture in ["REST", "REST (Suppressed)"])
        else:
            passed = (final_gesture == expected_gesture)

        if passed:
            passed_count += 1

        status_str = "✅ PASS" if passed else "❌ FAIL"

        results.append({
            "idx": idx,
            "case_id": case_id,
            "name": name,
            "category": category,
            "expected_gesture": expected_gesture,
            "detected_gesture": final_gesture,
            "final_action": final_action,
            "h_peak": case["metrics"]["h_peak_uV"],
            "v_peak": case["metrics"]["v_peak_uV"],
            "passed": passed
        })

        print(f"[{idx:02d}/21] {status_str} | {case_id:<28} | {category:<20} | Exp: {expected_gesture:<12} -> Det: {final_gesture:<12}")

    print("\n" + "=" * 90)
    print(f"  TEST SUMMARY: {passed_count}/{len(data['cases'])} PASSED ({(passed_count/len(data['cases']))*100:.1f}%)")
    print("=" * 90)

    # Save detailed test report
    report_path = "ml/test_execution_report.json"
    with open(report_path, "w") as f:
        json.dump({
            "summary": {
                "total": len(data["cases"]),
                "passed": passed_count,
                "failed": len(data["cases"]) - passed_count,
                "pass_rate_percent": round((passed_count / len(data["cases"])) * 100, 2)
            },
            "results": results
        }, f, indent=2)

    print(f"\n📊 Detailed test report saved to: {report_path}\n")
    return passed_count == len(data["cases"])

if __name__ == "__main__":
    success = run_all_tests()
    sys.exit(0 if success else 1)
