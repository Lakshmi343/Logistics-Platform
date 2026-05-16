const mongoose = require('mongoose');

const deliverySchema = new mongoose.Schema({
  trackingId: { type: String, unique: true, required: true },
  dispatcher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  sourceHub: { type: mongoose.Schema.Types.ObjectId, ref: 'Hub', required: true },
  destinationHub: { type: mongoose.Schema.Types.ObjectId, ref: 'Hub', required: true },
  
  receiver: {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true }
  },

  package: {
    type: { type: String, enum: ['Standard', 'Fragile', 'Hazardous', 'Perishable'], default: 'Standard' },
    weight: Number,
    dimensions: String,
    priority: { type: String, enum: ['Normal', 'High', 'Urgent'], default: 'Normal' }
  },

  status: {
    type: String,
    enum: ['Pending', 'Assigned', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Cancelled'],
    default: 'Pending'
  },

  optimizedPath: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Hub' }],
  estimatedCost: Number,
  estimatedTime: Number,

  currentLocation: {
    lat: Number,
    lng: Number,
    lastUpdated: Date
  },

  statusLogs: [{
    status: String,
    timestamp: { type: Date, default: Date.now },
    location: String,
    note: String
  }]
}, { timestamps: true });

deliverySchema.index({ trackingId: 1 });
deliverySchema.index({ dispatcher: 1 });
deliverySchema.index({ driver: 1 });
deliverySchema.index({ status: 1 });

const Delivery = mongoose.model('Delivery', deliverySchema);
module.exports = Delivery;
