const mongoose = require('mongoose');

const routeSchema = new mongoose.Schema({
  source: { type: mongoose.Schema.Types.ObjectId, ref: 'Hub', required: true },
  destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Hub', required: true },
  distance: { type: Number, required: true }, // in km
  travelTime: { type: Number, required: true }, // in minutes
  fuelCost: { type: Number, required: true }, // abstract cost unit
  trafficPenalty: { type: Number, default: 0 }, // dynamically added penalty
  isBlocked: { type: Boolean, default: false }
}, { timestamps: true });

// Prevent duplicate direct routes
routeSchema.index({ source: 1, destination: 1 }, { unique: true });

const Route = mongoose.model('Route', routeSchema);
module.exports = Route;
