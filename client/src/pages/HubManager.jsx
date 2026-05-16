import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, MapPin, Trash2, Edit2, Loader2 } from 'lucide-react';
import api from '../services/api';

const HubManager = () => {
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newHub, setNewHub] = useState({ name: '', location: '', status: 'Active' });

  const fetchHubs = async () => {
    try {
      const res = await api.get('/hubs');
      setHubs(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHubs();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/hubs', newHub);
      setNewHub({ name: '', location: '', status: 'Active' });
      setShowModal(false);
      fetchHubs();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create hub');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure?')) return;
    try {
      await api.delete(`/hubs/${id}`);
      fetchHubs();
    } catch (err) {
      alert('Failed to delete hub');
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold neon-text">Hub Management</h2>
          <p className="text-slate-400">Configure your delivery network hubs.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 rounded-lg font-bold transition-all shadow-lg shadow-cyan-500/20"
        >
          <Plus className="w-5 h-5" />
          <span>New Hub</span>
        </button>
      </header>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-cyan-400" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {hubs.map((hub) => (
            <motion.div 
              key={hub._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel p-6 relative group"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-cyan-500/10 rounded-xl">
                  <MapPin className="w-6 h-6 text-cyan-400" />
                </div>
                <div className="flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleDelete(hub._id)} className="p-2 hover:bg-red-500/20 rounded-lg text-red-400 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <h3 className="text-xl font-bold mb-1">{hub.name}</h3>
              <p className="text-sm text-slate-500 mb-4">{hub.location}</p>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${hub.status === 'Active' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">{hub.status}</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md glass-panel p-8"
          >
            <h3 className="text-2xl font-bold mb-6">Create New Hub</h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-2">Hub Name</label>
                <input 
                  type="text"
                  required
                  value={newHub.name}
                  onChange={(e) => setNewHub({...newHub, name: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 focus:border-cyan-500 outline-none"
                  placeholder="e.g. London Logistics Center"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-2">Location</label>
                <input 
                  type="text"
                  required
                  value={newHub.location}
                  onChange={(e) => setNewHub({...newHub, location: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 focus:border-cyan-500 outline-none"
                  placeholder="City or Coordinates"
                />
              </div>
              <div className="flex space-x-4 pt-4">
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
                  Create Hub
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default HubManager;
