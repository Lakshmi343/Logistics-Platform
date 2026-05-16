const mongoose = require('mongoose');

const hubSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  location: { type: String }, // e.g. City Name or Coordinates
  status: { type: String, enum: ['Active', 'Inactive', 'Maintenance'], default: 'Active' }
}, { timestamps: true });


const Hub = mongoose.model('Hub', hubSchema);
module.exports = Hub;
