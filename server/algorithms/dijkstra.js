/**
 * Dijkstra's Algorithm for Logistics Route Optimization
 * 
 * Cost Formula:
 * Total Cost = (distance * w1) + (travelTime * w2) + (fuelCost * w3) + trafficPenalty
 */

class PriorityQueue {
  constructor() {
    this.values = [];
  }
  enqueue(val, priority) {
    this.values.push({ val, priority });
    this.sort();
  }
  dequeue() {
    return this.values.shift();
  }
  sort() {
    this.values.sort((a, b) => a.priority - b.priority);
  }
}

const findShortestPath = (graph, startNode, endNode) => {
  const distances = {};
  const previous = {};
  const pq = new PriorityQueue();
  const path = [];
  let smallest;

  // Initialize with startNode
  distances[startNode] = 0;
  pq.enqueue(startNode, 0);
  previous[startNode] = null;

  // Track all discovered nodes
  const discovered = new Set([startNode]);

  while (pq.values.length) {
    smallest = pq.dequeue().val;

    if (smallest === endNode) {
      // Build path
      while (previous[smallest]) {
        path.push(smallest);
        smallest = previous[smallest];
      }
      break;
    }

    if (smallest !== undefined && distances[smallest] !== Infinity) {
      for (let neighbor in graph[smallest]) {
        // Initialize neighbor if not seen before
        if (distances[neighbor] === undefined) {
          distances[neighbor] = Infinity;
          previous[neighbor] = null;
        }

        // Calculate weight based on formula
        const edge = graph[smallest][neighbor];
        
        // Skip blocked routes
        if (edge.isBlocked) continue;

        const weight = (edge.distance * 1) + (edge.travelTime * 1) + (edge.fuelCost * 1) + (edge.trafficPenalty || 0);
        const candidate = distances[smallest] + weight;

        if (candidate < distances[neighbor]) {
          distances[neighbor] = candidate;
          previous[neighbor] = smallest;
          pq.enqueue(neighbor, candidate);
        }
      }
    }
  }

  return {
    path: path.concat(startNode).reverse(),
    totalCost: distances[endNode],
    details: {
      distance: 0, // Should be calculated if needed
      time: 0,
      fuel: 0
    }
  };
};

module.exports = { findShortestPath };
