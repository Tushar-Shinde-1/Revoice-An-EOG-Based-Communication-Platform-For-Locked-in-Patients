"""
Hardware-Conditioned Synthetic EOG Generator for Revoice (Module 2)

Generates realistic dual-channel (CH0: Horizontal, CH1: Vertical) EOG windows
strictly conditioned on the practical hardware specifications and detection rules
defined in `firmware/EOG_EEG_BLE_Control.ino` and `backend/models/Settings.js`
WITHOUT modifying any existing hardware specifications:
  - Raw acquisition rate: 500 Hz (1.0s = 500 samples), resampled to 200 pts (200 Hz)
  - Exponential low-pass filter: alpha = 0.12
  - HORIZONTAL_THRESHOLD = 80.0  (saccades exceed 80 after filtering)
  - BLINK_THRESHOLD      = 100.0 (blinks exceed 100 after filtering)
  - BLINK_DEBOUNCE_MS    = 220   (minimum inter-blink interval)
  - DOUBLE_BLINK_MS      = 750   (max 1st->2nd blink gap)
  - TRIPLE_BLINK_MS      = 650   (max 2nd->3rd blink gap)
  - Involuntary single blinks and sub-threshold micro-movements are included
    in the REST class so the 1D CNN learns to reject accidental triggers.
"""

import os
import json
import argparse
from datetime import datetime, timezone
import numpy as np

# Exact hardware parameters (read-only mirror of firmware constants)
HW_SAMPLE_RATE = 500
TARGET_WINDOW_SIZE = 200
TARGET_SAMPLE_RATE = 200
LOWPASS_ALPHA = 0.12
HORIZONTAL_THRESHOLD = 80.0
BLINK_THRESHOLD = 100.0
BLINK_DEBOUNCE_MS = 220
DOUBLE_BLINK_MS = 750
TRIPLE_BLINK_MS = 650

CLASSES = ["LOOK_LEFT", "LOOK_RIGHT", "DOUBLE_BLINK", "TRIPLE_BLINK", "REST"]
GESTURE_CODES = {
    "LOOK_LEFT": "L",
    "LOOK_RIGHT": "R",
    "DOUBLE_BLINK": "D",
    "TRIPLE_BLINK": "T",
    "REST": "N",
}


def apply_firmware_lowpass(signal: np.ndarray, alpha: float = LOWPASS_ALPHA) -> np.ndarray:
    """Applies the exact exponential smoothing filter used in firmware."""
    filtered = np.zeros_like(signal, dtype=np.float32)
    prev = 0.0
    for i in range(len(signal)):
        prev = prev + alpha * (signal[i] - prev)
        filtered[i] = prev
    return filtered


def resample_to_window(signal_500hz: np.ndarray, target_len: int = TARGET_WINDOW_SIZE) -> np.ndarray:
    x_old = np.linspace(0.0, 1.0, len(signal_500hz))
    x_new = np.linspace(0.0, 1.0, target_len)
    return np.interp(x_new, x_old, signal_500hz)


def add_blink_pulse(arr: np.ndarray, center_ms: float, amp: float, width_ms: float) -> None:
    """Adds a realistic asymmetric blink waveform at center_ms (500 Hz grid)."""
    t_ms = np.arange(len(arr)) * (1000.0 / HW_SAMPLE_RATE)
    # Fast rise, slightly slower eyelid reopening
    sigma = np.where(t_ms < center_ms, width_ms * 0.8, width_ms * 1.15)
    arr += amp * np.exp(-0.5 * ((t_ms - center_ms) / sigma) ** 2)


def add_saccade(arr: np.ndarray, start_ms: float, dur_ms: float, amp: float) -> None:
    """Adds a realistic EOG saccade + fixation + return curve on a 500 Hz grid."""
    t_ms = np.arange(len(arr)) * (1000.0 / HW_SAMPLE_RATE)
    end_ms = start_ms + dur_ms
    mask = (t_ms >= start_ms) & (t_ms <= end_ms)
    phase = (t_ms[mask] - start_ms) / max(dur_ms, 1.0)
    # Smooth step-plateau-return morphology typical of horizontal saccades
    arr[mask] += amp * np.sin(np.pi * phase) ** 0.75


def simulate_window(label: str, rng: np.random.Generator):
    n_raw = HW_SAMPLE_RATE  # 1.0 second = 500 samples
    t_sec = np.linspace(0.0, 1.0, n_raw)

    # Realistic baseline wander + 50Hz mains ripple + thermal/EMG noise
    drift_h = rng.uniform(2.0, 8.0) * np.sin(2 * np.pi * rng.uniform(0.3, 1.2) * t_sec + rng.uniform(0, 6.28))
    drift_v = rng.uniform(2.0, 8.0) * np.sin(2 * np.pi * rng.uniform(0.3, 1.2) * t_sec + rng.uniform(0, 6.28))
    hum_h = rng.uniform(1.0, 4.0) * np.sin(2 * np.pi * 50.0 * t_sec + rng.uniform(0, 6.28))
    hum_v = rng.uniform(1.0, 4.0) * np.sin(2 * np.pi * 50.0 * t_sec + rng.uniform(0, 6.28))

    raw_h = drift_h + hum_h + rng.normal(0.0, rng.uniform(4.0, 9.0), n_raw)
    raw_v = drift_v + hum_v + rng.normal(0.0, rng.uniform(4.0, 9.0), n_raw)

    if label == "LOOK_LEFT":
        amp = rng.uniform(HORIZONTAL_THRESHOLD + 25.0, 210.0)
        start_ms = rng.uniform(120.0, 320.0)
        dur_ms = rng.uniform(280.0, 540.0)
        add_saccade(raw_h, start_ms, dur_ms, -amp)
        # Mild vertical cross-talk
        add_saccade(raw_v, start_ms, dur_ms, rng.uniform(-12.0, 12.0))

    elif label == "LOOK_RIGHT":
        amp = rng.uniform(HORIZONTAL_THRESHOLD + 25.0, 210.0)
        start_ms = rng.uniform(120.0, 320.0)
        dur_ms = rng.uniform(280.0, 540.0)
        add_saccade(raw_h, start_ms, dur_ms, +amp)
        add_saccade(raw_v, start_ms, dur_ms, rng.uniform(-12.0, 12.0))

    elif label == "DOUBLE_BLINK":
        # Two blinks separated by [BLINK_DEBOUNCE_MS, min(520, DOUBLE_BLINK_MS)] inside 1s window
        gap_ms = rng.uniform(BLINK_DEBOUNCE_MS + 35.0, min(520.0, DOUBLE_BLINK_MS - 30.0))
        b1_ms = rng.uniform(140.0, 860.0 - gap_ms)
        b2_ms = b1_ms + gap_ms
        for b_ms in (b1_ms, b2_ms):
            amp = rng.uniform(BLINK_THRESHOLD + 45.0, 290.0)
            w_ms = rng.uniform(26.0, 42.0)
            add_blink_pulse(raw_v, b_ms, amp, w_ms)
            add_blink_pulse(raw_h, b_ms, amp * rng.uniform(0.06, 0.14), w_ms)

    elif label == "TRIPLE_BLINK":
        # Three blinks respecting BLINK_DEBOUNCE_MS <= dt <= TRIPLE_BLINK_MS inside 1s window
        gap12 = rng.uniform(BLINK_DEBOUNCE_MS + 15.0, 350.0)
        gap23 = rng.uniform(BLINK_DEBOUNCE_MS + 15.0, min(350.0, TRIPLE_BLINK_MS - 30.0))
        max_b1 = max(110.0, 890.0 - (gap12 + gap23))
        b1_ms = rng.uniform(90.0, max_b1)
        b2_ms = b1_ms + gap12
        b3_ms = b2_ms + gap23
        for b_ms in (b1_ms, b2_ms, b3_ms):
            amp = rng.uniform(BLINK_THRESHOLD + 40.0, 280.0)
            w_ms = rng.uniform(22.0, 36.0)
            add_blink_pulse(raw_v, b_ms, amp, w_ms)
            add_blink_pulse(raw_h, b_ms, amp * rng.uniform(0.05, 0.12), w_ms)

    elif label == "REST":
        # Mix of: (a) pure baseline, (b) sub-threshold eye drift (<80), (c) involuntary single blink
        mode = rng.choice(["baseline", "subthreshold", "single_blink"], p=[0.35, 0.30, 0.35])
        if mode == "subthreshold":
            sub_amp = rng.uniform(18.0, HORIZONTAL_THRESHOLD * 0.65) * rng.choice([-1.0, 1.0])
            add_saccade(raw_h, rng.uniform(150.0, 400.0), rng.uniform(180.0, 380.0), sub_amp)
        elif mode == "single_blink":
            b_ms = rng.uniform(180.0, 820.0)
            amp = rng.uniform(BLINK_THRESHOLD + 30.0, 250.0)
            w_ms = rng.uniform(26.0, 42.0)
            add_blink_pulse(raw_v, b_ms, amp, w_ms)
            add_blink_pulse(raw_h, b_ms, amp * rng.uniform(0.05, 0.12), w_ms)

    # Apply exact firmware low-pass smoothing and resample to 200 points (200 Hz)
    filt_h = apply_firmware_lowpass(raw_h, LOWPASS_ALPHA)
    filt_v = apply_firmware_lowpass(raw_v, LOWPASS_ALPHA)

    h_200 = np.round(resample_to_window(filt_h, TARGET_WINDOW_SIZE), 2).tolist()
    v_200 = np.round(resample_to_window(filt_v, TARGET_WINDOW_SIZE), 2).tolist()
    return h_200, v_200


def main():
    parser = argparse.ArgumentParser(description="Generate hardware-conditioned synthetic EOG dataset")
    parser.add_argument("--per-class", type=int, default=300, help="Samples per class (default: 300 -> 1500 total)")
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--output", type=str, default=os.path.join("ml", "data", "synthetic_eog_dataset.json"))
    args = parser.parse_args()

    rng = np.random.default_rng(args.seed)
    samples = []

    for label in CLASSES:
        for _ in range(args.per_class):
            h, v = simulate_window(label, rng)
            samples.append({
                "label": label,
                "gestureCode": GESTURE_CODES[label],
                "source": "hardware_conditioned_synthetic",
                "sampleRate": TARGET_SAMPLE_RATE,
                "windowSize": TARGET_WINDOW_SIZE,
                "horizontal": h,
                "vertical": v,
            })

    # Shuffle reproducibly
    idx = rng.permutation(len(samples))
    samples = [samples[i] for i in idx]

    os.makedirs(os.path.dirname(args.output), exist_ok=True)
    payload = {
        "datasetName": "Revoice Hardware-Conditioned Synthetic EOG Dataset",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "hardwareConditions": {
            "rawSampleRateHz": HW_SAMPLE_RATE,
            "targetSampleRateHz": TARGET_SAMPLE_RATE,
            "windowSize": TARGET_WINDOW_SIZE,
            "lowPassAlpha": LOWPASS_ALPHA,
            "horizontalThreshold": HORIZONTAL_THRESHOLD,
            "blinkThreshold": BLINK_THRESHOLD,
            "blinkDebounceMs": BLINK_DEBOUNCE_MS,
            "doubleBlinkMs": DOUBLE_BLINK_MS,
            "tripleBlinkMs": TRIPLE_BLINK_MS,
        },
        "numSamples": len(samples),
        "classes": CLASSES,
        "samples": samples,
    }

    with open(args.output, "w", encoding="utf-8") as f:
        json.dump(payload, f)

    print(f"Generated {len(samples)} hardware-conditioned EOG samples ({args.per_class}/class) -> {args.output}")


if __name__ == "__main__":
    main()
