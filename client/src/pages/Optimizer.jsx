import React, { useState, useCallback, useEffect } from 'react';
import { ReactFlow, Background, Controls, MiniMap, applyEdgeChanges, applyNodeChanges } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { motion } from 'framer-motion';
import { Search, MapPin, Navigation, Activity } from 'lucide-react';
import api from '../services/api';
import socket, { connectSocket } from '../socket';

const Optimizer = () => {
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [optimizedPath, setOptimizedPath] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [hubsRes, routesRes] = await Promise.all([
          api.get('/hubs'),
          api.get('/routes')
        ]);
        
        const hubsData = hubsRes.data.data;
        const routesData = routesRes.data.data;

        setHubs(hubsData);

        const flowNodes = hubsData.map((hub) => ({
          id: hub._id,
          data: { label: hub.name },
          position: { x: Math.random() * 800, y: Math.random() * 600 },
          type: 'default',
        }));

        const flowEdges = routesData.map((route) => ({
          id: route._id,
          source: route.source._id,
          target: route.destination._id,
          label: `${route.distance}km`,
          className: route.isBlocked ? 'blocked' : '',
        }));

        setNodes(flowNodes);
        setEdges(flowEdges);
      } catch (err) {
        console.error('Error fetching graph data', err);
      }
    };

    fetchData();
    connectSocket();

    socket.on('routeUpdate', fetchData);
    socket.on('trafficUpdate', fetchData);

    return () => {
      socket.off('routeUpdate', fetchData);
      socket.off('trafficUpdate', fetchData);
    };
  }, []);

  const onNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );
  const onEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const handleOptimize = async () => {
    if (!source || !destination) return;
    try {
      const res = await api.get(`/routes/optimize?sourceId=${source}&destinationId=${destination}`);
      const { path, totalCost } = res.data.data;
      setOptimizedPath({ path, totalCost });

      // Highlight edges in the flow
      const highlightedEdges = edges.map(edge => {
        const isPartOfPath = path.some((nodeId, index) => 
          nodeId === edge.source && path[index + 1] === edge.target
        );
        return {
          ...edge,
          className: isPartOfPath ? 'highlighted' : (edge.className || ''),
          animated: isPartOfPath
        };
      });
      setEdges(highlightedEdges);
    } catch (err) {
      console.error('Optimization failed', err);
    }
  };

  return (
    <div className="h-full flex flex-col space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold neon-text">Route Optimizer</h2>
          <p className="text-slate-400">Calculate AI-powered delivery paths.</p>
        </div>
        
        <div className="flex items-center space-x-4 glass-panel p-4">
          <div className="flex flex-col">
            <label className="text-xs text-slate-500 mb-1">Source Hub</label>
            <select 
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded p-2 text-sm focus:border-cyan-500 outline-none"
            >
              <option value="">Select Source</option>
              {hubs.map(h => <option key={h._id} value={h._id}>{h.name}</option>)}
            </select>
          </div>
          
          <div className="flex flex-col">
            <label className="text-xs text-slate-500 mb-1">Destination Hub</label>
            <select 
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded p-2 text-sm focus:border-cyan-500 outline-none"
            >
              <option value="">Select Destination</option>
              {hubs.map(h => <option key={h._id} value={h._id}>{h.name}</option>)}
            </select>
          </div>

          <button 
            onClick={handleOptimize}
            className="mt-5 px-6 py-2 bg-cyan-600 hover:bg-cyan-500 rounded font-bold transition-all flex items-center space-x-2"
          >
            <Navigation className="w-4 h-4" />
            <span>Optimize</span>
          </button>
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-8 min-h-[500px]">
        <div className="lg:col-span-3 glass-panel relative overflow-hidden">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            fitView
            colorMode="dark"
          >
            <Background color="#334155" gap={20} />
            <Controls />
            <MiniMap 
               nodeStrokeColor={(n) => '#06b6d4'}
               nodeColor={(n) => '#0f172a'}
               maskColor="rgba(15, 23, 42, 0.7)"
            />
          </ReactFlow>
        </div>

        <div className="space-y-6">
          <div className="glass-panel p-6">
            <h3 className="text-lg font-bold mb-4 flex items-center space-x-2">
              <Activity className="w-5 h-5 text-cyan-400" />
              <span>Optimization Result</span>
            </h3>
            {optimizedPath ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                <div className="p-4 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
                  <p className="text-sm text-slate-400">Total Optimization Score</p>
                  <p className="text-3xl font-bold text-cyan-400">
                    {optimizedPath?.totalCost != null ? optimizedPath.totalCost.toFixed(2) : 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-400 mb-2">Calculated Path:</p>
                  <div className="space-y-2">
                    {optimizedPath.path.map((nodeId, i) => (
                      <div key={i} className="flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-cyan-500"></div>
                        <span className="text-sm">{hubs.find(h => h._id === nodeId)?.name}</span>
                        {i < optimizedPath.path.length - 1 && <span className="text-slate-600">→</span>}
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="text-slate-500 text-sm text-center py-10">
                Select source and destination to calculate the optimal route.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Optimizer;
