// Browser-side real-time 1D CNN inference matching `ml/train_1d_cnn.py` (EOG1DCNN)
// Runs on dual-channel 200-sample EOG windows in <2ms with zero server round-trip.

import cnnWeights from '../data/cnn_weights.json';

export type CnnClass = 'LOOK_LEFT' | 'LOOK_RIGHT' | 'DOUBLE_BLINK' | 'TRIPLE_BLINK' | 'REST';

export interface CnnPrediction {
  label: CnnClass;
  confidence: number;
  probabilities: Record<CnnClass, number>;
  latencyMs: number;
}

interface ConvLayerSpec {
  weight: number[][][];
  bias: number[];
  stride: number;
  padding: number;
}

interface LinearLayerSpec {
  weight: number[][];
  bias: number[];
}

function resampleAndNormalize(signal: number[], targetLen: number): number[] {
  const n = signal.length;
  const out = new Array<number>(targetLen);
  if (n === 0) return out.fill(0);

  if (n === targetLen) {
    for (let i = 0; i < targetLen; i++) out[i] = signal[i];
  } else {
    for (let i = 0; i < targetLen; i++) {
      const pos = (i * (n - 1)) / Math.max(targetLen - 1, 1);
      const lo = Math.floor(pos);
      const hi = Math.min(lo + 1, n - 1);
      const frac = pos - lo;
      out[i] = signal[lo] * (1 - frac) + signal[hi] * frac;
    }
  }

  let mean = 0;
  for (let i = 0; i < targetLen; i++) mean += out[i];
  mean /= targetLen;

  let varSum = 0;
  for (let i = 0; i < targetLen; i++) {
    const d = out[i] - mean;
    varSum += d * d;
  }
  const std = Math.sqrt(varSum / targetLen) + 1e-6;
  for (let i = 0; i < targetLen; i++) {
    out[i] = (out[i] - mean) / std;
  }
  return out;
}

function conv1dRelu(input: number[][], layer: ConvLayerSpec): number[][] {
  const inCh = input.length;
  const inLen = input[0].length;
  const outCh = layer.weight.length;
  const kSize = layer.weight[0][0].length;
  const outLen = Math.floor((inLen + 2 * layer.padding - kSize) / layer.stride) + 1;

  const output: number[][] = Array.from({ length: outCh }, () => new Array<number>(outLen));

  for (let oc = 0; oc < outCh; oc++) {
    const wOc = layer.weight[oc];
    const bias = layer.bias[oc];
    const outRow = output[oc];
    for (let t = 0; t < outLen; t++) {
      const start = t * layer.stride - layer.padding;
      let sum = bias;
      for (let ic = 0; ic < inCh; ic++) {
        const inRow = input[ic];
        const wIc = wOc[ic];
        for (let k = 0; k < kSize; k++) {
          const idx = start + k;
          if (idx >= 0 && idx < inLen) {
            sum += inRow[idx] * wIc[k];
          }
        }
      }
      outRow[t] = sum > 0 ? sum : 0; // ReLU
    }
  }
  return output;
}

function maxPool1d(input: number[][], kernelSize = 2, stride = 2): number[][] {
  const ch = input.length;
  const inLen = input[0].length;
  const outLen = Math.floor((inLen - kernelSize) / stride) + 1;
  return Array.from({ length: ch }, (_, c) => {
    const row = input[c];
    const outRow = new Array<number>(outLen);
    for (let t = 0; t < outLen; t++) {
      let maxV = -Infinity;
      const base = t * stride;
      for (let k = 0; k < kernelSize; k++) {
        if (row[base + k] > maxV) maxV = row[base + k];
      }
      outRow[t] = maxV;
    }
    return outRow;
  });
}

function adaptiveAvgPool1d(input: number[][]): number[] {
  return input.map((row) => {
    let sum = 0;
    for (let i = 0; i < row.length; i++) sum += row[i];
    return sum / Math.max(row.length, 1);
  });
}

function linear(input: number[], layer: LinearLayerSpec, relu = false): number[] {
  const outDim = layer.weight.length;
  const out = new Array<number>(outDim);
  for (let o = 0; o < outDim; o++) {
    const w = layer.weight[o];
    let sum = layer.bias[o];
    for (let i = 0; i < input.length; i++) {
      sum += w[i] * input[i];
    }
    out[o] = relu ? (sum > 0 ? sum : 0) : sum;
  }
  return out;
}

function softmax(logits: number[]): number[] {
  let maxVal = -Infinity;
  for (let i = 0; i < logits.length; i++) {
    if (logits[i] > maxVal) maxVal = logits[i];
  }
  const exps = logits.map((v) => Math.exp(v - maxVal));
  const sum = exps.reduce((a, b) => a + b, 0) || 1;
  return exps.map((v) => v / sum);
}

class BrowserEogCnnClassifier {
  public forwardLogits(normalizedChannels: number[][]): number[] {
    const h1 = maxPool1d(conv1dRelu(normalizedChannels, cnnWeights.conv1 as ConvLayerSpec), 2, 2);
    const h2 = maxPool1d(conv1dRelu(h1, cnnWeights.conv2 as ConvLayerSpec), 2, 2);
    const h3 = adaptiveAvgPool1d(conv1dRelu(h2, cnnWeights.conv3 as ConvLayerSpec));
    const fc1 = linear(h3, cnnWeights.fc1 as LinearLayerSpec, true);
    return linear(fc1, cnnWeights.fc2 as LinearLayerSpec, false);
  }

  public predict(horizontal: number[], vertical: number[]): CnnPrediction {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const targetLen = cnnWeights.windowSize || 200;
    const hNorm = resampleAndNormalize(horizontal, targetLen);
    const vNorm = resampleAndNormalize(vertical, targetLen);

    const logits = this.forwardLogits([hNorm, vNorm]);
    const probs = softmax(logits);
    const classes = cnnWeights.classes as CnnClass[];

    let bestIdx = 0;
    for (let i = 1; i < probs.length; i++) {
      if (probs[i] > probs[bestIdx]) bestIdx = i;
    }

    const probabilities = {} as Record<CnnClass, number>;
    classes.forEach((cls, i) => {
      probabilities[cls] = Number(probs[i].toFixed(4));
    });

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      label: classes[bestIdx],
      confidence: Number(probs[bestIdx].toFixed(4)),
      probabilities,
      latencyMs: Number((t1 - t0).toFixed(2)),
    };
  }
}

export const cnnClassifier = new BrowserEogCnnClassifier();
