const fs = require('fs');
const path = require('path');

let cachedBundle = null;

function loadBundle() {
  const bundlePath = path.join(__dirname, '..', 'data', 'sasrec_bundle.json');
  if (!fs.existsSync(bundlePath)) {
    return null;
  }
  if (!cachedBundle) {
    cachedBundle = JSON.parse(fs.readFileSync(bundlePath, 'utf-8'));
  }
  return cachedBundle;
}

function reloadBundle() {
  cachedBundle = null;
  return loadBundle();
}

function layerNorm(vec, weight, bias, eps = 1e-5) {
  const n = vec.length;
  let mean = 0;
  for (let i = 0; i < n; i++) mean += vec[i];
  mean /= n;
  let variance = 0;
  for (let i = 0; i < n; i++) {
    const d = vec[i] - mean;
    variance += d * d;
  }
  variance /= n;
  const invStd = 1 / Math.sqrt(variance + eps);
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = (vec[i] - mean) * invStd * weight[i] + bias[i];
  }
  return out;
}

function linearVec(vec, weightMat, biasVec) {
  // weightMat: [outDim, inDim]
  const outDim = weightMat.length;
  const inDim = vec.length;
  const out = new Array(outDim);
  for (let o = 0; o < outDim; o++) {
    let sum = biasVec ? biasVec[o] : 0;
    const row = weightMat[o];
    for (let i = 0; i < inDim; i++) {
      sum += row[i] * vec[i];
    }
    out[o] = sum;
  }
  return out;
}

function gelu(x) {
  return 0.5 * x * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x * x * x)));
}

function softmax(arr) {
  let maxVal = -Infinity;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] > maxVal) maxVal = arr[i];
  }
  const exps = new Array(arr.length);
  let sum = 0;
  for (let i = 0; i < arr.length; i++) {
    const e = Math.exp(arr[i] - maxVal);
    exps[i] = e;
    sum += e;
  }
  for (let i = 0; i < arr.length; i++) {
    exps[i] /= sum || 1;
  }
  return exps;
}

function runTransformerBlock(seq, padMask, weights, layerIdx, dModel, nHeads) {
  const L = seq.length;
  const headDim = dModel / nHeads;
  const prefix = `blocks.${layerIdx}`;

  const norm1 = seq.map((v) =>
    layerNorm(v, weights[`${prefix}.attn_norm.weight`], weights[`${prefix}.attn_norm.bias`])
  );

  // PyTorch MultiheadAttention packs Q, K, V in [3*dModel, dModel]
  const inProjW = weights[`${prefix}.attn.in_proj_weight`];
  const inProjB = weights[`${prefix}.attn.in_proj_bias`];
  const outProjW = weights[`${prefix}.attn.out_proj.weight`];
  const outProjB = weights[`${prefix}.attn.out_proj.bias`];

  const Q = new Array(L);
  const K = new Array(L);
  const V = new Array(L);
  for (let t = 0; t < L; t++) {
    const qkv = linearVec(norm1[t], inProjW, inProjB);
    Q[t] = qkv.slice(0, dModel);
    K[t] = qkv.slice(dModel, 2 * dModel);
    V[t] = qkv.slice(2 * dModel, 3 * dModel);
  }

  const attnOutSeq = Array.from({ length: L }, () => new Array(dModel).fill(0));
  const scale = 1 / Math.sqrt(headDim);

  for (let h = 0; h < nHeads; h++) {
    const off = h * headDim;
    for (let i = 0; i < L; i++) {
      const scores = new Array(L).fill(-1e9);
      let anyValid = false;
      for (let j = 0; j <= i; j++) {
        if (padMask[j]) continue;
        anyValid = true;
        let dot = 0;
        for (let d = 0; d < headDim; d++) {
          dot += Q[i][off + d] * K[j][off + d];
        }
        scores[j] = dot * scale;
      }
      if (!anyValid) {
        scores[i] = 0;
      }
      const attnWeights = softmax(scores);
      for (let j = 0; j <= i; j++) {
        if (padMask[j] && anyValid) continue;
        const w = attnWeights[j];
        for (let d = 0; d < headDim; d++) {
          attnOutSeq[i][off + d] += w * V[j][off + d];
        }
      }
    }
  }

  // Residual 1 + out_proj
  const afterAttn = seq.map((v, t) => {
    const proj = linearVec(attnOutSeq[t], outProjW, outProjB);
    return v.map((val, d) => val + proj[d]);
  });

  // FFN
  const ffnW1 = weights[`${prefix}.ffn.0.weight`];
  const ffnB1 = weights[`${prefix}.ffn.0.bias`];
  const ffnW2 = weights[`${prefix}.ffn.3.weight`];
  const ffnB2 = weights[`${prefix}.ffn.3.bias`];

  return afterAttn.map((v) => {
    const n2 = layerNorm(v, weights[`${prefix}.ffn_norm.weight`], weights[`${prefix}.ffn_norm.bias`]);
    const h1 = linearVec(n2, ffnW1, ffnB1).map(gelu);
    const h2 = linearVec(h1, ffnW2, ffnB2);
    return v.map((val, d) => val + h2[d]);
  });
}

function canonicalize(category, label, aliases) {
  const key = `${category}::${label}`;
  return (aliases && aliases[key]) || key;
}

/**
 * Predicts top-K personalized communication needs using the trained Time-Aware SASRec model
 * blended with live time-of-day routine priors.
 */
function recommendNeeds(recentRecords = [], targetHour = new Date().getHours(), topK = 4) {
  const bundle = loadBundle();
  if (!bundle) {
    return { ready: false, suggestions: [], reason: 'SASRec bundle not found' };
  }

  const { config, catalog, itemToIdx, labelAliases, weights, priors } = bundle;
  const maxLen = config.maxLen;
  const dModel = config.dModel;

  // Map recent MongoDB records to canonical item indices
  const mapped = recentRecords
    .map((r) => ({
      itemId: canonicalize(r.category || 'custom', r.label || '', labelAliases),
      dt: r.createdAt ? new Date(r.createdAt) : new Date(),
    }))
    .filter((ev) => itemToIdx[ev.itemId] !== undefined)
    .slice(-maxLen);

  const padLen = maxLen - mapped.length;
  const seqItems = new Array(padLen).fill(0);
  const seqHours = new Array(padLen).fill(0);
  const seqTimeFeats = Array.from({ length: padLen }, () => [0, 0, 0]);

  for (let i = 0; i < mapped.length; i++) {
    const ev = mapped[i];
    seqItems.push(itemToIdx[ev.itemId]);
    const h = ev.dt.getHours();
    seqHours.push(h);
    let deltaFeat = 0;
    if (i > 0) {
      const deltaMin = Math.max(0, (ev.dt.getTime() - mapped[i - 1].dt.getTime()) / 60000);
      deltaFeat = Math.min(1, Math.log1p(deltaMin) / 8);
    }
    const ang = (2 * Math.PI * h) / 24;
    seqTimeFeats.push([Math.sin(ang), Math.cos(ang), deltaFeat]);
  }

  // Build input tensor sequence [maxLen, dModel]
  const itemEmbW = weights['item_emb.weight'];
  const posEmbW = weights['pos_emb.weight'];
  const hourEmbW = weights['hour_emb.weight'];
  const timeProjW = weights['time_proj.weight'];
  const timeProjB = weights['time_proj.bias'];

  let hidden = [];
  for (let t = 0; t < maxLen; t++) {
    const iVec = itemEmbW[seqItems[t]];
    const pVec = posEmbW[t];
    const hVec = hourEmbW[seqHours[t]];
    const tfVec = linearVec(seqTimeFeats[t], timeProjW, timeProjB);
    const sumVec = new Array(dModel);
    for (let d = 0; d < dModel; d++) {
      sumVec[d] = iVec[d] + pVec[d] + hVec[d] + tfVec[d];
    }
    hidden.push(sumVec);
  }

  const padMask = seqItems.map((id) => id === 0);
  for (let layer = 0; layer < config.nLayers; layer++) {
    hidden = runTransformerBlock(hidden, padMask, weights, layer, dModel, config.nHeads);
  }

  const finalNormed = layerNorm(
    hidden[maxLen - 1],
    weights['final_norm.weight'],
    weights['final_norm.bias']
  );

  const safeHour = ((Number(targetHour) % 24) + 24) % 24;
  const qAng = (2 * Math.PI * safeHour) / 24;
  const qHourVec = hourEmbW[safeHour];
  const qTimeProj = linearVec(
    [Math.sin(qAng), Math.cos(qAng)],
    weights['query_time_proj.weight'],
    weights['query_time_proj.bias']
  );

  const userState = new Array(dModel);
  for (let d = 0; d < dModel; d++) {
    userState[d] = finalNormed[d] + 0.5 * (qHourVec[d] + qTimeProj[d]);
  }

  // Compute SASRec logits over items 1..numItems
  const sasrecLogits = new Array(catalog.length);
  for (let i = 0; i < catalog.length; i++) {
    const emb = itemEmbW[i + 1];
    let dot = 0;
    for (let d = 0; d < dModel; d++) dot += userState[d] * emb[d];
    sasrecLogits[i] = dot;
  }
  const sasrecProbs = softmax(sasrecLogits);

  // Empirical hour-of-day prior (checks +-1 hour window for smooth time routines)
  const hourCounts = {};
  let hourTotal = 0;
  for (const offset of [-1, 0, 1]) {
    const hKey = String((safeHour + offset + 24) % 24);
    const weight = offset === 0 ? 1.0 : 0.5;
    const bucket = (priors && priors.hourCounts && priors.hourCounts[hKey]) || {};
    for (const [id, cnt] of Object.entries(bucket)) {
      hourCounts[id] = (hourCounts[id] || 0) + cnt * weight;
      hourTotal += cnt * weight;
    }
  }

  // Live recent frequency boost from MongoDB records passed in
  const liveHourCounts = {};
  let liveHourTotal = 0;
  for (const r of recentRecords) {
    if (!r.createdAt) continue;
    const rh = new Date(r.createdAt).getHours();
    if (Math.abs(rh - safeHour) <= 1) {
      const id = canonicalize(r.category || 'custom', r.label || '', labelAliases);
      liveHourCounts[id] = (liveHourCounts[id] || 0) + 1;
      liveHourTotal += 1;
    }
  }

  const lastItemId = mapped.length > 0 ? mapped[mapped.length - 1].itemId : null;

  const scored = catalog
    .map((item, idx) => {
      const seqProb = sasrecProbs[idx];
      const hourPrior = hourTotal > 0 ? (hourCounts[item.id] || 0) / hourTotal : 0;
      const livePrior = liveHourTotal > 0 ? (liveHourCounts[item.id] || 0) / liveHourTotal : 0;

      // Blend sequential SASRec prediction with time-of-day routine prior
      let finalScore = 0.72 * seqProb + 0.18 * hourPrior + 0.10 * livePrior;

      // Slight diversity penalty if item was literally just triggered seconds ago
      if (item.id === lastItemId) {
        finalScore *= 0.85;
      }

      let reason = 'Predicted from interaction pattern';
      if (hourPrior > 0.08 || livePrior > 0.08) {
        reason = `Routine for ${String(safeHour).padStart(2, '0')}:00`;
      } else if (mapped.length > 0) {
        reason = 'Next likely need (SASRec)';
      }

      return {
        id: item.id,
        category: item.category,
        label: item.label,
        speechText: item.speechText,
        icon: item.icon,
        score: Number(finalScore.toFixed(4)),
        sasrecProb: Number(seqProb.toFixed(4)),
        reason,
      };
    })
    // Exclude SOS & keyboard shortcut from routine quick-cards (SOS is always pinned on dashboard)
    .filter((item) => item.category !== 'sos' && item.category !== 'keyboard')
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return {
    ready: true,
    modelName: bundle.modelName,
    trainedAt: bundle.trainedAt,
    metrics: bundle.metrics,
    targetHour: safeHour,
    suggestions: scored,
  };
}

module.exports = {
  loadBundle,
  reloadBundle,
  recommendNeeds,
};
