const { Worker } = require('bullmq');
const Delivery = require('../models/Delivery');
const Route = require('../models/Route');
const { findShortestPath } = require('../algorithms/dijkstra');
const { connection } = require('./queue');
const { getIo } = require('../sockets');

// Helper to build graph (same as in controller, ideally shared)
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

const worker = new Worker('routeUpdateQueue', async (job) => {
  if (job.name === 'recalculate_deliveries') {
    console.log('--- Background Job: Recalculating affected deliveries ---');
    
    const graph = await buildGraph();
    const activeDeliveries = await Delivery.find({ 
      status: { $in: ['Assigned', 'Picked Up', 'In Transit'] } 
    }).populate('sourceHub destinationHub driver');

    for (const delivery of activeDeliveries) {
      const optimization = findShortestPath(graph, delivery.sourceHub._id.toString(), delivery.destinationHub._id.toString());
      
      // Update delivery with new path if it changed
      if (optimization.path.join(',') !== delivery.optimizedPath.join(',')) {
        delivery.optimizedPath = optimization.path;
        delivery.estimatedCost = optimization.totalCost;
        await delivery.save();

        // Notify Driver & Dispatcher instantly
        getIo().emit('rerouteNotification', {
          deliveryId: delivery._id,
          trackingId: delivery.trackingId,
          newPath: optimization.path,
          message: 'Route recalculated due to network traffic changes.'
        });
      }
    }
  }
}, { connection });

worker.on('completed', (job) => console.log(`Job ${job.id} completed.`));
worker.on('failed', (job, err) => console.error(`Job ${job.id} failed:`, err));

module.exports = worker;
