// Hybrid Keyboard Word & Sentence Recommendation Service
// Combines:
//  1) Patient UX History (MongoDB PatientRequest spoken/typed phrases + time-of-day needs)
//  2) General Assistive Action Corpus (daily, medical, comfort, family sentences & word transitions)
//  3) Optional LLM Enhancement (configurable via LLM_PROVIDER / LLM_BASE_URL / LLM_MODEL / LLM_API_KEY)

const GENERAL_ACTION_SENTENCES = [
  'I need some water please.',
  'I am thirsty, please give me warm water.',
  'I am feeling cold, please put a blanket on me.',
  'I am feeling warm, please turn on the fan.',
  'Please adjust my pillow, it is uncomfortable.',
  'Please turn me gently to my left side.',
  'Please turn me gently to my right side.',
  'Please raise my bed so I can sit up.',
  'Please lower my bed so I can rest flat.',
  'I have a headache, please check on me.',
  'I am experiencing pain, please call the doctor.',
  'Is it time for my scheduled medicine?',
  'I need to use the washroom urgently.',
  'Please help me wash my hands and face.',
  'I would like something soft to eat.',
  'I am tired and want to sleep now.',
  'Thank you very much for taking care of me.',
  'Please stay with me and talk for a while.',
  'Please hold my hand.',
  'I love you so much.',
  'Can we open the window for fresh air?',
  'What time is it right now?',
  'Please call my family member.',
  'Yes, I agree with that.',
  'No, I do not want that right now.'
];

const GENERAL_WORDS = [
  'HELLO', 'HELP', 'HOW', 'HERE', 'HUNGRY', 'HURT', 'HEADACHE', 'HAND', 'HOT',
  'THANK', 'THANKS', 'THE', 'THAT', 'THIS', 'THIRSTY', 'TIRED', 'TIME', 'TOILET', 'TURN',
  'PLEASE', 'PAIN', 'PILLOW', 'POSITION', 'PHONE', 'PORRIDGE',
  'YES', 'NO', 'NEED', 'NURSE', 'NOT', 'NOW',
  'I', 'AM', 'IS', 'IT', 'IN', 'MY', 'ME', 'MORE', 'LOVE', 'YOU', 'LIKE', 'LATER', 'LITTLE', 'LEFT', 'RIGHT',
  'WATER', 'WARM', 'WASHROOM', 'WANT', 'WHAT', 'WHEN', 'WHERE', 'WINDOW',
  'DOCTOR', 'MEDICINE', 'COLD', 'BLANKET', 'FAN', 'GOOD', 'BAD', 'FAMILY', 'SLEEP', 'SOUP', 'FOOD', 'FRUIT', 'FEELING', 'COMFORTABLE', 'UNCOMFORTABLE', 'SIT', 'UP', 'DOWN', 'CALL', 'STAY', 'TALK'
];

function tokenize(str) {
  return (str || '')
    .replace(/[^\w\s']/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function buildUxStats(records = []) {
  const wordFreq = new Map();
  const bigramFreq = new Map();
  const phraseFreq = new Map();

  const addSentence = (sentence, weight = 1) => {
    const clean = (sentence || '').trim();
    if (clean.length >= 2) {
      phraseFreq.set(clean, (phraseFreq.get(clean) || 0) + weight);
    }
    const tokens = tokenize(clean.toUpperCase());
    for (let i = 0; i < tokens.length; i++) {
      const w = tokens[i];
      wordFreq.set(w, (wordFreq.get(w) || 0) + weight);
      if (i > 0) {
        const prev = tokens[i - 1];
        if (!bigramFreq.has(prev)) bigramFreq.set(prev, new Map());
        const nextMap = bigramFreq.get(prev);
        nextMap.set(w, (nextMap.get(w) || 0) + weight);
      }
    }
  };

  // Seed with general assistive corpus (weight 1)
  for (const s of GENERAL_ACTION_SENTENCES) {
    addSentence(s, 1);
  }
  for (const w of GENERAL_WORDS) {
    wordFreq.set(w, (wordFreq.get(w) || 0) + 1);
  }

  // Boost strongly with actual patient UX history (weight 4 for recent/keyboard, 2.5 for routine)
  for (const rec of records) {
    const w = rec.category === 'keyboard' || rec.category === 'custom' ? 4 : 2.5;
    if (rec.speechText && rec.category !== 'sos') {
      addSentence(rec.speechText, w);
    }
  }

  return { wordFreq, bigramFreq, phraseFreq };
}

function getLocalRecommendations(text = '', records = [], targetHour = new Date().getHours()) {
  const { wordFreq, bigramFreq, phraseFreq } = buildUxStats(records);
  const raw = text || '';
  const hasTrailingSpace = /\s$/.test(raw);
  const tokens = tokenize(raw.toUpperCase());
  const currentPrefix = !hasTrailingSpace && tokens.length > 0 ? tokens[tokens.length - 1] : '';
  const prevWord = hasTrailingSpace
    ? tokens[tokens.length - 1] || ''
    : tokens.length >= 2
      ? tokens[tokens.length - 2]
      : '';

  // 1. Word Recommendations (prefix completion OR next-word prediction)
  const wordScores = new Map();

  if (currentPrefix) {
    for (const [word, freq] of wordFreq.entries()) {
      if (word.startsWith(currentPrefix) && word !== currentPrefix) {
        let score = freq;
        if (prevWord && bigramFreq.has(prevWord)) {
          score += (bigramFreq.get(prevWord).get(word) || 0) * 5;
        }
        wordScores.set(word, score);
      }
    }
  } else if (prevWord && bigramFreq.has(prevWord)) {
    for (const [nextW, freq] of bigramFreq.get(prevWord).entries()) {
      wordScores.set(nextW, freq * 5 + (wordFreq.get(nextW) || 0));
    }
  } else {
    // Starter words for empty text
    for (const starter of ['I', 'PLEASE', 'WATER', 'NEED', 'HELP', 'PAIN', 'THANK']) {
      wordScores.set(starter, (wordFreq.get(starter) || 1) * 2);
    }
  }

  const wordSuggestions = Array.from(wordScores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word]) => word);

  // 2. Sentence Recommendations (UX history + general assistive actions + time-of-day relevance)
  const lowerInput = raw.trim().toLowerCase();
  const safeHour = ((Number(targetHour) % 24) + 24) % 24;
  const sentenceCandidates = [];

  for (const [phrase, baseScore] of phraseFreq.entries()) {
    const lowerPhrase = phrase.toLowerCase();
    let score = baseScore;

    if (lowerInput) {
      if (lowerPhrase.startsWith(lowerInput)) {
        score += 40;
      } else if (lowerPhrase.includes(lowerInput)) {
        score += 22;
      } else {
        const inputWords = tokenize(lowerInput);
        let overlap = 0;
        for (const iw of inputWords) {
          if (lowerPhrase.includes(iw)) overlap += 1;
        }
        if (overlap === 0) continue;
        score += overlap * 10;
      }
    } else {
      // Time-of-day boost when keyboard is empty
      if (safeHour >= 20 || safeHour <= 5) {
        if (/sleep|tired|blanket|cold|flat|pillow/i.test(phrase)) score += 6;
      } else if (safeHour >= 7 && safeHour <= 11) {
        if (/water|eat|soft|wash|sit up|medicine/i.test(phrase)) score += 6;
      } else if (safeHour >= 12 && safeHour <= 17) {
        if (/water|meal|soup|washroom|fan|turn/i.test(phrase)) score += 6;
      }
    }

    sentenceCandidates.push({ text: phrase, score });
  }

  // Fallback top general sentences if input matched nothing
  if (sentenceCandidates.length === 0) {
    for (const s of GENERAL_ACTION_SENTENCES.slice(0, 4)) {
      sentenceCandidates.push({ text: s, score: 1 });
    }
  }

  const sentenceSuggestions = sentenceCandidates
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((s) => s.text);

  return {
    wordSuggestions,
    sentenceSuggestions,
  };
}

function resolveLlmConfig() {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) return null;

  const provider = (process.env.LLM_PROVIDER || 'auto').toLowerCase();
  const customUrl = process.env.LLM_BASE_URL;
  const customModel = process.env.LLM_MODEL;

  const providerDefaults = {
    openai: { url: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o-mini', authHeader: 'Bearer' },
    groq: { url: 'https://api.groq.com/openai/v1/chat/completions', model: 'llama-3.1-8b-instant', authHeader: 'Bearer' },
    mistral: { url: 'https://api.mistral.ai/v1/chat/completions', model: 'mistral-small-latest', authHeader: 'Bearer' },
    openrouter: { url: 'https://openrouter.ai/api/v1/chat/completions', model: 'meta-llama/llama-3.1-8b-instruct:free', authHeader: 'Bearer' },
    sarvam: { url: 'https://api.sarvam.ai/v1/chat/completions', model: 'sarvam-m', authHeader: 'api-subscription-key' },
    azure: { url: customUrl || '', model: customModel || 'gpt-5-mini', authHeader: 'api-key' },
    gemini: { url: `https://generativelanguage.googleapis.com/v1beta/models/${customModel || 'gemini-2.0-flash'}:generateContent?key=${apiKey}`, model: customModel || 'gemini-2.0-flash', authHeader: 'none' }
  };

  if (provider === 'azure') {
    if (!customUrl) return null; // Requires Azure AI Foundry endpoint URL (LLM_BASE_URL)
    let azureUrl = customUrl.trim().replace(/\/+$/, '');
    const modelName = customModel || 'gpt-5-mini';
    const apiVersion = process.env.AZURE_OPENAI_API_VERSION || '2025-01-01-preview';
    if (!azureUrl.includes('/chat/completions')) {
      if (azureUrl.endsWith('/openai/v1')) {
        azureUrl = `${azureUrl}/chat/completions`;
      } else if (azureUrl.includes('services.ai.azure.com')) {
        azureUrl = `${azureUrl}/models/chat/completions?api-version=2024-05-01-preview`;
      } else {
        azureUrl = `${azureUrl}/openai/deployments/${encodeURIComponent(modelName)}/chat/completions?api-version=${apiVersion}`;
      }
    }
    return {
      provider: 'azure',
      url: azureUrl,
      model: modelName,
      apiKey,
      authHeader: 'api-key',
    };
  }

  if (customUrl) {
    return {
      provider: provider === 'auto' ? 'custom' : provider,
      url: customUrl,
      model: customModel || 'gpt-4o-mini',
      apiKey,
      authHeader: process.env.LLM_AUTH_HEADER || 'Bearer',
    };
  }

  if (provider !== 'auto' && providerDefaults[provider]) {
    const cfg = providerDefaults[provider];
    return {
      provider,
      url: cfg.url,
      model: customModel || cfg.model,
      apiKey,
      authHeader: cfg.authHeader,
    };
  }

  // Key prefix heuristic if provider='auto'
  if (apiKey.startsWith('AIza')) return { provider: 'gemini', ...providerDefaults.gemini, apiKey };
  if (apiKey.startsWith('gsk_')) return { provider: 'groq', ...providerDefaults.groq, apiKey };
  if (apiKey.startsWith('sk-or-')) return { provider: 'openrouter', ...providerDefaults.openrouter, apiKey };
  if (apiKey.startsWith('sk-')) return { provider: 'openai', ...providerDefaults.openai, apiKey };

  return null;
}

async function tryLlmRecommend(text, records, targetHour) {
  const cfg = resolveLlmConfig();
  if (!cfg) return null;

  const recentSummary = records
    .slice(-8)
    .map((r) => `${r.category}:${r.label}`)
    .join(', ');

  const prompt = [
    'You are an assistive communication autocomplete engine for a Locked-In Syndrome patient.',
    `Current local hour: ${targetHour}:00. Recent patient UX actions: [${recentSummary || 'none'}].`,
    `Current typed text: "${text}"`,
    'Return ONLY strict JSON: {"words":["WORD1","WORD2","WORD3"],"sentences":["Sentence 1.","Sentence 2.","Sentence 3."]}',
    'Words must be uppercase completions or next words. Sentences must be concise, polite first-person patient needs or expressions.'
  ].join('\n');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2200);

  try {
    let rawContent = '';
    if (cfg.provider === 'gemini') {
      const res = await fetch(cfg.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const data = await res.json();
      rawContent = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else {
      const headers = { 'Content-Type': 'application/json' };
      if (cfg.authHeader === 'api-subscription-key' || cfg.authHeader === 'api-key') {
        headers[cfg.authHeader] = cfg.apiKey;
      } else if (cfg.authHeader !== 'none') {
        headers['Authorization'] = `${cfg.authHeader} ${cfg.apiKey}`;
      }
      const isGpt5 = /^gpt-5/i.test(cfg.model || '');
      const bodyPayload = {
        model: cfg.model,
        messages: [{ role: 'user', content: prompt }],
      };
      if (isGpt5) {
        bodyPayload.max_completion_tokens = 250;
      } else {
        bodyPayload.temperature = 0.3;
        bodyPayload.max_tokens = 180;
      }
      const res = await fetch(cfg.url, {
        method: 'POST',
        headers,
        body: JSON.stringify(bodyPayload),
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const data = await res.json();
      rawContent = data?.choices?.[0]?.message?.content || '';
    }

    const match = rawContent.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const parsed = JSON.parse(match[0]);
    if (Array.isArray(parsed.words) && Array.isArray(parsed.sentences)) {
      return {
        provider: cfg.provider,
        wordSuggestions: parsed.words.slice(0, 5).map((w) => String(w).toUpperCase().trim()).filter(Boolean),
        sentenceSuggestions: parsed.sentences.slice(0, 4).map((s) => String(s).trim()).filter(Boolean),
      };
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function recommendKeyboard(text = '', records = [], targetHour = new Date().getHours()) {
  const local = getLocalRecommendations(text, records, targetHour);
  const llm = text && text.trim().length >= 2 ? await tryLlmRecommend(text, records, targetHour) : null;

  if (llm) {
    const mergedWords = Array.from(new Set([...llm.wordSuggestions, ...local.wordSuggestions])).slice(0, 5);
    const mergedSentences = Array.from(new Set([...llm.sentenceSuggestions, ...local.sentenceSuggestions])).slice(0, 4);
    return {
      source: `llm(${llm.provider})+ux`,
      wordSuggestions: mergedWords,
      sentenceSuggestions: mergedSentences,
    };
  }

  return {
    source: 'ux+general',
    wordSuggestions: local.wordSuggestions,
    sentenceSuggestions: local.sentenceSuggestions,
  };
}

module.exports = {
  recommendKeyboard,
  getLocalRecommendations,
};
