"""
Revoice Platform - Comprehensive Eye Position & Gesture Test Dataset Generator
Generates realistic, physiologically accurate dual-channel EOG signals at 500 Hz
covering all 21 discrete eye positions, saccades, blinks, compound movements, and edge cases.
"""

import json
import os
import numpy as np

SAMPLE_RATE = 500  # 500 Hz
WINDOW_SIZE = 200  # 200 samples = 400 ms per window

def create_noise(length, std=3.0):
    return np.random.normal(0, std, length)

def generate_case(case_id, name, category, description, expected_gesture, expected_action):
    """Generates dual-channel EOG waveform (CH0: Horizontal, CH1: Vertical) for a specific eye position case."""
    ch0 = create_noise(WINDOW_SIZE, std=2.5)  # Horizontal
    ch1 = create_noise(WINDOW_SIZE, std=2.5)  # Vertical

    # 1. REST & FORWARD NEUTRAL GAZE
    if case_id == "TC01_REST_PERFECT":
        pass  # Just micro-fluctuations around baseline

    elif case_id == "TC02_REST_DRIFT":
        # Slow baseline wander (0.5 Hz ocular drift)
        t = np.linspace(0, 1, WINDOW_SIZE)
        ch0 += 8.0 * np.sin(2 * np.pi * 0.5 * t)
        ch1 += 6.0 * np.cos(2 * np.pi * 0.4 * t)

    elif case_id == "TC03_REST_POWERLINE_HUM":
        # 50 Hz AC interference from mains
        t = np.linspace(0, WINDOW_SIZE / SAMPLE_RATE, WINDOW_SIZE)
        hum = 6.0 * np.sin(2 * np.pi * 50.0 * t)
        ch0 += hum
        ch1 += hum

    # 2. LOOK LEFT SACCADES
    elif case_id == "TC04_LOOK_LEFT_CRISP":
        # Rapid negative horizontal saccade
        start = 40
        dur = 90
        t = np.linspace(0, np.pi, dur)
        ch0[start:start+dur] -= 145.0 * np.sin(t)
        ch1 += create_noise(WINDOW_SIZE, std=2.0)

    elif case_id == "TC05_LOOK_LEFT_SUBTLE":
        # Subtle left saccade near threshold
        start = 50
        dur = 80
        t = np.linspace(0, np.pi, dur)
        ch0[start:start+dur] -= 95.0 * np.sin(t)

    elif case_id == "TC06_SUSTAINED_LEFT_GAZE":
        # Eye turns left and stays held left across the window
        start = 30
        dur = 40
        t = np.linspace(0, np.pi / 2, dur)
        ch0[start:start+dur] -= 140.0 * np.sin(t)
        ch0[start+dur:] = -140.0 + create_noise(WINDOW_SIZE - (start + dur), std=4.0)

    # 3. LOOK RIGHT SACCADES
    elif case_id == "TC07_LOOK_RIGHT_CRISP":
        # Rapid positive horizontal saccade
        start = 40
        dur = 90
        t = np.linspace(0, np.pi, dur)
        ch0[start:start+dur] += 150.0 * np.sin(t)
        ch1 += create_noise(WINDOW_SIZE, std=2.0)

    elif case_id == "TC08_LOOK_RIGHT_SUBTLE":
        # Subtle right saccade near threshold
        start = 50
        dur = 80
        t = np.linspace(0, np.pi, dur)
        ch0[start:start+dur] += 95.0 * np.sin(t)

    elif case_id == "TC09_SUSTAINED_RIGHT_GAZE":
        # Eye turns right and stays held right
        start = 30
        dur = 40
        t = np.linspace(0, np.pi / 2, dur)
        ch0[start:start+dur] += 145.0 * np.sin(t)
        ch0[start+dur:] = 145.0 + create_noise(WINDOW_SIZE - (start + dur), std=4.0)

    # 4. RETURN-TO-CENTER REBOUNDS (LOCKOUT VERIFICATION)
    elif case_id == "TC10_RETURN_RIGHT_TO_CENTER":
        # Eye was looking right; in this window it snaps back to center and rebounds negative (-110uV).
        # Without frontend lockout (900ms), this negative rebound would fire an accidental LOOK_LEFT.
        # Frontend Directional Lockout must suppress it, keeping the user on their chosen item.
        dur = 70
        t = np.linspace(0, np.pi, dur)
        ch0[:30] = 30.0 + create_noise(30, 2.0)
        ch0[30:30+dur] = -110.0 * np.sin(t)  # Rebound dip past -80uV threshold
        ch0[30+dur:] = create_noise(WINDOW_SIZE - (30 + dur), 2.5)

    elif case_id == "TC11_RETURN_LEFT_TO_CENTER":
        # Eye was looking left; in this window it snaps back to center and rebounds positive (+110uV).
        # Without frontend lockout (900ms), this positive rebound would fire an accidental LOOK_RIGHT.
        # Frontend Directional Lockout must suppress it, keeping the user on their chosen item.
        dur = 70
        t = np.linspace(0, np.pi, dur)
        ch0[:30] = -30.0 + create_noise(30, 2.0)
        ch0[30:30+dur] = 110.0 * np.sin(t)   # Rebound spike past +80uV threshold
        ch0[30+dur:] = create_noise(WINDOW_SIZE - (30 + dur), 2.5)

    # 5. INVOLUNTARY SINGLE BLINKS (SUPPRESSION)
    elif case_id == "TC12_SINGLE_BLINK_NORMAL":
        # Single crisp vertical deflection
        peak = 90
        for i in range(WINDOW_SIZE):
            s = np.exp(-((i - peak) / 7.5) ** 2)
            ch1[i] += 185.0 * s
            ch0[i] += 15.0 * s  # Natural anatomical cross-talk

    elif case_id == "TC13_SINGLE_BLINK_HARD_SQUEEZE":
        # Intense forced blink with muscle tremor
        peak = 80
        for i in range(WINDOW_SIZE):
            s = np.exp(-((i - peak) / 12.0) ** 2)
            ch1[i] += 260.0 * s
            ch0[i] += 30.0 * s

    # 6. DOUBLE BLINKS (SELECTION / SPEAK)
    elif case_id == "TC14_DOUBLE_BLINK_STANDARD":
        # Two distinct intentional blinks with 300 ms (150 samples) spacing
        p1 = 30
        p2 = 175  # 145 samples = 290 ms spacing (> 220 ms debounce)
        for i in range(WINDOW_SIZE):
            s1 = np.exp(-((i - p1) / 7.0) ** 2)
            s2 = np.exp(-((i - p2) / 7.0) ** 2)
            ch1[i] += 190.0 * s1 + 185.0 * s2
            ch0[i] += 16.0 * s1 + 16.0 * s2

    elif case_id == "TC15_DOUBLE_BLINK_SLOW":
        # Two blinks at the edge of the 750 ms window (tested with continuous extension)
        p1 = 25
        p2 = 180  # 155 samples = 310 ms spacing
        for i in range(WINDOW_SIZE):
            s1 = np.exp(-((i - p1) / 7.0) ** 2)
            s2 = np.exp(-((i - p2) / 7.0) ** 2)
            ch1[i] += 180.0 * s1 + 175.0 * s2

    # 7. TRIPLE BLINKS (SECTION TRAVELING)
    # A true 3-blink sequence with 240ms spacing spans ~550ms (275 samples at 500Hz)
    elif case_id == "TC16_TRIPLE_BLINK_STANDARD":
        # Three rhythmic blinks spanning 300 samples (streamed to DSP)
        extra_len = 320
        ch0 = create_noise(extra_len, std=2.5)
        ch1 = create_noise(extra_len, std=2.5)
        p1 = 30   # 60 ms
        p2 = 160  # 320 ms (gap = 260 ms > 220 debounce)
        p3 = 290  # 580 ms (gap = 260 ms <= 650 window)
        for i in range(extra_len):
            s1 = np.exp(-((i - p1) / 6.0) ** 2)
            s2 = np.exp(-((i - p2) / 6.0) ** 2)
            s3 = np.exp(-((i - p3) / 6.0) ** 2)
            ch1[i] += 180.0 * s1 + 185.0 * s2 + 175.0 * s3
            ch0[i] += 14.0 * s1 + 14.0 * s2 + 14.0 * s3

    elif case_id == "TC17_TRIPLE_BLINK_RAPID":
        # Three rapid blinks with 230ms spacing (just above 220ms debounce limit)
        extra_len = 300
        ch0 = create_noise(extra_len, std=2.5)
        ch1 = create_noise(extra_len, std=2.5)
        p1 = 25   # 50 ms
        p2 = 145  # 290 ms (gap = 240 ms)
        p3 = 265  # 530 ms (gap = 240 ms)
        for i in range(extra_len):
            s1 = np.exp(-((i - p1) / 5.5) ** 2)
            s2 = np.exp(-((i - p2) / 5.5) ** 2)
            s3 = np.exp(-((i - p3) / 5.5) ** 2)
            ch1[i] += 175.0 * s1 + 170.0 * s2 + 180.0 * s3

    # 8. TIMING BOUNDARIES
    elif case_id == "TC18_DELAYED_BLINK_PAIR":
        # Two blinks separated by > 750 ms (1st blink at sample 25; 2nd blink not in this window or at tail)
        # Should NOT trigger double blink
        p1 = 30
        for i in range(WINDOW_SIZE):
            s1 = np.exp(-((i - p1) / 7.0) ** 2)
            ch1[i] += 185.0 * s1

    # 9. COMPOUND OCULAR MOVEMENTS
    elif case_id == "TC19_LOOK_LEFT_WITH_BLINK":
        # Looking left while simultaneously blinking
        start = 30
        dur = 100
        t = np.linspace(0, np.pi, dur)
        ch0[start:start+dur] -= 135.0 * np.sin(t)
        b = 80
        for i in range(WINDOW_SIZE):
            s = np.exp(-((i - b) / 7.0) ** 2)
            ch1[i] += 180.0 * s

    elif case_id == "TC20_LOOK_RIGHT_WITH_BLINK":
        # Looking right while simultaneously blinking
        start = 30
        dur = 100
        t = np.linspace(0, np.pi, dur)
        ch0[start:start+dur] += 135.0 * np.sin(t)
        b = 80
        for i in range(WINDOW_SIZE):
            s = np.exp(-((i - b) / 7.0) ** 2)
            ch1[i] += 180.0 * s

    # 10. NOISE & IMPEDANCE ARTIFACTS
    elif case_id == "TC21_FACIAL_EMG_CHATTER":
        # High frequency facial/jaw clenching noise (40-100 Hz high amplitude)
        t = np.linspace(0, 1, WINDOW_SIZE)
        emg = 45.0 * np.sin(2 * np.pi * 75.0 * t) + 30.0 * np.sin(2 * np.pi * 120.0 * t)
        ch0 += emg + create_noise(WINDOW_SIZE, std=15.0)
        ch1 += emg + create_noise(WINDOW_SIZE, std=15.0)

    # Compute descriptive metrics
    h_peak = float(np.max(np.abs(ch0)))
    v_peak = float(np.max(np.abs(ch1)))
    rms = float(np.sqrt(np.mean(ch0**2 + ch1**2)))

    return {
        "case_id": case_id,
        "name": name,
        "category": category,
        "description": description,
        "expected_gesture": expected_gesture,
        "expected_action": expected_action,
        "metrics": {
            "h_peak_uV": round(h_peak, 2),
            "v_peak_uV": round(v_peak, 2),
            "rms_uV": round(rms, 2)
        },
        "channels": {
            "ch0_horizontal": [round(float(x), 2) for x in ch0],
            "ch1_vertical": [round(float(x), 2) for x in ch1]
        }
    }


def generate_full_test_dataset(output_path="ml/test_dataset_all_eye_positions.json"):
    test_cases_defs = [
        ("TC01_REST_PERFECT", "Neutral Forward Gaze (Quiet)", "Rest / Baseline", "Patient looking straight ahead with no eye movement", "REST", "Maintain current selection"),
        ("TC02_REST_DRIFT", "Neutral Gaze with Slow Drift", "Rest / Baseline", "Slow biological 0.5Hz baseline wander while eyes remain forward", "REST", "Maintain current selection"),
        ("TC03_REST_POWERLINE_HUM", "Neutral Gaze with 50Hz Mains Hum", "Noise Immunity", "Patient resting forward with ambient 50Hz electrical hum", "REST", "Filter noise, maintain selection"),
        
        ("TC04_LOOK_LEFT_CRISP", "Look Left (Standard Saccade)", "Horizontal Saccade", "Fast crisp intentional eye movement to the left", "LOOK_LEFT", "Navigate to previous menu item"),
        ("TC05_LOOK_LEFT_SUBTLE", "Look Left (Subtle/Gentle Saccade)", "Horizontal Saccade", "Gentle or fatigued left gaze shift", "LOOK_LEFT", "Navigate to previous menu item"),
        ("TC06_SUSTAINED_LEFT_GAZE", "Sustained Left Gaze", "Sustained Navigation", "Patient holds gaze to the left for multiple debounce cycles", "LOOK_LEFT", "Continuous auto-scroll left"),
        
        ("TC07_LOOK_RIGHT_CRISP", "Look Right (Standard Saccade)", "Horizontal Saccade", "Fast crisp intentional eye movement to the right", "LOOK_RIGHT", "Navigate to next menu item"),
        ("TC08_LOOK_RIGHT_SUBTLE", "Look Right (Subtle/Gentle Saccade)", "Horizontal Saccade", "Gentle or fatigued right gaze shift", "LOOK_RIGHT", "Navigate to next menu item"),
        ("TC09_SUSTAINED_RIGHT_GAZE", "Sustained Right Gaze", "Sustained Navigation", "Patient holds gaze to the right for multiple debounce cycles", "LOOK_RIGHT", "Continuous auto-scroll right"),
        
        ("TC10_RETURN_RIGHT_TO_CENTER", "Return from Right to Center", "Lockout Protection", "Eye snaps back to center from right (negative rebound overshoot)", "REST", "Suppress false LOOK_LEFT via 900ms lockout"),
        ("TC11_RETURN_LEFT_TO_CENTER", "Return from Left to Center", "Lockout Protection", "Eye snaps back to center from left (positive rebound overshoot)", "REST", "Suppress false LOOK_RIGHT via 900ms lockout"),
        
        ("TC12_SINGLE_BLINK_NORMAL", "Involuntary Single Blink", "Safety Suppression", "Normal spontaneous eyelid closure (single blink)", "REST", "Silently discard (Zero accidental trigger)"),
        ("TC13_SINGLE_BLINK_HARD_SQUEEZE", "Forced Eye Squeeze / Hard Blink", "Safety Suppression", "Intense single eyelid squeeze with high amplitude spike", "REST", "Silently discard single blink"),
        
        ("TC14_DOUBLE_BLINK_STANDARD", "Double Blink (Rhythmic)", "Intentional Selection", "Two distinct intentional blinks within 750ms window", "DOUBLE_BLINK", "SELECT / Speak item aloud (TTS)"),
        ("TC15_DOUBLE_BLINK_SLOW", "Double Blink (Slow Cadence)", "Intentional Selection", "Two blinks spaced 650ms apart near maximum window", "DOUBLE_BLINK", "SELECT / Speak item aloud (TTS)"),
        
        ("TC16_TRIPLE_BLINK_STANDARD", "Triple Blink (Standard Cadence)", "Section Navigation", "Three distinct intentional blinks within window", "TRIPLE_BLINK", "Switch section tab (1 -> 2 -> 3)"),
        ("TC17_TRIPLE_BLINK_RAPID", "Triple Blink (Rapid Cadence)", "Section Navigation", "Three rapid blinks close to debounce boundary", "TRIPLE_BLINK", "Switch section tab (1 -> 2 -> 3)"),
        
        ("TC18_DELAYED_BLINK_PAIR", "Isolated Blinks (>750ms spacing)", "Timeout Protection", "Two blinks separated by >750ms timeout window", "REST", "Reset state, do NOT trigger Double Blink"),
        
        ("TC19_LOOK_LEFT_WITH_BLINK", "Look Left + Simultaneous Blink", "Compound Gesture", "Saccadic left gaze shift accompanied by an involuntary blink", "LOOK_LEFT", "Register LOOK_LEFT, discard single blink"),
        ("TC20_LOOK_RIGHT_WITH_BLINK", "Look Right + Simultaneous Blink", "Compound Gesture", "Saccadic right gaze shift accompanied by an involuntary blink", "LOOK_RIGHT", "Register LOOK_RIGHT, discard single blink"),
        
        ("TC21_FACIAL_EMG_CHATTER", "Facial Muscle Clenching (EMG)", "Artifact Immunity", "High frequency 75Hz electrical muscle noise from teeth clenching", "REST", "Low-pass filter out high frequency chatter")
    ]

    dataset = {
        "metadata": {
            "name": "ReVoice Comprehensive Eye Position Test Suite",
            "version": "2.0.0",
            "sample_rate_hz": SAMPLE_RATE,
            "window_size_samples": WINDOW_SIZE,
            "duration_per_window_sec": WINDOW_SIZE / SAMPLE_RATE,
            "total_test_cases": len(test_cases_defs),
            "channels": ["CH0 (Horizontal Saccades)", "CH1 (Vertical Blinks)"]
        },
        "cases": []
    }

    for case_def in test_cases_defs:
        record = generate_case(*case_def)
        dataset["cases"].append(record)

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, "w") as f:
        json.dump(dataset, f, indent=2)

    print(f"✅ Generated {len(dataset['cases'])} test cases in: {output_path}")
    return dataset

if __name__ == "__main__":
    generate_full_test_dataset()
