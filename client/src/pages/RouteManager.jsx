import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Route as RouteIcon, Trash2, ShieldAlert, Loader2, Fuel, Clock, MapPin } from 'lucide-react';
import api from '../services/api';

const RouteManager = () => {
  const [routes, setRoutes] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newRoute, setNewRoute] = useState({ 
    source: '', 
    destination: '', 
    distance: '', 
    travelTime: '', 
    fuelCost: '' 
  });

  const fetchData = async () => {
    try {
      const [rRes, hRes] = await Promise.all([api.get('/routes'), api.get('/hubs')]);
      setRoutes(rRes.data.data);
      setHubs(hRes.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (newRoute.source === newRoute.destination) {
      alert('Source and Destination hubs must be different.');
      return;
    }
    try {
      await api.post('/routes', newRoute);
      setNewRoute({ source: '', destination: '', distance: '', travelTime: '', fuelCost: '' });
      setShowModal(false);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create route');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this route permanently?')) return;
    try {
      await api.delete(`/routes/${id}`);
      fetchData();
    } catch (err) {
      alert('Failed to delete route');
    }
  };

  const toggleBlock = async (id, currentStatus) => {
    try {
      await api.patch('/routes/traffic', { routeId: id, isBlocked: !currentStatus });
      fetchData();
    } catch (err) {
      alert('Failed to update status');
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold neon-text">Route Network</h2>
          <p className="text-slate-400">Define connections and costs between hubs.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 rounded-lg font-bold transition-all shadow-lg shadow-cyan-500/20"
        >
          <Plus className="w-5 h-5" />
          <span>Add Route</span>
        </button>
      </header>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-cyan-400" />
        </div>
      ) : (
        <div className="glass-panel overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-900/50 border-b border-slate-800">
                <th className="p-4 font-bold text-slate-300">Connection</th>
                <th className="p-4 font-bold text-slate-300">Distance</th>
                <th className="p-4 font-bold text-slate-300">Time</th>
                <th className="p-4 font-bold text-slate-300">Fuel Cost</th>
                <th className="p-4 font-bold text-slate-300">Status</th>
                <th className="p-4 font-bold text-slate-300">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {routes.map((route) => (
                <tr key={route._id} className="hover:bg-slate-900/30 transition-colors group">
                  <td className="p-4">
                    <div className="flex items-center space-x-2 text-sm">
                      <span className="font-bold text-cyan-400">{route.source?.name}</span>
                      <span className="text-slate-600">→</span>
                      <span className="font-bold text-cyan-400">{route.destination?.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-sm font-medium">{route.distance} km</td>
                  <td className="p-4 text-sm font-medium text-slate-400">{route.travelTime} min</td>
                  <td className="p-4 text-sm font-medium text-orange-400">{route.fuelCost} units</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest ${route.isBlocked ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
                      {route.isBlocked ? 'Blocked' : 'Active'}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={() => toggleBlock(route._id, route.isBlocked)}
                        className={`p-2 rounded-lg transition-colors ${route.isBlocked ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}
                        title={route.isBlocked ? 'Unblock Route' : 'Block Route'}
                      >
                        <ShieldAlert className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDelete(route._id)}
                        className="p-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                        title="Delete Route"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-xl glass-panel p-8"
          >
            <h3 className="text-2xl font-bold mb-6">Define New Route</h3>
            <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4">
              <div className="col-span-1">
                <label className="block text-sm text-slate-400 mb-2">Source Hub</label>
                <select 
                  required
                  value={newRoute.source}
                  onChange={(e) => setNewRoute({...newRoute, source: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 focus:border-cyan-500 outline-none"
                >
                  <option value="">Select Hub</option>
                  {hubs.map(h => <option key={h._id} value={h._id}>{h.name}</option>)}
                </select>
              </div>
              <div className="col-span-1">
                <label className="block text-sm text-slate-400 mb-2">Destination Hub</label>
                <select 
                  required
                  value={newRoute.destination}
                  onChange={(e) => setNewRoute({...newRoute, destination: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 focus:border-cyan-500 outline-none"
                >
                  <option value="">Select Hub</option>
                  {hubs.map(h => <option key={h._id} value={h._id}>{h.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-2">Distance (km)</label>
                <input 
                  type="number"
                  required
                  value={newRoute.distance}
                  onChange={(e) => setNewRoute({...newRoute, distance: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 focus:border-cyan-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-2">Travel Time (min)</label>
                <input 
                  type="number"
                  required
                  value={newRoute.travelTime}
                  onChange={(e) => setNewRoute({...newRoute, travelTime: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 focus:border-cyan-500 outline-none"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-sm text-slate-400 mb-2">Fuel Cost Units</label>
                <input 
                  type="number"
                  required
                  value={newRoute.fuelCost}
                  onChange={(e) => setNewRoute({...newRoute, fuelCost: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 focus:border-cyan-500 outline-none"
                />
              </div>
              <div className="col-span-2 flex space-x-4 pt-4">
                <button 
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 border border-slate-700 rounded-lg hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 rounded-lg font-bold"
                >
                  Create Route
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default RouteManager;
