import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Package, MapPin, Truck, AlertTriangle, Send, 
  Activity, Navigation, Users, CheckCircle, Plus,
  Map as MapIcon, Database, X, BarChart3, Clock,
  ArrowRight
} from 'lucide-react';
import api from '../../services/api';
import socket from '../../socket';
import LogisticsMap from '../LogisticsMap';

const DispatcherDashboard = ({ user }) => {
  const [viewMode, setViewMode] = useState('Map'); 
  const [deliveries, setDeliveries] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const [newDelivery, setNewDelivery] = useState({
    sourceHub: user.assignedHub?._id || '',
    destinationHub: '',
    driverId: '',
    receiver: { name: '', phone: '', address: '' },
    package: { type: 'Standard', weight: '', priority: 'Normal' }
  });

  const fetchData = async () => {
    try {
      const [delRes, hubRes, staffRes] = await Promise.all([
        api.get('/deliveries'),
        api.get('/hubs'),
        api.get('/auth/users')
      ]);
      setDeliveries(delRes.data.data);
      setHubs(hubRes.data.data);
      setDrivers(staffRes.data.data.filter(u => u.role === 'Driver'));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    socket.on('deliveryUpdate', fetchData);
    socket.on('trafficUpdate', fetchData);
    return () => {
      socket.off('deliveryUpdate');
      socket.off('trafficUpdate');
    };
  }, []);

  const handleDispatch = async (e) => {
    e.preventDefault();
    try {
      await api.post('/deliveries', newDelivery);
      setShowDispatchModal(false);
      setNewDelivery({ ...newDelivery, destinationHub: '', driverId: '', receiver: { name: '', phone: '', address: '' } });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Dispatch failed');
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Dispatcher Header: Tactical View */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="flex items-center space-x-3 mb-2">
            <div className="px-3 py-1 bg-indigo-500/10 text-indigo-400 rounded-full text-[10px] font-black uppercase tracking-widest border border-indigo-500/20">
              Operations Manager
            </div>
            <span className="text-slate-600 font-bold">/</span>
            <span className="text-slate-400 font-bold tracking-tight">{user.assignedHub?.name || 'Central Terminal'}</span>
          </div>
          <h2 className="text-4xl font-black neon-text tracking-tighter uppercase">Logistics Command</h2>
        </div>

        <div className="flex items-center space-x-4">
          <div className="flex bg-slate-900/80 p-1 rounded-xl border border-slate-800 shadow-xl">
             <button onClick={() => setViewMode('Map')} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase transition-all ${viewMode === 'Map' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500'}`}>Map View</button>
             <button onClick={() => setViewMode('List')} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase transition-all ${viewMode === 'List' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500'}`}>List View</button>
          </div>
          <button 
            onClick={() => setShowDispatchModal(true)}
            className="flex items-center space-x-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold transition-all shadow-xl shadow-indigo-500/20 active:scale-95"
          >
            <Plus className="w-5 h-5" />
            <span>New Dispatch</span>
          </button>
        </div>
      </header>

      {/* Operations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Fleet & Network Stats */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-panel p-6 border-l-4 border-indigo-500">
             <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Global Active Fleet</p>
             <div className="flex items-end justify-between">
                <p className="text-4xl font-black">{drivers.length}</p>
                <span className="text-xs font-bold text-green-400 flex items-center"><Activity className="w-3 h-3 mr-1" /> All Systems Green</span>
             </div>
          </div>
          
          <div className="glass-panel p-6 border-l-4 border-cyan-500">
             <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Total Network Deliveries</p>
             <p className="text-4xl font-black">{deliveries.length}</p>
          </div>

          <div className="glass-panel p-6 bg-red-500/5 border border-red-500/10">
             <h4 className="text-xs font-black text-red-400 uppercase tracking-widest mb-4 flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4" />
                <span>Critical Notifications</span>
             </h4>
             <div className="space-y-3">
                <div className="p-3 bg-slate-900 rounded-lg border border-red-500/20 text-[10px]">
                   <p className="font-bold text-white mb-1">Route Hub-X Blocked</p>
                   <p className="text-slate-500">AI Rerouting initialized for 4 shipments.</p>
                </div>
             </div>
          </div>
        </div>

        {/* Tactical Map / Manifest */}
        <div className="lg:col-span-3 space-y-8">
           {viewMode === 'Map' ? (
              <div className="h-[600px] relative">
                 <LogisticsMap role="Dispatcher" user={user} hubs={hubs} deliveries={deliveries} drivers={drivers} />
              </div>
           ) : (
              <div className="glass-panel p-8">
                 <h3 className="text-xl font-black mb-8 flex items-center space-x-2">
                    <Database className="w-5 h-5 text-indigo-400" />
                    <span>Active Shipment Manifest</span>
                 </h3>
                 <div className="space-y-4">
                    {deliveries.map(del => (
                       <div key={del._id} className="p-5 bg-slate-900/50 rounded-2xl border border-slate-800 flex items-center justify-between group hover:border-indigo-500/30 transition-all">
                          <div className="flex items-center space-x-6">
                             <div className="w-12 h-12 bg-slate-800 rounded-xl flex items-center justify-center border border-slate-700 shadow-inner">
                                <Package className="w-6 h-6 text-slate-400" />
                             </div>
                             <div>
                                <p className="font-black text-lg tracking-tight">{del.trackingId}</p>
                                <p className="text-[10px] text-slate-500 font-black uppercase">{del.sourceHub?.name} <ArrowRight className="inline w-2 h-2 mx-1" /> {del.destinationHub?.name}</p>
                             </div>
                          </div>
                          <div className="flex items-center space-x-12">
                             <div className="text-right">
                                <p className="text-[10px] text-slate-600 font-black uppercase">Fleet Driver</p>
                                <p className="text-xs font-bold text-indigo-400">{del.driver?.name || 'Queue Pending'}</p>
                             </div>
                             <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase border ${del.status === 'In Transit' ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' : 'bg-slate-800 text-slate-500 border-slate-700'}`}>
                                {del.status}
                             </div>
                          </div>
                       </div>
                    ))}
                 </div>
              </div>
           )}
        </div>
      </div>

      {/* Dispatch Modal */}
      <AnimatePresence>
        {showDispatchModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-4xl glass-panel p-10 relative border-t-8 border-indigo-600">
               <button onClick={() => setShowDispatchModal(false)} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors"><X className="w-8 h-8" /></button>
               <h3 className="text-3xl font-black uppercase tracking-tighter mb-8">Initiate Hub Dispatch</h3>
               
               <form onSubmit={handleDispatch} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {/* Routing */}
                  <div className="space-y-6">
                    <h4 className="text-xs font-black text-indigo-400 uppercase tracking-widest border-b border-indigo-500/20 pb-2">1. Network Routing</h4>
                    <select required className="dispatch-input w-full" onChange={e => setNewDelivery({...newDelivery, destinationHub: e.target.value})}>
                       <option value="">Target Hub</option>
                       {hubs.map(h => h._id !== user.assignedHub?._id && <option key={h._id} value={h._id}>{h.name}</option>)}
                    </select>
                    <select className="dispatch-input w-full" onChange={e => setNewDelivery({...newDelivery, driverId: e.target.value})}>
                       <option value="">Auto-Assign Best Driver</option>
                       {drivers.map(d => <option key={d._id} value={d._id}>{d.name} ({d.availabilityStatus})</option>)}
                    </select>
                  </div>

                  {/* Receiver */}
                  <div className="space-y-6">
                    <h4 className="text-xs font-black text-cyan-400 uppercase tracking-widest border-b border-cyan-500/20 pb-2">2. Consignee Profile</h4>
                    <input type="text" placeholder="Receiver Name" className="dispatch-input w-full" onChange={e => setNewDelivery({...newDelivery, receiver: {...newDelivery.receiver, name: e.target.value}})} />
                    <input type="tel" placeholder="Contact Phone" className="dispatch-input w-full" onChange={e => setNewDelivery({...newDelivery, receiver: {...newDelivery.receiver, phone: e.target.value}})} />
                    <textarea placeholder="Delivery Address" className="dispatch-input w-full h-20" onChange={e => setNewDelivery({...newDelivery, receiver: {...newDelivery.receiver, address: e.target.value}})} />
                  </div>

                  {/* Package */}
                  <div className="space-y-6">
                    <h4 className="text-xs font-black text-orange-400 uppercase tracking-widest border-b border-orange-500/20 pb-2">3. Shipment Specs</h4>
                    <input type="number" placeholder="Weight (KG)" className="dispatch-input w-full" onChange={e => setNewDelivery({...newDelivery, package: {...newDelivery.package, weight: e.target.value}})} />
                    <select className="dispatch-input w-full" onChange={e => setNewDelivery({...newDelivery, package: {...newDelivery.package, type: e.target.value}})}>
                       <option value="Standard">Standard Cargo</option>
                       <option value="Fragile">Fragile Goods</option>
                       <option value="Hazardous">Hazardous Materials</option>
                    </select>
                  </div>

                  <div className="md:col-span-2 lg:col-span-3 pt-6">
                    <button type="submit" className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-black text-xl tracking-[0.2em] uppercase shadow-2xl active:scale-95 transition-all">Authorize Neural Dispatch</button>
                  </div>
               </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        .dispatch-input {
          background: rgba(15, 23, 42, 0.5);
          border: 1px solid #1e293b;
          border-radius: 0.75rem;
          padding: 1rem;
          color: white;
          font-size: 0.875rem;
          font-weight: 600;
          outline: none;
        }
        .dispatch-input:focus { border-color: #6366f1; }
      `}</style>
    </div>
  );
};

export default DispatcherDashboard;
