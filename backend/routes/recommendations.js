const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const PatientRequest = require('../models/PatientRequest');
const { recommendNeeds } = require('../services/sasrecService');
const { recommendKeyboard } = require('../services/keyboardRecommendService');

// GET /api/recommendations/needs
// Returns Time-Aware SASRec top-K personalized routine/next-need suggestions
router.get('/needs', async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 4, 8);
    const targetHour = req.query.hour !== undefined ? Number(req.query.hour) : new Date().getHours();

    const recentRecords = await PatientRequest.find()
      .sort({ createdAt: 1 })
      .limit(200)
      .lean();

    const result = recommendNeeds(recentRecords, targetHour, limit);
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/recommendations/keyboard
// Returns UX-history + general-action (+ optional LLM) word & sentence suggestions
router.post('/keyboard', async (req, res) => {
  try {
    const { text = '', hour } = req.body || {};
    const targetHour = hour !== undefined ? Number(hour) : new Date().getHours();

    const recentRecords = await PatientRequest.find()
      .sort({ createdAt: -1 })
      .limit(120)
      .lean();

    const result = await recommendKeyboard(text, recentRecords.reverse(), targetHour);
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/recommendations/models
// Exposes trained 1D CNN & Time-Aware SASRec evaluation metrics
router.get('/models', (req, res) => {
  try {
    const weightsDir = path.join(__dirname, '..', '..', 'ml', 'weights');
    const cnnReportPath = path.join(weightsDir, 'cnn_report.json');
    const sasrecReportPath = path.join(weightsDir, 'sasrec_report.json');

    const cnn = fs.existsSync(cnnReportPath) ? JSON.parse(fs.readFileSync(cnnReportPath, 'utf-8')) : null;
    const sasrec = fs.existsSync(sasrecReportPath) ? JSON.parse(fs.readFileSync(sasrecReportPath, 'utf-8')) : null;

    res.json({ success: true, cnn, sasrec });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
