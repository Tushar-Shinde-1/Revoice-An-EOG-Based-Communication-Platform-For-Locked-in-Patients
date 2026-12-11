const mongoose = require('mongoose');

const EyeEventSchema = new mongoose.Schema(
    {
        gesture: {
            type: String,
            required: true,
            enum: ['LOOK_LEFT', 'LOOK_RIGHT', 'DOUBLE_BLINK', 'TRIPLE_BLINK']
        },
        source: {
            type: String,
            enum: ['ble', 'serial', 'simulator', 'keyboard'],
            default: 'simulator'
        },
        timestamp: {
            type: Date,
            default: Date.now,
            index: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model('EyeEvent', EyeEventSchema);

