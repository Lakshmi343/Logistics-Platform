const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Please provide a name'] },
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  password: { type: String, required: [true, 'Please provide a password'], minlength: 8, select: false },
  role: { type: String, enum: ['Admin', 'Dispatcher', 'Driver'], default: 'Dispatcher' },
  phone: { type: String },
  employeeId: { type: String, unique: true, sparse: true },
  assignedHub: { type: mongoose.Schema.Types.ObjectId, ref: 'Hub' },
  status: { type: String, enum: ['Active', 'Suspended', 'Inactive'], default: 'Active' },
  profileImage: { type: String },
  lastLogin: { type: Date },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  
  // Dispatcher Specific
  department: String,
  shiftTiming: String,
  operationalZone: String,

  // Driver Specific
  licenseNumber: String,
  vehicleNumber: String,
  vehicleType: { type: String, enum: ['Bike', 'Van', 'Truck', 'Heavy Truck'] },
  availabilityStatus: { type: String, enum: ['Available', 'On Delivery', 'Off Duty'], default: 'Available' },
  currentLiveLocation: {
    lat: Number,
    lng: Number
  },
  deliveryCapacity: Number,

  emergencyContact: {
    name: String,
    phone: String
  },

  refreshToken: { type: String, select: false }
}, { timestamps: true });

userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.correctPassword = async function(candidatePassword, userPassword) {
  return await bcrypt.compare(candidatePassword, userPassword);
};

const User = mongoose.model('User', userSchema);
module.exports = User;
