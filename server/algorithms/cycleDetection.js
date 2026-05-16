/**
 * DFS based Cycle Detection for Logistics Graph
 * 
 * NOTE: In a bidirectional logistics network, cycles are expected (e.g., A <-> B).
 * This utility is now used for network auditing and visualization rather than
 * blocking route creation. Dijkstra's algorithm handles these cycles correctly.
 */

const hasCycle = (graph) => {
  const visited = new Set();
  const recStack = new Set();

  const isCyclicUtil = (v) => {
    if (!visited.has(v)) {
      visited.add(v);
      recStack.add(v);

      const neighbors = graph[v] || {};
      for (let neighbor in neighbors) {
        if (!visited.has(neighbor) && isCyclicUtil(neighbor)) {
          return true;
        } else if (recStack.has(neighbor)) {
          return true;
        }
      }
    }
    recStack.delete(v);
    return false;
  };

  for (let node in graph) {
    if (isCyclicUtil(node)) {
      return true;
    }
  }

  return false;
};

module.exports = { hasCycle };
