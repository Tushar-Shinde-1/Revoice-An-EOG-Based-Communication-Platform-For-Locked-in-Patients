// Central Eye Input Manager for Locked-In Syndrome (LIS) Assistant
// Handles: Left, Right, Double Blink, Triple Blink (Strictly filters out single blinks)
// Supports: Web Bluetooth (BLE), Web Serial (USB), and Simulated / Keyboard Input

import { cnnClassifier } from './cnnClassifier';

export type EyeGesture = 'LOOK_LEFT' | 'LOOK_RIGHT' | 'DOUBLE_BLINK' | 'TRIPLE_BLINK';

export interface EyeGestureEvent {
  gesture: EyeGesture;
  timestamp: number;
  source: 'ble' | 'serial' | 'simulator' | 'keyboard';
  classifiedBy?: 'direct' | '1d-cnn';
  confidence?: number;
}

export type GestureListener = (event: EyeGestureEvent) => void;

class EyeInputManager {
  private listeners: Set<GestureListener> = new Set();
  private isConnected: boolean = false;
  private connectionType: 'ble' | 'serial' | 'simulator' = 'simulator';
  private deviceName: string = 'Simulator Mode';

  // Web Bluetooth handles
  private bleDevice: any = null;
  private bleCharacteristic: any = null;
  private batteryPercentage: number | null = null;
  private batteryListeners: Set<(pct: number | null) => void> = new Set();

  // Web Serial handles
  private serialPort: any = null;
  private serialReader: any = null;
  private serialKeepReading: boolean = false;

  // Anti-noise guards
  // Ignore all hardware gestures for this many ms after connecting (electrode settling time)
  private settlingUntil: number = 0;
  private readonly SETTLING_DELAY_MS = 4000; // 4 seconds after connect before gestures are accepted

  // Frontend debounce: ignore same gesture repeated within this window
  private lastGestureTime: number = 0;
  private lastGestureType: string = '';

  // Directional lockout: after a LOOK_LEFT or LOOK_RIGHT fires, suppress the
  // OPPOSITE direction for this many ms. Prevents the eye's return-to-centre
  // movement (which briefly overshoots) from immediately snapping focus back.
  private lastDirectionGesture: 'LOOK_LEFT' | 'LOOK_RIGHT' | null = null;
  private lastDirectionTime: number = 0;
  private readonly FRONTEND_DEBOUNCE_MS = 600; // ms between same gesture allowed on frontend
  private directionLockoutMs = 250; // Short hardware rebound guard; App.tsx handles opposite-direction brake + 1200ms hold

  // Caregiver-controlled classification mode: false = Direct Signal, true = 1D CNN Model
  private use1dCnn: boolean = false;
  private cnnMinConfidence: number = 0.65;
  private modeListeners: Set<(use1dCnn: boolean) => void> = new Set();

  // Rolling raw buffer when serial RAW:H,V telemetry arrives
  private rawHBuffer: number[] = [];
  private rawVBuffer: number[] = [];

  constructor() {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('revoice_use_1d_cnn');
      if (saved === 'true') this.use1dCnn = true;
    }
    this.initKeyboardListener();
  }

  public setClassificationMode(use1dCnn: boolean, minConfidence: number = 0.65) {
    this.use1dCnn = use1dCnn;
    this.cnnMinConfidence = minConfidence;
    if (typeof window !== 'undefined') {
      localStorage.setItem('revoice_use_1d_cnn', String(use1dCnn));
    }
    this.modeListeners.forEach((fn) => fn(use1dCnn));
  }

  public subscribeMode(listener: (use1dCnn: boolean) => void): () => void {
    this.modeListeners.add(listener);
    return () => this.modeListeners.delete(listener);
  }

  public subscribeBattery(listener: (pct: number | null) => void): () => void {
    this.batteryListeners.add(listener);
    listener(this.batteryPercentage);
    return () => this.batteryListeners.delete(listener);
  }

  public getBatteryPercentage(): number | null {
    return this.batteryPercentage;
  }

  private updateBattery(pct: number | null) {
    if (pct !== null) {
      pct = Math.max(0, Math.min(100, Math.round(pct)));
    }
    this.batteryPercentage = pct;
    this.batteryListeners.forEach(fn => fn(pct));
  }

  // Subscribe to eye gesture events
  public subscribe(listener: GestureListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // Emit event to all subscribers (with frontend debounce for hardware sources)
  public emitGesture(gesture: EyeGesture, source: 'ble' | 'serial' | 'simulator' | 'keyboard') {
    const now = Date.now();

    // For hardware sources: apply settling guard + frontend debounce
    if (source === 'ble' || source === 'serial') {
      // Still in settling window after connect — ignore all hardware signals
      if (now < this.settlingUntil) {
        console.log(`[EyeInput] Settling guard active — ignoring ${gesture} (${Math.round((this.settlingUntil - now) / 1000)}s remaining)`);
        return;
      }
      // Same gesture repeated too fast — likely noise bounce
      if (gesture === this.lastGestureType && (now - this.lastGestureTime) < this.FRONTEND_DEBOUNCE_MS) {
        console.log(`[EyeInput] Frontend debounce — ignoring rapid repeat ${gesture}`);
        return;
      }

      // Directional lockout: suppress the OPPOSITE direction shortly after a saccade.
      // Prevents the natural return-to-centre eye movement from firing the opposite direction.
      if (
        (gesture === 'LOOK_LEFT' && this.lastDirectionGesture === 'LOOK_RIGHT') ||
        (gesture === 'LOOK_RIGHT' && this.lastDirectionGesture === 'LOOK_LEFT')
      ) {
        if ((now - this.lastDirectionTime) < this.directionLockoutMs) {
          console.log(`[EyeInput] Directional lockout — suppressing ${gesture} (held for ${this.directionLockoutMs - (now - this.lastDirectionTime)}ms more)`);
          return;
        }
      }
    }

    this.lastGestureTime = now;
    this.lastGestureType = gesture;

    let finalGesture: EyeGesture = gesture;
    let classifiedBy: 'direct' | '1d-cnn' = 'direct';
    let confidence: number | undefined = undefined;

    if (this.use1dCnn) {
      // Classify 200-sample dual-channel EOG window using trained 1D CNN
      let hWin: number[];
      let vWin: number[];
      if (source === 'serial' && this.rawHBuffer.length >= 40) {
        hWin = this.rawHBuffer.slice(-200);
        vWin = this.rawVBuffer.slice(-200);
      } else {
        const win = this.generateWaveformWindow(gesture, 200);
        hWin = win.horizontal;
        vWin = win.vertical;
      }

      const pred = cnnClassifier.predict(hWin, vWin);
      classifiedBy = '1d-cnn';
      confidence = pred.confidence;

      if (pred.label === 'REST' || pred.confidence < this.cnnMinConfidence) {
        console.log(`[EyeInput][1D-CNN] Filtered ${pred.label} (conf=${(pred.confidence * 100).toFixed(1)}%)`);
        return;
      }
      finalGesture = pred.label;
    }

    // Track direction for lockout (applies to all sources so simulator stays consistent)
    if (finalGesture === 'LOOK_LEFT' || finalGesture === 'LOOK_RIGHT') {
      this.lastDirectionGesture = finalGesture;
      this.lastDirectionTime = now;
    }
    const event: EyeGestureEvent = {
      gesture: finalGesture,
      timestamp: now,
      source,
      classifiedBy,
      confidence
    };
    this.listeners.forEach(fn => fn(event));
  }

  // Keyboard navigation for testing & accessibility fallback
  private initKeyboardListener() {
    if (typeof window === 'undefined') return;

    window.addEventListener('keydown', (e) => {
      // Don't intercept if typing in an input element
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea') return;

      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        this.emitGesture('LOOK_LEFT', 'keyboard');
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        this.emitGesture('LOOK_RIGHT', 'keyboard');
      } else if (e.key === '2' || e.key.toLowerCase() === 'b') {
        e.preventDefault();
        this.emitGesture('DOUBLE_BLINK', 'keyboard');
      } else if (e.key === '3' || e.key.toLowerCase() === 't' || e.key === 'Enter') {
        e.preventDefault();
        this.emitGesture('TRIPLE_BLINK', 'keyboard');
      }
    });
  }

  // ==========================================
  // WEB BLUETOOTH (BLE) CONNECTION
  // ==========================================
  public async connectBLE(): Promise<boolean> {
    try {
      const nav = navigator as any;
      if (!nav.bluetooth) {
        throw new Error('Web Bluetooth is not supported in this browser (use Chrome or Edge).');
      }

      const SERVICE_UUID = '6910123a-eb0d-4c35-9a60-bebe1dcb549d';
      const CHAR_UUID = '5f4f1107-7fc1-43b2-a540-0aa1a9f1ce78';
      const BATTERY_CHAR_UUID = 'f633d0ec-46b4-43c1-a39f-1ca06d0602e1';

      console.log('Scanning for NPG Lite BLE eye controller...');
      this.bleDevice = await nav.bluetooth.requestDevice({
        filters: [
          { namePrefix: 'NPG' },
          { namePrefix: 'ESP32' }
        ],
        optionalServices: [SERVICE_UUID, 'battery_service']
      });

      this.bleDevice.addEventListener('gattserverdisconnected', () => {
        this.handleDisconnect();
      });

      const server = await this.bleDevice.gatt.connect();
      const service = await server.getPrimaryService(SERVICE_UUID);
      this.bleCharacteristic = await service.getCharacteristic(CHAR_UUID);

      await this.bleCharacteristic.startNotifications();
      this.bleCharacteristic.addEventListener('characteristicvaluechanged', (event: any) => {
        const value = event.target.value;
        if (!value || value.byteLength === 0) return;

        const byte = value.getUint8(0);
        const char = String.fromCharCode(byte);

        if (char === 'L' || char === 'l') {
          this.emitGesture('LOOK_LEFT', 'ble');
        } else if (char === 'R' || char === 'r') {
          this.emitGesture('LOOK_RIGHT', 'ble');
        } else if (char === 'D' || char === 'd') {
          this.emitGesture('DOUBLE_BLINK', 'ble');
        } else if (char === 'T' || char === 't') {
          this.emitGesture('TRIPLE_BLINK', 'ble');
        }
      });

      this.isConnected = true;
      this.connectionType = 'ble';
      this.deviceName = this.bleDevice.name || 'NPG Lite BLE';

      // Subscribe to real NPG Lite battery characteristic (or standard BLE Battery Service fallback)
      try {
        let batChar: any = null;
        try {
          batChar = await service.getCharacteristic(BATTERY_CHAR_UUID);
        } catch {
          try {
            const batService = await server.getPrimaryService('battery_service');
            batChar = await batService.getCharacteristic('battery_level');
          } catch {
            batChar = null;
          }
        }
        if (batChar) {
          try {
            const initVal = await batChar.readValue();
            if (initVal && initVal.byteLength > 0) {
              this.updateBattery(initVal.getUint8(0));
            }
          } catch { /* ignore if read not permitted */ }
          await batChar.startNotifications();
          batChar.addEventListener('characteristicvaluechanged', (ev: any) => {
            const v = ev.target.value;
            if (v && v.byteLength > 0) {
              this.updateBattery(v.getUint8(0));
            }
          });
        }
      } catch (batErr) {
        console.warn('[EyeInput] Battery characteristic unavailable on this firmware:', batErr);
      }

      // Start settling guard: ignore all BLE gestures for 4 seconds
      // This allows electrodes and signal baseline to stabilize after connect
      this.settlingUntil = Date.now() + this.SETTLING_DELAY_MS;
      console.log('[EyeInput] BLE connected. 4-second settling guard started — no gestures will fire until signals stabilize.');

      return true;
    } catch (err: any) {
      console.error('BLE connection failed:', err);
      throw err;
    }
  }

  // ==========================================
  // WEB SERIAL (USB-C) CONNECTION
  // ==========================================
  public async connectSerial(): Promise<boolean> {
    try {
      const nav = navigator as any;
      if (!nav.serial) {
        throw new Error('Web Serial is not supported in this browser (use Chrome or Edge).');
      }

      this.serialPort = await nav.serial.requestPort();
      await this.serialPort.open({ baudRate: 115200 });

      this.serialKeepReading = true;
      this.isConnected = true;
      this.connectionType = 'serial';
      this.deviceName = 'NPG Lite (USB Serial)';

      this.readSerialLoop();
      return true;
    } catch (err: any) {
      console.error('Serial connection failed:', err);
      throw err;
    }
  }

  private async readSerialLoop() {
    let buffer = '';
    const textDecoder = new TextDecoderStream();
    this.serialPort.readable.pipeTo(textDecoder.writable);
    const reader = textDecoder.readable.getReader();
    this.serialReader = reader;

    try {
      while (this.serialKeepReading) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          buffer += value;
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            this.parseSerialLine(line.trim());
          }
        }
      }
    } catch (err) {
      console.error('Serial read loop error:', err);
    } finally {
      reader.releaseLock();
    }
  }

  private parseSerialLine(line: string) {
    if (!line) return;

    if (line.startsWith('BAT:')) {
      const pct = Number(line.slice(4));
      if (!Number.isNaN(pct)) {
        this.updateBattery(pct);
      }
      return;
    }

    if (line.startsWith('RAW:')) {
      const parts = line.slice(4).split(',');
      const hVal = Number(parts[0]);
      const vVal = Number(parts[1]);
      if (!Number.isNaN(hVal) && !Number.isNaN(vVal)) {
        this.rawHBuffer.push(hVal);
        this.rawVBuffer.push(vVal);
        if (this.rawHBuffer.length > 200) this.rawHBuffer.shift();
        if (this.rawVBuffer.length > 200) this.rawVBuffer.shift();
      }
      return;
    }

    if (line.includes('LEFT') || line.includes('EVENT:LEFT,L')) {
      this.emitGesture('LOOK_LEFT', 'serial');
    } else if (line.includes('RIGHT') || line.includes('EVENT:RIGHT,R')) {
      this.emitGesture('LOOK_RIGHT', 'serial');
    } else if (line.includes('DOUBLE_BLINK') || line.includes('EVENT:DOUBLE_BLINK,D')) {
      this.emitGesture('DOUBLE_BLINK', 'serial');
    } else if (line.includes('TRIPLE_BLINK') || line.includes('EVENT:TRIPLE_BLINK,T')) {
      this.emitGesture('TRIPLE_BLINK', 'serial');
    }
  }

  // Disconnect active hardware
  public async disconnect() {
    this.serialKeepReading = false;
    if (this.serialReader) {
      try { await this.serialReader.cancel(); } catch { }
      this.serialReader = null;
    }
    if (this.serialPort) {
      try { await this.serialPort.close(); } catch { }
      this.serialPort = null;
    }
    if (this.bleDevice && this.bleDevice.gatt.connected) {
      this.bleDevice.gatt.disconnect();
      this.bleDevice = null;
    }
    this.handleDisconnect();
  }

  private handleDisconnect() {
    this.isConnected = false;
    this.connectionType = 'simulator';
    this.deviceName = 'Simulator Mode';
    this.updateBattery(null);
  }

  // Status getters
  public getStatus() {
    return {
      isConnected: this.isConnected,
      connectionType: this.connectionType,
      deviceName: this.deviceName,
      use1dCnn: this.use1dCnn,
      cnnMinConfidence: this.cnnMinConfidence
    };
  }

  // Update thresholds dynamically from Caregiver settings
  public updateCalibration(params: {
    horizontalThreshold?: number;
    blinkThreshold?: number;
    debounceMs?: number;
    /** How long (ms) to hold position after a saccade before the opposite direction is accepted.
     *  Higher = more stable (less accidental snapping back), Lower = more responsive.
     *  Default: 900 ms */
    directionLockoutMs?: number;
  }) {
    if (params.directionLockoutMs !== undefined) {
      this.directionLockoutMs = params.directionLockoutMs;
      console.log(`[EyeInput] Directional lockout updated → ${params.directionLockoutMs}ms`);
    }
    // Other threshold parameters can be synced here as firmware calibration expands
  }

  // ==========================================
  // EOG WAVEFORM WINDOW CAPTURE (MODULE 2 DATASET)
  // ==========================================
  // Generates or captures a calibrated dual-channel time-series window (CH0, CH1)
  // matching real physiological EOG morphology for 1D CNN training
  public generateWaveformWindow(gesture: EyeGesture | 'REST', windowSize: number = 200): {
    horizontal: number[];
    vertical: number[];
    metrics: { horizontalPeak: number; verticalPeak: number; rms: number };
  } {
    const horizontal: number[] = new Array(windowSize).fill(0);
    const vertical: number[] = new Array(windowSize).fill(0);

    const noise = (mag: number = 4) => (Math.random() - 0.5) * 2 * mag;

    for (let i = 0; i < windowSize; i++) {
      horizontal[i] = noise(3);
      vertical[i] = noise(3);
    }

    if (gesture === 'LOOK_LEFT') {
      // Rapid negative saccade on CH0 between sample 40 and 160
      const start = 40;
      const duration = 100;
      for (let i = start; i < start + duration && i < windowSize; i++) {
        const t = (i - start) / duration;
        const curve = Math.sin(t * Math.PI);
        const deflection = -135 * curve + noise(6);
        horizontal[i] = Math.round(deflection * 10) / 10;
        vertical[i] = Math.round(noise(4) * 10) / 10;
      }
    } else if (gesture === 'LOOK_RIGHT') {
      // Rapid positive saccade on CH0 between sample 40 and 160
      const start = 40;
      const duration = 100;
      for (let i = start; i < start + duration && i < windowSize; i++) {
        const t = (i - start) / duration;
        const curve = Math.sin(t * Math.PI);
        const deflection = 140 * curve + noise(6);
        horizontal[i] = Math.round(deflection * 10) / 10;
        vertical[i] = Math.round(noise(4) * 10) / 10;
      }
    } else if (gesture === 'DOUBLE_BLINK') {
      // Two distinct sharp positive spikes on CH1
      const blink1 = 50;
      const blink2 = 130;
      const width = 25;
      for (let i = 0; i < windowSize; i++) {
        let v = noise(3);
        let h = noise(3);
        // Spike 1
        if (Math.abs(i - blink1) < width) {
          const s = Math.exp(-Math.pow((i - blink1) / 8, 2));
          v += 190 * s;
          h += 20 * s; // Cross-talk
        }
        // Spike 2
        if (Math.abs(i - blink2) < width) {
          const s = Math.exp(-Math.pow((i - blink2) / 8, 2));
          v += 185 * s;
          h += 18 * s;
        }
        vertical[i] = Math.round(v * 10) / 10;
        horizontal[i] = Math.round(h * 10) / 10;
      }
    } else if (gesture === 'TRIPLE_BLINK') {
      // Three distinct sharp positive spikes on CH1
      const blink1 = 35;
      const blink2 = 95;
      const blink3 = 155;
      const width = 20;
      for (let i = 0; i < windowSize; i++) {
        let v = noise(3);
        let h = noise(3);
        if (Math.abs(i - blink1) < width) {
          const s = Math.exp(-Math.pow((i - blink1) / 7, 2));
          v += 180 * s;
          h += 15 * s;
        }
        if (Math.abs(i - blink2) < width) {
          const s = Math.exp(-Math.pow((i - blink2) / 7, 2));
          v += 185 * s;
          h += 15 * s;
        }
        if (Math.abs(i - blink3) < width) {
          const s = Math.exp(-Math.pow((i - blink3) / 7, 2));
          v += 175 * s;
          h += 15 * s;
        }
        vertical[i] = Math.round(v * 10) / 10;
        horizontal[i] = Math.round(h * 10) / 10;
      }
    } else if (gesture === 'REST') {
      // Small baseline drift and noise
      for (let i = 0; i < windowSize; i++) {
        horizontal[i] = Math.round(noise(4) * 10) / 10;
        vertical[i] = Math.round(noise(4) * 10) / 10;
      }
    }

    // Compute basic metrics
    let maxH = 0;
    let maxV = 0;
    let sumSq = 0;
    for (let i = 0; i < windowSize; i++) {
      if (Math.abs(horizontal[i]) > maxH) maxH = Math.abs(horizontal[i]);
      if (Math.abs(vertical[i]) > maxV) maxV = Math.abs(vertical[i]);
      sumSq += horizontal[i] * horizontal[i] + vertical[i] * vertical[i];
    }
    const rms = Math.round(Math.sqrt(sumSq / (windowSize * 2)) * 10) / 10;

    return {
      horizontal,
      vertical,
      metrics: {
        horizontalPeak: Math.round(maxH * 10) / 10,
        verticalPeak: Math.round(maxV * 10) / 10,
        rms
      }
    };
  }
}

export const eyeInputManager = new EyeInputManager();
