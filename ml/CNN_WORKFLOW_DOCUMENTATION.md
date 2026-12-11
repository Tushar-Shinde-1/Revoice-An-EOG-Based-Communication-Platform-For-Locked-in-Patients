# Complete Technical Documentation: 1D CNN EOG Command Recognition Workflow (Module 2)

This document explains every stage of the **1D Convolutional Neural Network (1D CNN)** pipeline in the Revoice Assistive Communication Platform (`ml/`): from physiological EOG signal physics and hardware conditioning, through dataset generation, preprocessing, data augmentation, layer-by-layer CNN mathematics, training, evaluation, and model export (PyTorch, ONNX, and BatchNorm-folded browser JSON).

---

## 1. Overview & Problem Formulation

### 1.1 Purpose
Module 2 classifies **1-second dual-channel Electrooculography (EOG)** time-series windows into one of **5 discrete ocular commands** so users can navigate and trigger actions hands-free:

| Class Index | Class Label | Gesture Code | Primary Active Channel | Physiological Signature |
| :---: | :--- | :---: | :--- | :--- |
| `0` | `LOOK_LEFT` | `L` | `CH0` (Horizontal) | Negative saccade deflection (`-amplitude`), smooth step-plateau-return |
| `1` | `LOOK_RIGHT` | `R` | `CH0` (Horizontal) | Positive saccade deflection (`+amplitude`), smooth step-plateau-return |
| `2` | `DOUBLE_BLINK` | `D` | `CH1` (Vertical) | Two sharp asymmetric positive spikes within `DOUBLE_BLINK_MS` |
| `3` | `TRIPLE_BLINK` | `T` | `CH1` (Vertical) | Three sharp asymmetric positive spikes respecting debounce & gap limits |
| `4` | `REST` | `N` | Both (`CH0`, `CH1`) | Baseline drift/noise, sub-threshold eye drift, or involuntary **single** blink |

> **Why include single blinks and sub-threshold movements in `REST`?**  
> Including involuntary single blinks and weak eye drifts inside `REST` teaches the 1D CNN to reject accidental/natural eye activity and only fire on intentional multi-blinks or clear saccades.

### 1.2 Input & Output Contract
- **Input Tensor**: Shape `[batch_size, 2, 200]`, `float32`
  - Channel `0` (`CH0`): Horizontal EOG signal (200 time steps)
  - Channel `1` (`CH1`): Vertical EOG signal (200 time steps)
  - Time span: `1.0 second` sampled/resampled at `200 Hz` (`200` samples)
- **Output Tensor**: Shape `[batch_size, 5]`, `float32`
  - Raw unnormalized class scores (**logits**) for `[LOOK_LEFT, LOOK_RIGHT, DOUBLE_BLINK, TRIPLE_BLINK, REST]`.
  - Class probabilities are obtained via Softmax; predicted class is `argmax(logits)`.

---

## 2. End-to-End CNN Workflow & File Map

```mermaid
flowchart TD
    A["Raw Dual-Channel EOG<br/>500 Hz (1.0s = 500 pts)<br/>CH0: Horizontal, CH1: Vertical"] --> B["Hardware Conditioning<br/>Exponential Low-Pass Filter (alpha = 0.12)<br/>Resample to 200 Hz (200 pts)"]
    B --> C["Dataset JSON<br/>synthetic_eog_dataset.json (1500 samples)<br/>or Web App Export (.json)"]
    C --> D["normalize_signal()<br/>Interpolate to len=200<br/>Per-channel Z-score normalization"]
    D --> E["Stratified Split (80/20)<br/>Train: 80% | Test: 20%<br/>(random_state=42)"]
    E --> F["Train DataLoader (batch=16, shuffle=True)<br/>EOGDataset(augment=True)<br/>Scale [0.9, 1.1] + Gaussian noise (sigma=0.04)"]
    E --> G["Test DataLoader (batch=16, shuffle=False)<br/>EOGDataset(augment=False)"]
    F --> H["EOG1DCNN Forward + CrossEntropyLoss<br/>Adam (lr=0.001, wd=1e-4)<br/>ReduceLROnPlateau on Val Acc"]
    G --> H
    H --> I["Best Checkpoint<br/>weights/eog_1d_cnn_best.pt"]
    I --> J["Evaluation<br/>Classification Report + Confusion Matrix<br/>weights/cnn_report.json"]
    I --> K["ONNX Export (opset 14)<br/>weights/eog_1d_cnn.onnx"]
    I --> L["Conv+BN Folding Export<br/>frontend/src/data/cnn_weights.json"]
```

### Repository Files Related to the CNN Pipeline

| File | Role in Workflow |
| :--- | :--- |
| [requirements.txt](file:///c:/Users/Admin/Downloads/ml/requirements.txt) | Python dependencies (`numpy>=1.22.0`, `torch>=2.0.0`, `scikit-learn>=1.0.0`, `onnx>=1.14.0`, `matplotlib>=3.5.0`) |
| [generate_conditioned_eog.py](file:///c:/Users/Admin/Downloads/ml/generate_conditioned_eog.py) | Generates realistic 5-class synthetic EOG windows conditioned on hardware firmware rules |
| [data/synthetic_eog_dataset.json](file:///c:/Users/Admin/Downloads/ml/data/synthetic_eog_dataset.json) | Generated dataset (`1500` samples: `300` per class, `200` pts/channel) |
| [train_1d_cnn.py](file:///c:/Users/Admin/Downloads/ml/train_1d_cnn.py) | Defines `EOG1DCNN`, `EOGDataset`, `normalize_signal`, bootstrap generator, training/eval loop, and ONNX export |
| [export_cnn_onnx.py](file:///c:/Users/Admin/Downloads/ml/export_cnn_onnx.py) | Evaluates `eog_1d_cnn_best.pt` on deterministic test split, exports `eog_1d_cnn.onnx` and `cnn_report.json` |
| [export_cnn_json.py](file:///c:/Users/Admin/Downloads/ml/export_cnn_json.py) | Folds `Conv1d + BatchNorm1d` weights into `frontend/src/data/cnn_weights.json` for `<2ms` browser inference |
| [weights/eog_1d_cnn_best.pt](file:///c:/Users/Admin/Downloads/ml/weights/eog_1d_cnn_best.pt) | Saved PyTorch `state_dict` achieving highest validation accuracy |
| [weights/eog_1d_cnn.onnx](file:///c:/Users/Admin/Downloads/ml/weights/eog_1d_cnn.onnx) | Portable ONNX graph (`opset_version=14`, dynamic batch size) |
| [weights/cnn_report.json](file:///c:/Users/Admin/Downloads/ml/weights/cnn_report.json) | Saved evaluation metrics (`99.0%` accuracy, per-class precision/recall/F1, confusion matrix) |

---

## 3. Stage 1: Signal Acquisition, Conditioning & Dataset Generation

### 3.1 Hardware Specifications & Filtering (`generate_conditioned_eog.py`)
The generator in [generate_conditioned_eog.py](file:///c:/Users/Admin/Downloads/ml/generate_conditioned_eog.py) mirrors the firmware constants from `firmware/EOG_EEG_BLE_Control.ino` and `backend/models/Settings.js`:

| Constant | Value | Meaning |
| :--- | :---: | :--- |
| `HW_SAMPLE_RATE` | `500 Hz` | Raw ADC acquisition rate (`1.0 s = 500 samples`) |
| `TARGET_SAMPLE_RATE` | `200 Hz` | Target resampled rate for CNN input |
| `TARGET_WINDOW_SIZE` | `200` | Number of samples per 1-second window |
| `LOWPASS_ALPHA` | `0.12` | Exponential smoothing factor |
| `HORIZONTAL_THRESHOLD` | `80.0` | Minimum filtered amplitude for horizontal saccades |
| `BLINK_THRESHOLD` | `100.0` | Minimum filtered amplitude for vertical blinks |
| `BLINK_DEBOUNCE_MS` | `220 ms` | Minimum time gap between consecutive blinks |
| `DOUBLE_BLINK_MS` | `750 ms` | Maximum allowed gap between 1st and 2nd blink |
| `TRIPLE_BLINK_MS` | `650 ms` | Maximum allowed gap between 2nd and 3rd blink |

#### Step-by-step Signal Synthesis (`simulate_window`)
1. **Background Noise Floor (500 samples @ 500 Hz)**:
   - Low-frequency baseline wander: `U(2.0, 8.0) * sin(2 * pi * U(0.3, 1.2) * t + phase)` on both channels.
   - 50 Hz AC mains hum: `U(1.0, 4.0) * sin(2 * pi * 50.0 * t + phase)` on both channels.
   - Broadband thermal/EMG Gaussian noise: `N(0, U(4.0, 9.0))` per sample.
2. **Class-Specific Morphology Injection**:
   - **`LOOK_LEFT` / `LOOK_RIGHT`**:
     - `add_saccade()` injects a smooth step-plateau-return pulse on `CH0`:  
       $$s(t) = \pm A \cdot \sin\left(\pi \cdot \frac{t - t_{\text{start}}}{d}\right)^{0.75}$$
       with amplitude $A \in [105, 210]$, start $t_{\text{start}} \in [120, 320]\text{ ms}$, duration $d \in [280, 540]\text{ ms}$ (negative for `LOOK_LEFT`, positive for `LOOK_RIGHT`), plus mild vertical cross-talk $\in [-12, +12]$ on `CH1`.
   - **`DOUBLE_BLINK`**:
     - Two blink pulses separated by $\Delta t \in [255, 520]\text{ ms}$ (respecting `BLINK_DEBOUNCE_MS + 35` to `min(520, DOUBLE_BLINK_MS - 30)`).
     - Each pulse uses `add_blink_pulse()` with asymmetric rise/fall ($\sigma = 0.8w$ before peak, $\sigma = 1.15w$ after peak, width $w \in [26, 42]\text{ ms}$), amplitude $A \in [145, 290]$ on `CH1`, and `6%–14%` cross-talk on `CH0`.
   - **`TRIPLE_BLINK`**:
     - Three blink pulses with $\Delta t_{12} \in [235, 350]\text{ ms}$ and $\Delta t_{23} \in [235, 350]\text{ ms}$, $A \in [140, 280]$ on `CH1`, width $w \in [22, 36]\text{ ms}$, and `5%–12%` cross-talk on `CH0`.
   - **`REST`**:
     - Randomly sampled across three sub-modes:
       - `baseline` (`35%`): noise + drift + 50 Hz hum only.
       - `subthreshold` (`30%`): weak horizontal drift with $|A| \in [18.0, 52.0]$ (`< HORIZONTAL_THRESHOLD`).
       - `single_blink` (`35%`): one involuntary blink ($A \in [130, 250]$) so single blinks do not trigger `DOUBLE_BLINK` or `TRIPLE_BLINK`.
3. **Firmware Exponential Low-Pass Filter (`apply_firmware_lowpass`)**:
   $$y[i] = y[i-1] + \alpha \cdot (x[i] - y[i-1]), \quad \alpha = 0.12, \; y[-1] = 0$$
   This suppresses the 50 Hz hum and high-frequency EMG spikes while preserving slower saccade plateaus and blink pulses.
4. **Resampling (`resample_to_window`)**:
   - Linearly interpolates (`np.interp`) from `500` samples (`500 Hz`) down to `200` samples (`200 Hz`) and rounds to 2 decimal places.

### 3.2 Alternate Bootstrap Generator (`train_1d_cnn.py --bootstrap`)
`train_1d_cnn.py` also contains a simpler built-in `generate_synthetic_samples(samples_per_class=120, window_size=200)` fallback (generating directly at 200 samples using `sin(t)` saccades and symmetric Gaussian blinks). It runs automatically when `--bootstrap` is passed, when no `--dataset` is provided, or when a provided dataset has fewer than `15` samples.

### 3.3 Dataset JSON Format
`train_1d_cnn.py` reads datasets containing `"samples": [...]`, supporting two sample schemas:
- Flat format (from `generate_conditioned_eog.py`):
  ```json
  {
    "label": "DOUBLE_BLINK",
    "gestureCode": "D",
    "sampleRate": 200,
    "windowSize": 200,
    "horizontal": [ ... 200 floats ... ],
    "vertical": [ ... 200 floats ... ]
  }
  ```
- Nested format (from web app export):
  ```json
  {
    "label": "LOOK_LEFT",
    "signal": { "horizontal": [...], "vertical": [...] }
  }
  ```

---

## 4. Stage 2: Signal Preprocessing & Data Augmentation

### 4.1 Window Normalization (`normalize_signal`)
Every sample passes through `normalize_signal(horizontal, vertical, target_len=200)` in [train_1d_cnn.py](file:///c:/Users/Admin/Downloads/ml/train_1d_cnn.py#L101-L118):

1. **Length Alignment**: If `len(h) != 200` or `len(v) != 200`, linearly interpolates onto a uniform `200`-point grid using `np.interp`.
2. **Per-Window, Per-Channel Z-Score Standardization**:
   $$h_{\text{norm}} = \frac{h - \mu_h}{\sigma_h + 10^{-6}}, \qquad v_{\text{norm}} = \frac{v - \mu_v}{\sigma_v + 10^{-6}}$$
   - Centers each channel to mean `0` and standard deviation `1`.
   - Removes DC electrode offset and scales waveforms consistently across different users or electrode placements.
   - `1e-6` prevents division by zero on flat signals.
3. **Channel Stacking**: Returns `np.stack([h, v], axis=0)` with shape `(2, 200)`.

> **Important Nuance of Per-Window Normalization**:  
> Because each channel is standardized independently by its own window standard deviation, a flat `REST` window with small noise (`std ~ 3`) gets scaled up to unit variance (`std = 1`). The CNN therefore distinguishes `REST` from gestures by **waveform shape & temporal coherence** (random high-frequency fluctuations vs. structured smooth saccades or distinct multi-blink spikes), not by raw voltage magnitude alone!

### 4.2 Train / Test Split
In `train_model()` ([train_1d_cnn.py](file:///c:/Users/Admin/Downloads/ml/train_1d_cnn.py#L194-L202)):
- `train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)`
  - `80%` Training (`1200` samples on the 1500-sample dataset; `240` per class)
  - `20%` Validation/Test (`300` samples on the 1500-sample dataset; `60` per class)
  - `stratify=y` guarantees equal class balance in both splits.
  - Fixed `random_state=42` ensures `export_cnn_onnx.py` reproduces the exact same test split when generating `cnn_report.json`.

### 4.3 On-the-Fly Data Augmentation (`EOGDataset`)
In `EOGDataset.__getitem__` ([train_1d_cnn.py](file:///c:/Users/Admin/Downloads/ml/train_1d_cnn.py#L88-L98)):
- **Training (`augment=True`)**:
  - Random amplitude scaling: `scale ~ Uniform(0.9, 1.1)`
  - Additive Gaussian jitter: `noise ~ N(0, 0.04)`
  - Transformed sample: `x_aug = (x * scale) + noise`
  - Prevents overfitting to exact synthetic noise profiles and improves robustness to sensor jitter.
- **Validation/Testing (`augment=False`)**:
  - Clean normalized windows only, ensuring deterministic evaluation.

---

## 5. Stage 3: How the 1D CNN Works Internally (`EOG1DCNN`)

Unlike 2D CNNs that slide `(H x W)` kernels over images, a **1D CNN** slides temporal filters of length $K$ across the **time axis** (`200` time steps) while simultaneously combining information across **all input channels** (`CH0` Horizontal + `CH1` Vertical).

### 5.1 Architecture Diagram

```
Input [B, 2, 200]
  │
  ▼  Block 1: Macro Temporal Feature Detector
  ├─ Conv1d(in=2, out=16, kernel=15, stride=2, padding=7)  ──► [B, 16, 100]
  ├─ BatchNorm1d(16)                                       ──► [B, 16, 100]
  ├─ ReLU()                                                ──► [B, 16, 100]
  └─ MaxPool1d(kernel=2, stride=2)                         ──► [B, 16, 50]
  │
  ▼  Block 2: Mid-Level Waveform Feature Extractor
  ├─ Conv1d(in=16, out=32, kernel=7, stride=1, padding=3)  ──► [B, 32, 50]
  ├─ BatchNorm1d(32)                                       ──► [B, 32, 50]
  ├─ ReLU()                                                ──► [B, 32, 50]
  └─ MaxPool1d(kernel=2, stride=2)                         ──► [B, 32, 25]
  │
  ▼  Block 3: High-Level Gesture Pattern Representation
  ├─ Conv1d(in=32, out=64, kernel=3, stride=1, padding=1)  ──► [B, 64, 25]
  ├─ BatchNorm1d(64)                                       ──► [B, 64, 25]
  ├─ ReLU()                                                ──► [B, 64, 25]
  └─ AdaptiveAvgPool1d(1)  [Global Average Pooling]        ──► [B, 64, 1]
  │
  ▼  Classification Head
  ├─ Flatten()                                             ──► [B, 64]
  ├─ Dropout(p=0.35)                                       ──► [B, 64]
  ├─ Linear(64 -> 32) + ReLU()                             ──► [B, 32]
  ├─ Dropout(p=0.20)                                       ──► [B, 32]
  └─ Linear(32 -> 5)                                       ──► [B, 5] (Logits)
```

### 5.2 Layer-by-Layer Shape & Parameter Math

For 1D convolution / pooling, output length is:
$$L_{\text{out}} = \left\lfloor \frac{L_{\text{in}} + 2p - k}{s} \right\rfloor + 1$$

| Block / Layer | Configuration | Output Shape | Trainable Parameters |
| :--- | :--- | :---: | :---: |
| **Input** | Dual-channel EOG (`2 x 200`) | `[B, 2, 200]` | `0` |
| `conv1.0` (`Conv1d`) | `in=2, out=16, k=15, s=2, p=7` | `[B, 16, 100]` | `16*(2*15) + 16 = 496` |
| `conv1.1` (`BatchNorm1d`) | `16` features | `[B, 16, 100]` | `16*2 = 32` |
| `conv1.2` (`ReLU`) | Element-wise $\max(0, x)$ | `[B, 16, 100]` | `0` |
| `conv1.3` (`MaxPool1d`) | `k=2, s=2` | `[B, 16, 50]` | `0` |
| `conv2.0` (`Conv1d`) | `in=16, out=32, k=7, s=1, p=3` | `[B, 32, 50]` | `32*(16*7) + 32 = 3,616` |
| `conv2.1` (`BatchNorm1d`) | `32` features | `[B, 32, 50]` | `32*2 = 64` |
| `conv2.2` (`ReLU`) | Element-wise $\max(0, x)$ | `[B, 32, 50]` | `0` |
| `conv2.3` (`MaxPool1d`) | `k=2, s=2` | `[B, 32, 25]` | `0` |
| `conv3.0` (`Conv1d`) | `in=32, out=64, k=3, s=1, p=1` | `[B, 64, 25]` | `64*(32*3) + 64 = 6,208` |
| `conv3.1` (`BatchNorm1d`) | `64` features | `[B, 64, 25]` | `64*2 = 128` |
| `conv3.2` (`ReLU`) | Element-wise $\max(0, x)$ | `[B, 64, 25]` | `0` |
| `conv3.3` (`AdaptiveAvgPool1d`) | Output size `1` (averages over `25` steps) | `[B, 64, 1]` | `0` |
| `classifier.0` (`Flatten`) | Collapses `[B, 64, 1]` -> `[B, 64]` | `[B, 64]` | `0` |
| `classifier.1` (`Dropout`) | `p=0.35` | `[B, 64]` | `0` |
| `classifier.2` (`Linear`) | `64 -> 32` | `[B, 32]` | `64*32 + 32 = 2,080` |
| `classifier.3` (`ReLU`) | Element-wise $\max(0, x)$ | `[B, 32]` | `0` |
| `classifier.4` (`Dropout`) | `p=0.20` | `[B, 32]` | `0` |
| `classifier.5` (`Linear`) | `32 -> 5` | `[B, 5]` | `32*5 + 5 = 165` |
| **Total** | — | — | **`12,789` trainable params** |

*(Note: Each `BatchNorm1d` also stores non-trainable `running_mean` and `running_var` buffers of sizes `16`, `32`, `64`.)*

### 5.3 Why Each Architectural Choice Matters
1. **Multi-Channel 1D Convolution (`in_channels=2`)**:
   - Every filter in `conv1` has shape `(2, 15)`: it reads both `CH0` and `CH1` simultaneously over a `75 ms` window (`15 / 200 Hz`), capturing cross-channel patterns (e.g., strong `CH1` spike with weak `CH0` cross-talk vs. strong `CH0` step with flat `CH1`).
2. **Hierarchical Kernel Sizes (`15 -> 7 -> 3`)**:
   - **Block 1 (`k=15, stride=2`)**: Large receptive field (`75 ms`) smooths residual noise and detects broad waveform primitives (rising/falling saccade edges, blink peaks). Stride `2` + MaxPool `2` downsamples temporal resolution by `4x` (`200 -> 50`).
   - **Block 2 (`k=7, stride=1`)**: Combines adjacent primitives across wider spans (`~280 ms` effective context), capturing pulse widths and inter-blink relationships. MaxPool `2` halves length again (`50 -> 25`).
   - **Block 3 (`k=3, stride=1`)**: Refines deep `64`-dimensional feature maps across the `25` compressed temporal positions (`40 ms` per step).
3. **Batch Normalization (`BatchNorm1d`)**:
   - Stabilizes activation distributions across mini-batches during training and accelerates convergence. At deployment (`export_cnn_json.py`), it folds algebraically into the preceding `Conv1d` weights for zero runtime cost.
4. **MaxPool + Global Average Pooling (`AdaptiveAvgPool1d(1)`)**:
   - `MaxPool1d` provides local shift invariance (a blink occurring at `t=200 ms` vs `t=240 ms` activates the same pooled feature).
   - `AdaptiveAvgPool1d(1)` averages each of the `64` channels across all `25` time steps into a single summary vector `[B, 64]`. This makes the network **time-shift invariant** across the 1-second window and keeps the classifier tiny (`64 -> 32 -> 5`), instead of flattening `64 * 25 = 1600` features which would overfit.
5. **Dropout (`0.35` and `0.20`)**:
   - Randomly zeros out `35%` of pooled features and `20%` of hidden dense units during training (`model.train()`), preventing co-adaptation. Automatically disabled during `model.eval()`.

---

## 6. Stage 4: Training, Optimization & Validation Loop

Inside `train_model()` ([train_1d_cnn.py](file:///c:/Users/Admin/Downloads/ml/train_1d_cnn.py#L191-L262)):

### 6.1 Training Configuration
- **Loss Function**: `nn.CrossEntropyLoss()`
  - Combines `LogSoftmax` + `NLLLoss` directly on the 5 output logits:
    $$\mathcal{L}(z, y) = -\log \frac{\exp(z_y)}{\sum_{c=0}^{4} \exp(z_c)}$$
- **Optimizer**: `Adam(lr=0.001, weight_decay=1e-4)`
  - Adaptive per-parameter learning rates with L2 regularization (`weight_decay=1e-4`) to keep weights small and smooth.
- **LR Scheduler**: `ReduceLROnPlateau(mode='max', factor=0.5, patience=4)`
  - Monitors validation accuracy (`val_acc`). If validation accuracy does not improve for `4` consecutive epochs, halves the learning rate (`lr <- lr * 0.5`).
- **Batch Size**: `16` (`shuffle=True` for training, `shuffle=False` for validation).
- **Epochs**: `30` (CLI default in `main()`; function default `35`).
- **Device**: Automatically uses CUDA GPU if `torch.cuda.is_available()`, otherwise CPU.

### 6.2 Per-Epoch Execution Flow
1. **Training Phase (`model.train()`)**:
   - BatchNorm updates running mean/variance; Dropout is active.
   - For each batch `(batch_x, batch_y)`:
     1. `optimizer.zero_grad()` clears previous gradients.
     2. `outputs = model(batch_x)` computes `[B, 5]` logits.
     3. `loss = criterion(outputs, batch_y)` computes cross-entropy loss.
     4. `loss.backward()` backpropagates gradients through Linear, GAP, Conv3, Conv2, and Conv1 layers.
     5. `optimizer.step()` updates all `12,789` trainable weights.
   - Accumulates epoch `train_loss` and `train_acc`.
2. **Validation Phase (`model.eval()` + `torch.no_grad()`)**:
   - BatchNorm uses running statistics; Dropout is turned off.
   - Evaluates test split predictions via `torch.argmax(outputs, dim=1)`.
   - Computes `val_acc`, steps `scheduler.step(val_acc)`.
3. **Best Checkpointing**:
   - Whenever `val_acc > best_acc`, updates `best_acc` and saves `model.state_dict()` to `weights/eog_1d_cnn_best.pt`.
   - Logs progress every `5` epochs and on the final epoch.

---

## 7. Stage 5: Evaluation & Observed Benchmark Results

After training finishes (or when running [export_cnn_onnx.py](file:///c:/Users/Admin/Downloads/ml/export_cnn_onnx.py)), the best checkpoint `eog_1d_cnn_best.pt` is reloaded and evaluated on the `300`-sample deterministic test split (`20%` of `1500` samples in [synthetic_eog_dataset.json](file:///c:/Users/Admin/Downloads/ml/data/synthetic_eog_dataset.json)).

### Recorded Metrics from [weights/cnn_report.json](file:///c:/Users/Admin/Downloads/ml/weights/cnn_report.json)
- **Overall Test Accuracy**: **`99.00%`** (`297 / 300` correct)

| Class | Precision | Recall | F1-Score | Support |
| :--- | :---: | :---: | :---: | :---: |
| `LOOK_LEFT` | `0.9836` | `1.0000` | `0.9917` | `60` |
| `LOOK_RIGHT` | `0.9677` | `1.0000` | `0.9836` | `60` |
| `DOUBLE_BLINK` | `1.0000` | `1.0000` | `1.0000` | `60` |
| `TRIPLE_BLINK` | `1.0000` | `1.0000` | `1.0000` | `60` |
| `REST` | `1.0000` | `0.9500` | `0.9744` | `60` |
| **Macro Avg** | `0.9903` | `0.9900` | `0.9899` | `300` |

#### Confusion Matrix (Rows = True Class, Cols = Predicted Class)

| True \ Pred | `LOOK_LEFT` | `LOOK_RIGHT` | `DOUBLE_BLINK` | `TRIPLE_BLINK` | `REST` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `LOOK_LEFT` | **60** | 0 | 0 | 0 | 0 |
| `LOOK_RIGHT` | 0 | **60** | 0 | 0 | 0 |
| `DOUBLE_BLINK` | 0 | 0 | **60** | 0 | 0 |
| `TRIPLE_BLINK` | 0 | 0 | 0 | **60** | 0 |
| `REST` | 1 | 2 | 0 | 0 | **57** |

**Error Analysis**:
- Zero confusion among all 4 active gesture classes (`100%` recall on every gesture).
- Only `3` errors out of `300`: `3` `REST` samples (likely sub-threshold horizontal drift amplified by per-window Z-score normalization) were predicted as `LOOK_LEFT` (`1`) or `LOOK_RIGHT` (`2`).

---

## 8. Stage 6: Model Export & Deployment Formats

The pipeline produces three model representations tailored to different runtimes:

### 8.1 PyTorch Weights (`weights/eog_1d_cnn_best.pt`)
- Saved via `torch.save(model.state_dict(), ...)`.
- Used for Python evaluation, fine-tuning on real patient recordings, and re-exporting.

### 8.2 ONNX Model (`weights/eog_1d_cnn.onnx`)
Exported by both `train_1d_cnn.py` and [export_cnn_onnx.py](file:///c:/Users/Admin/Downloads/ml/export_cnn_onnx.py):
- **Dummy input**: `torch.randn(1, 2, 200)`
- **Opset**: `opset_version=14` (`dynamo=False` in `export_cnn_onnx.py`)
- **Named I/O**:
  - Input: `eog_signal` (shape `[batch_size, 2, 200]`)
  - Output: `command_probabilities` (shape `[batch_size, 5]` — *note: despite the tensor name, `EOG1DCNN.forward()` returns raw logits, so consumers should apply `softmax` if calibrated probabilities are needed, or `argmax` directly for class selection*).
- **Dynamic Axes**: Batch dimension (`axis 0`) is dynamic for both input and output.

### 8.3 BatchNorm-Folded Browser JSON (`frontend/src/data/cnn_weights.json`)
Exported by [export_cnn_json.py](file:///c:/Users/Admin/Downloads/ml/export_cnn_json.py) for zero-dependency, `<2ms` real-time inference in JavaScript without loading an external ML runtime.

#### How Conv1D + BatchNorm1D Folding Works (`fuse_conv_bn`)
During inference (`model.eval()`), `BatchNorm1d` applies a fixed linear transform to each output channel $c$ of `Conv1d`:
$$\text{BN}(y_c) = \gamma_c \cdot \frac{y_c - \mu_c}{\sqrt{\sigma_c^2 + \epsilon}} + \beta_c$$
Since $y_c = W_c * x + b_c$ is also linear, both operations collapse into a single fused `Conv1d` layer:
$$\text{scale}_c = \frac{\gamma_c}{\sqrt{\sigma_c^2 + \epsilon}}, \quad \epsilon = 10^{-5}$$
$$W_{\text{fused}, c} = W_c \cdot \text{scale}_c$$
$$b_{\text{fused}, c} = (b_c - \mu_c) \cdot \text{scale}_c + \beta_c$$

This reduces the effective parameter count at browser inference from `12,789` to `12,565` and eliminates all 3 BatchNorm passes.

#### Exported JSON Bundle Structure
```json
{
  "modelName": "EOG1DCNN",
  "windowSize": 200,
  "classes": ["LOOK_LEFT", "LOOK_RIGHT", "DOUBLE_BLINK", "TRIPLE_BLINK", "REST"],
  "conv1": { "weight": ..., "bias": ..., "stride": 2, "padding": 7 },
  "conv2": { "weight": ..., "bias": ..., "stride": 1, "padding": 3 },
  "conv3": { "weight": ..., "bias": ..., "stride": 1, "padding": 1 },
  "fc1":   { "weight": ..., "bias": ... },
  "fc2":   { "weight": ..., "bias": ... },
  "verifyInput": [ ... [2 x 200] random test tensor ... ],
  "verifyLogits": [ ... 5 reference PyTorch output logits ... ]
}
```
The `verifyInput` and `verifyLogits` fields allow the frontend inference engine to self-test its JavaScript Conv1d/Pool/Linear math against PyTorch's exact output on startup.

---

## 9. How to Run the Full Workflow (CLI Reference)

> **Working Directory Note**:  
> - `generate_conditioned_eog.py`, `export_cnn_onnx.py`, and `export_cnn_json.py` use relative paths prefixed with `ml/...` (e.g., `ml/data/synthetic_eog_dataset.json`, `ml/weights/eog_1d_cnn_best.pt`), so run them from the **repository root** (parent folder of `ml/`).  
> - `train_1d_cnn.py` defaults `--output_dir` to `"weights"`, so either pass `--output_dir ml/weights` from the repo root or run inside `ml/`.

### Step 1: Install Dependencies
```bash
pip install -r ml/requirements.txt
```

### Step 2: Generate Hardware-Conditioned Synthetic Dataset (Optional if using real data)
```bash
python ml/generate_conditioned_eog.py --per-class 300 --seed 42 --output ml/data/synthetic_eog_dataset.json
```

### Step 3: Train the 1D CNN
- **Train on the conditioned synthetic dataset or real exported JSON**:
  ```bash
  python ml/train_1d_cnn.py --dataset ml/data/synthetic_eog_dataset.json --epochs 35 --output_dir ml/weights
  ```
- **Quick bootstrap test (built-in synthetic generator)**:
  ```bash
  python ml/train_1d_cnn.py --bootstrap --epochs 30 --output_dir ml/weights
  ```

### Step 4: Export Deterministic ONNX & Evaluation Report
```bash
python ml/export_cnn_onnx.py
```
Outputs `ml/weights/eog_1d_cnn.onnx` and `ml/weights/cnn_report.json`.

### Step 5: Export BatchNorm-Folded Browser Bundle
```bash
python ml/export_cnn_json.py
```
Outputs `frontend/src/data/cnn_weights.json`.
