require('dotenv').config();
const mongoose = require('mongoose');
const Hub = require('./models/Hub');
const Route = require('./models/Route');
const User = require('./models/User');

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    // Clear existing data
    await Hub.deleteMany();
    await Route.deleteMany();
    await User.deleteMany();

    // Create Admin User
    await User.create({
      name: 'Admin User',
      email: 'admin@logismart.com',
      password: 'password123',
      role: 'Admin'
    });

    // Create Hubs
    const hubs = await Hub.insertMany([
      { name: 'London Central Hub', location: 'London' },
      { name: 'Manchester Distribution', location: 'Manchester' },
      { name: 'Birmingham Logistics', location: 'Birmingham' },
      { name: 'Bristol Port Hub', location: 'Bristol' },
      { name: 'Edinburgh North Hub', location: 'Edinburgh' }
    ]);

    // Create Routes
    const [h1, h2, h3, h4, h5] = hubs;

    await Route.insertMany([
      { source: h1._id, destination: h2._id, distance: 320, travelTime: 240, fuelCost: 150 },
      { source: h1._id, destination: h3._id, distance: 190, travelTime: 120, fuelCost: 80 },
      { source: h2._id, destination: h5._id, distance: 350, travelTime: 260, fuelCost: 170 },
      { source: h3._id, destination: h2._id, distance: 130, travelTime: 90, fuelCost: 60 },
      { source: h3._id, destination: h4._id, distance: 150, travelTime: 110, fuelCost: 70 },
      { source: h4._id, destination: h1._id, distance: 200, travelTime: 150, fuelCost: 90 },
    ]);

    console.log('Database seeded successfully!');
    process.exit();
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exit(1);
  }
};

seedData();
