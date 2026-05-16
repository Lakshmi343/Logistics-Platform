const Delivery = require('../models/Delivery');
const User = require('../models/User');
const Route = require('../models/Route');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const AppError = require('../utils/appError');
const { findShortestPath } = require('../algorithms/dijkstra');
const { getIo } = require('../sockets');

// Helper: Build graph for Dijkstra
const buildGraph = async () => {
  const routes = await Route.find().populate('source destination');
  const graph = {};
  routes.forEach(route => {
    const sId = route.source._id.toString();
    const dId = route.destination._id.toString();
    if (!graph[sId]) graph[sId] = {};
    graph[sId][dId] = {
      distance: route.distance,
      travelTime: route.travelTime,
      fuelCost: route.fuelCost,
      trafficPenalty: route.trafficPenalty,
      isBlocked: route.isBlocked
    };
  });
  return graph;
};

exports.createDelivery = asyncHandler(async (req, res, next) => {
  const { sourceHub, destinationHub, receiver, package, driverId } = req.body;

  // 1. Calculate Optimized Path initially
  const graph = await buildGraph();
  const optimization = findShortestPath(graph, sourceHub, destinationHub);

  if (optimization.totalCost === Infinity) {
    return next(new AppError('No valid path exists between these hubs currently.', 400));
  }

  // 2. Generate Tracking ID
  const trackingId = `LOGI-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

  // 3. Create Delivery
  const delivery = await Delivery.create({
    trackingId,
    dispatcher: req.user._id,
    driver: driverId,
    sourceHub,
    destinationHub,
    receiver,
    package,
    optimizedPath: optimization.path,
    estimatedCost: optimization.totalCost,
    status: driverId ? 'Assigned' : 'Pending'
  });

  // 4. Update Driver Status if assigned
  if (driverId) {
    await User.findByIdAndUpdate(driverId, { availabilityStatus: 'On Delivery' });
  }

  // 5. Notify Socket Clients
  getIo().emit('deliveryUpdate', { action: 'CREATED', delivery });

  ApiResponse.created(res, 'Delivery created and optimized successfully', delivery);
});

exports.getDeliveries = asyncHandler(async (req, res, next) => {
  let query = {};
  if (req.user.role === 'Dispatcher') query = { dispatcher: req.user._id };
  if (req.user.role === 'Driver') query = { driver: req.user._id };

  const deliveries = await Delivery.find(query)
    .populate('sourceHub destinationHub driver dispatcher')
    .sort('-createdAt');
    
  ApiResponse.success(res, 'Deliveries fetched', deliveries);
});

exports.updateDeliveryStatus = asyncHandler(async (req, res, next) => {
  const { status, note, lat, lng } = req.body;
  const delivery = await Delivery.findById(req.params.id);

  if (!delivery) return next(new AppError('Delivery not found', 404));

  delivery.status = status;
  delivery.statusLogs.push({ status, note, location: note });
  
  if (lat && lng) {
    delivery.currentLocation = { lat, lng, lastUpdated: new Date() };
  }

  if (status === 'Delivered' && delivery.driver) {
    await User.findByIdAndUpdate(delivery.driver, { availabilityStatus: 'Available' });
  }

  await delivery.save();

  // Notify Dispatcher and Driver
  getIo().emit('deliveryUpdate', { action: 'STATUS_UPDATED', deliveryId: delivery._id, status });

  ApiResponse.success(res, 'Status updated', delivery);
});

exports.getDriverStats = asyncHandler(async (req, res, next) => {
  const stats = await Delivery.aggregate([
    { $match: { driver: req.user._id } },
    {
      $group: {
        _id: null,
        totalDeliveries: { $sum: 1 },
        completed: { $sum: { $cond: [{ $eq: ["$status", "Delivered"] }, 1, 0] } },
        failed: { $sum: { $cond: [{ $eq: ["$status", "Failed Delivery"] }, 1, 0] } },
        totalDistance: { $sum: "$estimatedDistance" || 100 }, // Fallback for simulation
        totalEarnings: { $sum: "$deliveryFee" || 50 } // Fallback for simulation
      }
    }
  ]);

  const history = await Delivery.find({ driver: req.user._id })
    .populate('sourceHub destinationHub')
    .sort('-updatedAt')
    .limit(10);

  ApiResponse.success(res, 'Driver analytics fetched', {
    summary: stats[0] || { totalDeliveries: 0, completed: 0, failed: 0, totalDistance: 0, totalEarnings: 0 },
    history
  });
});

exports.updateDriverLocation = asyncHandler(async (req, res, next) => {
  const { lat, lng } = req.body;
  
  await User.findByIdAndUpdate(req.user._id, { 
    currentLiveLocation: { lat, lng } 
  });

  // Emit live movement to Dispatchers
  getIo().emit('driverMovement', { driverId: req.user._id, lat, lng });

  ApiResponse.success(res, 'Location updated', { lat, lng });
});
