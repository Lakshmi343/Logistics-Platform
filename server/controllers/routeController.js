const Route = require('../models/Route');
const Hub = require('../models/Hub');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const AppError = require('../utils/appError');
const { hasCycle } = require('../algorithms/cycleDetection');
const { findShortestPath } = require('../algorithms/dijkstra');
const { getIo } = require('../sockets');

// Helper to build graph from DB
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

exports.createRoute = asyncHandler(async (req, res, next) => {
  const { source, destination } = req.body;

  // 1. Validate self-loop
  if (source === destination) {
    return next(new AppError('Source and Destination hubs must be different.', 400));
  }

  // 2. Check for existing exact duplicate before creating
  const existingRoute = await Route.findOne({ source, destination });
  if (existingRoute) {
    return next(new AppError('This exact route already exists. Use Traffic Update to modify its status.', 400));
  }

  // 3. Create route in DB
  const route = await Route.create(req.body);

  // 4. Notify clients via Socket.IO
  getIo().emit('routeUpdate', { action: 'CREATED', route });

  ApiResponse.created(res, 'Route created successfully', route);
});

exports.getAllRoutes = asyncHandler(async (req, res, next) => {
  const routes = await Route.find().populate('source destination');
  ApiResponse.success(res, 'Routes fetched successfully', routes);
});

const redisClient = require('../config/redis');

exports.optimizeRoute = asyncHandler(async (req, res, next) => {
  const { sourceId, destinationId } = req.query;

  if (!sourceId || !destinationId) {
    return next(new AppError('Please provide sourceId and destinationId', 400));
  }

  // Check Cache
  const cacheKey = `route_opt:${sourceId}:${destinationId}`;
  try {
    const cachedResult = await redisClient.get(cacheKey);
    if (cachedResult) {
      return ApiResponse.success(res, 'Optimal route (cached)', JSON.parse(cachedResult));
    }
  } catch (err) {
    // Redis is down, just proceed to calculation
  }

  const graph = await buildGraph();
  const result = findShortestPath(graph, sourceId, destinationId);

  // Set Cache (expires in 5 minutes)
  try {
    await redisClient.setex(cacheKey, 300, JSON.stringify(result));
  } catch (err) {
    // Skip caching if Redis is down
  }

  ApiResponse.success(res, 'Optimal route calculated', result);
});
exports.deleteRoute = asyncHandler(async (req, res, next) => {
  const route = await Route.findByIdAndDelete(req.params.id);
  
  if (!route) {
    return next(new AppError('No route found with that ID', 404));
  }

  // Notify clients
  getIo().emit('routeUpdate', { action: 'DELETED', routeId: req.params.id });

  ApiResponse.success(res, 'Route deleted successfully', null);
});

const AuditLog = require('../models/AuditLog');

exports.updateTraffic = asyncHandler(async (req, res, next) => {
  const { routeId, trafficPenalty, isBlocked } = req.body;

  const route = await Route.findByIdAndUpdate(routeId, { trafficPenalty, isBlocked }, { new: true }).populate('source destination');
  
  // Create Audit Log
  await AuditLog.create({
    user: req.user?._id,
    action: isBlocked ? 'ROUTE_BLOCKED' : 'TRAFFIC_UPDATED',
    details: { 
      route: `${route.source.name} → ${route.destination.name}`,
      penalty: trafficPenalty,
      isBlocked
    }
  });

  // Real-time alert
  getIo().emit('trafficUpdate', { 
    routeId, 
    trafficPenalty, 
    isBlocked,
    alert: {
      title: isBlocked ? 'Route Blocked' : 'Traffic Updated',
      message: `${route.source.name} → ${route.destination.name}`,
      time: new Date()
    }
  });

  // Trigger background recalculation for all active deliveries
  const { routeUpdateQueue } = require('../config/queue');
  await routeUpdateQueue.add('recalculate_deliveries', { routeId });

  ApiResponse.success(res, 'Traffic updated', route);
});

exports.getRecentAlerts = asyncHandler(async (req, res, next) => {
  const alerts = await AuditLog.find()
    .sort({ createdAt: -1 })
    .limit(10)
    .populate('user', 'name');
    
  ApiResponse.success(res, 'Recent alerts fetched', alerts);
});
