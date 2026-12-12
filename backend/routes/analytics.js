const express = require('express');
const router = express.Router();
const PatientRequest = require('../models/PatientRequest');
const HealthLog = require('../models/HealthLog');
const EyeEvent = require('../models/EyeEvent');
const DatasetSample = require('../models/DatasetSample');

/**
 * POST /api/analytics/eye-event
 * Logs a live eye gesture for longitudinal eye activity pattern & anomaly tracking.
 */
router.post('/eye-event', async (req, res) => {
    try {
        const { gesture, source = 'simulator' } = req.body || {};
        const validGestures = ['LOOK_LEFT', 'LOOK_RIGHT', 'DOUBLE_BLINK', 'TRIPLE_BLINK'];
        if (!validGestures.includes(gesture)) {
            return res.status(400).json({ success: false, error: 'Invalid eye gesture.' });
        }

        const event = await EyeEvent.create({
            gesture,
            source: ['ble', 'serial', 'simulator', 'keyboard'].includes(source) ? source : 'simulator',
            timestamp: new Date()
        });

        res.status(201).json({ success: true, data: event });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * Compute rule-based + statistical abnormality detections from patient requests,
 * eye events, health telemetry logs, and EOG dataset samples.
 */
function detectAbnormalities({
    requests,
    eyeEvents,
    healthLogs,
    datasetSamples,
    hourlyRequests
}) {
    const anomalies = [];
    let healthPenalty = 0;

    // 1. Blink rate abnormalities (normal resting: 10 - 24 bpm)
    if (healthLogs.length > 0) {
        const latest = healthLogs[healthLogs.length - 1];
        const avgBlink =
            healthLogs.reduce((acc, h) => acc + (Number(h.blinkRatePerMinute) || 0), 0) /
            healthLogs.length;

        const lowLogs = healthLogs.filter((h) => h.blinkRatePerMinute < 8);
        const highLogs = healthLogs.filter((h) => h.blinkRatePerMinute > 28);

        if (latest.blinkRatePerMinute < 8 || lowLogs.length >= 2) {
            healthPenalty += 22;
            anomalies.push({
                id: 'low_blink_rate',
                type: 'ocular_fatigue',
                severity: latest.blinkRatePerMinute < 6 ? 'critical' : 'warning',
                metric: `${Math.round(latest.blinkRatePerMinute)} bpm (avg ${avgBlink.toFixed(1)} bpm)`,
                detectedAt: latest.createdAt || new Date()
            });
        } else if (latest.blinkRatePerMinute > 28 || highLogs.length >= 2) {
            healthPenalty += 20;
            anomalies.push({
                id: 'high_blink_rate',
                type: 'eye_strain',
                severity: latest.blinkRatePerMinute > 34 ? 'critical' : 'warning',
                metric: `${Math.round(latest.blinkRatePerMinute)} bpm (avg ${avgBlink.toFixed(1)} bpm)`,
                detectedAt: latest.createdAt || new Date()
            });
        }

        // 2. Signal quality degradation
        const poorLogs = healthLogs.filter(
            (h) => h.signalQuality === 'poor' || h.signalQuality === 'disconnected'
        );
        if (
            latest.signalQuality === 'poor' ||
            latest.signalQuality === 'disconnected' ||
            poorLogs.length >= 3
        ) {
            healthPenalty += 15;
            anomalies.push({
                id: 'signal_degradation',
                type: 'hardware_signal',
                severity: latest.signalQuality === 'disconnected' ? 'critical' : 'warning',
                metric: `${poorLogs.length}/${healthLogs.length} poor samples`,
                detectedAt: latest.createdAt || new Date()
            });
        }
    }

    // 3. Directional saccade asymmetry (lateral fatigue or bias)
    const leftCount = eyeEvents.filter((e) => e.gesture === 'LOOK_LEFT').length;
    const rightCount = eyeEvents.filter((e) => e.gesture === 'LOOK_RIGHT').length;
    const totalSaccades = leftCount + rightCount;
    if (totalSaccades >= 10) {
        const asymmetry = Math.abs(leftCount - rightCount) / totalSaccades;
        if (asymmetry > 0.45) {
            healthPenalty += 14;
            const dominant = leftCount > rightCount ? 'LEFT' : 'RIGHT';
            anomalies.push({
                id: 'saccade_asymmetry',
                type: 'gaze_bias',
                severity: asymmetry > 0.65 ? 'warning' : 'info',
                metric: `${dominant} ${Math.round(((Math.max(leftCount, rightCount) / totalSaccades) * 100))}% (${leftCount}L / ${rightCount}R)`,
                detectedAt: eyeEvents[eyeEvents.length - 1]?.timestamp || new Date()
            });
        }
    }

    // 4. Rapid gesture burst (possible electrode artifact / involuntary spasms)
    if (eyeEvents.length >= 12) {
        const recentWindowMs = 60 * 1000;
        let maxInMinute = 0;
        let burstTime = null;
        for (let i = 0; i < eyeEvents.length; i++) {
            const tStart = new Date(eyeEvents[i].timestamp).getTime();
            let count = 1;
            for (let j = i + 1; j < eyeEvents.length; j++) {
                if (new Date(eyeEvents[j].timestamp).getTime() - tStart <= recentWindowMs) {
                    count++;
                } else {
                    break;
                }
            }
            if (count > maxInMinute) {
                maxInMinute = count;
                burstTime = eyeEvents[i].timestamp;
            }
        }
        if (maxInMinute >= 18) {
            healthPenalty += 18;
            anomalies.push({
                id: 'gesture_burst',
                type: 'artifact_spike',
                severity: maxInMinute >= 28 ? 'critical' : 'warning',
                metric: `${maxInMinute} gestures/min`,
                detectedAt: burstTime || new Date()
            });
        }
    }

    // 5. Elevated Pain / SOS urgency cluster
    const urgentReqs = requests.filter(
        (r) => r.urgency === 'emergency' || r.urgency === 'urgent' || r.category === 'pain' || r.category === 'sos'
    );
    if (urgentReqs.length >= 3) {
        healthPenalty += 22;
        anomalies.push({
            id: 'urgent_cluster',
            type: 'distress_pattern',
            severity: urgentReqs.some((r) => r.urgency === 'emergency') ? 'critical' : 'warning',
            metric: `${urgentReqs.length} urgent/pain requests`,
            detectedAt: urgentReqs[0]?.createdAt || new Date()
        });
    }

    // 6. Statistical spike in hourly request rate (Z-score > 2.2)
    const counts = hourlyRequests.map((h) => h.total);
    const nonZero = counts.filter((c) => c > 0);
    if (nonZero.length >= 4) {
        const mean = counts.reduce((a, b) => a + b, 0) / counts.length;
        const variance = counts.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / counts.length;
        const stdDev = Math.sqrt(variance);
        if (stdDev > 0.5) {
            const peakHour = hourlyRequests.reduce((best, cur) => (cur.total > best.total ? cur : best), hourlyRequests[0]);
            const zScore = (peakHour.total - mean) / stdDev;
            if (zScore >= 2.2 && peakHour.total >= 4) {
                healthPenalty += 10;
                anomalies.push({
                    id: 'activity_spike',
                    type: 'behaviour_shift',
                    severity: 'info',
                    metric: `${peakHour.total} reqs @ ${peakHour.label} (z=${zScore.toFixed(1)})`,
                    detectedAt: new Date()
                });
            }
        }
    }

    // 7. High-amplitude EOG RMS anomaly from captured samples
    const noisySamples = datasetSamples.filter(
        (s) => (s.metrics?.horizontalPeak || 0) > 260 || (s.metrics?.rms || 0) > 95
    );
    if (noisySamples.length > 0) {
        healthPenalty += 10;
        const worst = noisySamples[0];
        anomalies.push({
            id: 'eog_amplitude_anomaly',
            type: 'signal_spike',
            severity: 'warning',
            metric: `Peak ±${Math.round(worst.metrics?.horizontalPeak || 0)} µV / RMS ${Math.round(worst.metrics?.rms || 0)} µV`,
            detectedAt: worst.createdAt || new Date()
        });
    }

    const healthScore = Math.max(0, Math.min(100, 100 - healthPenalty));
    const status =
        anomalies.some((a) => a.severity === 'critical')
            ? 'critical'
            : anomalies.length > 0
                ? 'warning'
                : 'normal';

    return { healthScore, status, anomalies };
}

/**
 * GET /api/analytics/summary?hours=24
 * Returns aggregated daily activity patterns, eye activity patterns, and abnormality detection.
 */
router.get('/summary', async (req, res) => {
    try {
        const hours = Math.min(Math.max(Number(req.query.hours) || 24, 1), 168);
        const now = new Date();
        const since = new Date(now.getTime() - hours * 60 * 60 * 1000);

        const [requests, eyeEvents, healthLogs, datasetSamples] = await Promise.all([
            PatientRequest.find({ createdAt: { $gte: since } }).sort({ createdAt: -1 }).lean(),
            EyeEvent.find({ timestamp: { $gte: since } }).sort({ timestamp: 1 }).lean(),
            HealthLog.find({ createdAt: { $gte: since } }).sort({ createdAt: 1 }).lean(),
            DatasetSample.find({ createdAt: { $gte: since } }).sort({ createdAt: -1 }).limit(50).lean()
        ]);

        const hourlyBuckets = Array.from({ length: 24 }, (_, idx) => {
            const slotDate = new Date(now.getTime() - (23 - idx) * 60 * 60 * 1000);
            const hourNum = slotDate.getHours();
            return {
                hour: hourNum,
                label: `${String(hourNum).padStart(2, '0')}:00`,
                normal: 0,
                urgent: 0,
                total: 0,
                eyeGestures: 0
            };
        });

        const hourIndexMap = new Map();
        hourlyBuckets.forEach((b, i) => hourIndexMap.set(b.hour, i));

        const categoryCounts = {};
        let attendedCount = 0;
        let totalResponseMs = 0;
        let responseSamples = 0;
        let urgentCount = 0;

        for (const r of requests) {
            categoryCounts[r.category] = (categoryCounts[r.category] || 0) + 1;
            if (r.status === 'attended') attendedCount++;
            if (r.urgency === 'urgent' || r.urgency === 'emergency' || r.category === 'sos' || r.category === 'pain') {
                urgentCount++;
            }
            if (r.attendedAt && r.createdAt) {
                const diff = new Date(r.attendedAt).getTime() - new Date(r.createdAt).getTime();
                if (diff >= 0 && diff < 24 * 60 * 60 * 1000) {
                    totalResponseMs += diff;
                    responseSamples++;
                }
            }
            const h = new Date(r.createdAt).getHours();
            const idx = hourIndexMap.get(h);
            if (idx !== undefined) {
                hourlyBuckets[idx].total++;
                if (r.urgency === 'urgent' || r.urgency === 'emergency') {
                    hourlyBuckets[idx].urgent++;
                } else {
                    hourlyBuckets[idx].normal++;
                }
            }
        }

        const gestureCounts = {
            LOOK_LEFT: 0,
            LOOK_RIGHT: 0,
            DOUBLE_BLINK: 0,
            TRIPLE_BLINK: 0
        };

        for (const ev of eyeEvents) {
            if (gestureCounts[ev.gesture] !== undefined) {
                gestureCounts[ev.gesture]++;
            }
            const h = new Date(ev.timestamp).getHours();
            const idx = hourIndexMap.get(h);
            if (idx !== undefined) {
                hourlyBuckets[idx].eyeGestures++;
            }
        }

        const peakBucket = hourlyBuckets.reduce(
            (best, cur) => (cur.total + cur.eyeGestures > best.total + best.eyeGestures ? cur : best),
            hourlyBuckets[0]
        );

        const avgBlinkRate =
            healthLogs.length > 0
                ? Number(
                    (
                        healthLogs.reduce((acc, l) => acc + (Number(l.blinkRatePerMinute) || 0), 0) /
                        healthLogs.length
                    ).toFixed(1)
                )
                : 15;

        const blinkTimeline = healthLogs.slice(-24).map((h) => ({
            time: new Date(h.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            blinkRate: Math.round(h.blinkRatePerMinute || 0),
            leftSaccades: h.saccadeCount?.left || 0,
            rightSaccades: h.saccadeCount?.right || 0,
            signalQuality: h.signalQuality || 'good',
            battery: h.batteryPercentage || 95
        }));

        const categories = Object.entries(categoryCounts)
            .map(([category, count]) => ({ category, count }))
            .sort((a, b) => b.count - a.count);

        const detection = detectAbnormalities({
            requests,
            eyeEvents,
            healthLogs,
            datasetSamples,
            hourlyRequests: hourlyBuckets
        });

        res.json({
            success: true,
            data: {
                windowHours: hours,
                generatedAt: now.toISOString(),
                overview: {
                    totalRequests: requests.length,
                    attendedRequests: attendedCount,
                    pendingRequests: Math.max(0, requests.length - attendedCount),
                    urgentRequests: urgentCount,
                    avgResponseSec:
                        responseSamples > 0 ? Math.round(totalResponseMs / responseSamples / 1000) : null,
                    peakHourLabel:
                        peakBucket.total + peakBucket.eyeGestures > 0 ? peakBucket.label : null,
                    totalEyeGestures: eyeEvents.length,
                    avgBlinkRate
                },
                dailyActivity: {
                    hourlyBuckets,
                    categories
                },
                eyeActivity: {
                    gestureCounts,
                    blinkTimeline,
                    totalSaccades: gestureCounts.LOOK_LEFT + gestureCounts.LOOK_RIGHT,
                    leftRatioPct:
                        gestureCounts.LOOK_LEFT + gestureCounts.LOOK_RIGHT > 0
                            ? Math.round(
                                (gestureCounts.LOOK_LEFT /
                                    (gestureCounts.LOOK_LEFT + gestureCounts.LOOK_RIGHT)) *
                                100
                            )
                            : 50
                },
                abnormalityDetection: detection
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * POST /api/analytics/seed-demo
 * Populates 24h realistic clinical sample records (requests, eye events, and health telemetry)
 * so caregivers can preview analytics & abnormality detection immediately.
 */
router.post('/seed-demo', async (req, res) => {
    try {
        const now = Date.now();
        const hourMs = 60 * 60 * 1000;

        const healthDocs = [];
        for (let h = 23; h >= 0; h--) {
            const ts = new Date(now - h * hourMs);
            let blinkRate = 14 + ((h * 3) % 6);
            let signalQuality = 'good';
            if (h === 3 || h === 2) {
                blinkRate = 6;
                signalQuality = 'moderate';
            } else if (h === 1) {
                blinkRate = 31;
                signalQuality = 'poor';
            } else if (h === 0) {
                blinkRate = 7;
                signalQuality = 'moderate';
            }
            healthDocs.push({
                timestamp: ts,
                createdAt: ts,
                updatedAt: ts,
                blinkRatePerMinute: blinkRate,
                saccadeCount: { left: 10 + (h % 8), right: 9 + ((h + 2) % 7) },
                batteryPercentage: Math.max(62, 98 - (23 - h)),
                signalQuality,
                connectionType: 'ble',
                deviceState: h >= 1 && h <= 5 ? 'idle' : 'active'
            });
        }

        const sampleTemplates = [
            { h: 18, category: 'water', label: 'Warm Water', speechText: 'I need warm water please.', urgency: 'normal', attended: true },
            { h: 17, category: 'food', label: 'Warm Soup', speechText: 'Please give me some warm soup.', urgency: 'normal', attended: true },
            { h: 15, category: 'comfort', label: 'Adjust Pillow', speechText: 'My pillow is uncomfortable, please reposition it.', urgency: 'normal', attended: true },
            { h: 14, category: 'toilet', label: 'Wash Hands / Face', speechText: 'Please help me wash my hands and face.', urgency: 'normal', attended: true },
            { h: 12, category: 'family', label: 'Please Stay & Talk', speechText: 'Please sit with me and talk.', urgency: 'normal', attended: true },
            { h: 10, category: 'water', label: 'Sip of Water', speechText: 'Please give me a sip of water.', urgency: 'normal', attended: true },
            { h: 9, category: 'food', label: 'Main Meal / Rice', speechText: 'I want to eat my regular meal.', urgency: 'normal', attended: true },
            { h: 8, category: 'clothing', label: 'Feeling Cold / Blanket', speechText: 'I am feeling cold. Please put a blanket on me.', urgency: 'normal', attended: true },
            { h: 6, category: 'keyboard', label: 'Eye-Typed Message', speechText: 'Please open the window slightly.', urgency: 'normal', attended: true },
            { h: 4, category: 'pain', label: 'Headache', speechText: 'I have a painful headache.', urgency: 'urgent', attended: true },
            { h: 2, category: 'pain', label: 'Back / Body Ache', speechText: 'My back and body are aching severely.', urgency: 'urgent', attended: true },
            { h: 1, category: 'sos', label: 'EMERGENCY SOS', speechText: 'EMERGENCY! Immediate assistance required at patient bed!', urgency: 'emergency', attended: false }
        ];

        const requestDocs = sampleTemplates.map((t) => {
            const createdAt = new Date(now - t.h * hourMs + 15 * 60 * 1000);
            return {
                category: t.category,
                subCategory: 'demo_seed',
                label: t.label,
                speechText: t.speechText,
                language: 'en',
                urgency: t.urgency,
                status: t.attended ? 'attended' : 'pending',
                triggerMethod: 'triple_blink',
                createdAt,
                updatedAt: createdAt,
                attendedBy: t.attended ? 'Nurse / Caregiver' : null,
                attendedAt: t.attended ? new Date(createdAt.getTime() + 42 * 1000) : null
            };
        });

        const eyeDocs = [];
        for (let h = 20; h >= 0; h--) {
            const baseTime = now - h * hourMs;
            const batch = [
                { gesture: 'LOOK_LEFT', offsetMin: 5 },
                { gesture: 'LOOK_LEFT', offsetMin: 8 },
                { gesture: 'LOOK_RIGHT', offsetMin: 12 },
                { gesture: 'DOUBLE_BLINK', offsetMin: 16 },
                { gesture: 'TRIPLE_BLINK', offsetMin: 20 }
            ];
            if (h % 3 === 0) {
                batch.push({ gesture: 'LOOK_LEFT', offsetMin: 25 });
            }
            batch.forEach((b) => {
                const ts = new Date(baseTime + b.offsetMin * 60 * 1000);
                eyeDocs.push({ gesture: b.gesture, source: 'ble', timestamp: ts, createdAt: ts });
            });
        }

        await Promise.all([
            HealthLog.insertMany(healthDocs),
            PatientRequest.insertMany(requestDocs),
            EyeEvent.insertMany(eyeDocs)
        ]);

        res.status(201).json({
            success: true,
            seeded: {
                healthLogs: healthDocs.length,
                requests: requestDocs.length,
                eyeEvents: eyeDocs.length
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;

