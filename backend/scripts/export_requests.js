const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const PatientRequest = require('../models/PatientRequest');

async function exportRequests() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/revoice_lis';
  await mongoose.connect(mongoUri);

  const docs = await PatientRequest.find().sort({ createdAt: 1 }).lean();
  const outPath = path.join(__dirname, '..', '..', 'ml', 'data', 'patient_requests.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify({
    exportedAt: new Date().toISOString(),
    count: docs.length,
    records: docs
  }, null, 2));

  console.log(`Exported ${docs.length} PatientRequest records -> ${outPath}`);
  await mongoose.disconnect();
}

exportRequests().catch((err) => {
  console.error('Export failed:', err);
  process.exit(1);
});
