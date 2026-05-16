import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Navigation, MapPin, Package, Clock, 
  CheckCircle, AlertTriangle, Phone, 
  Zap, ChevronRight, Truck, Info,
  Map as MapIcon, RotateCcw, XCircle,
  Bell, Navigation2, Activity, Fuel,
  User, Shield, ArrowRight, BarChart3,
  TrendingUp, History, DollarSign, Waypoints
} from 'lucide-react';
import api from '../../services/api';
import socket from '../../socket';
import LogisticsMap from '../LogisticsMap';

const DriverDashboard = ({ user }) => {
  const [deliveries, setDeliveries] = useState([]);
  const [activeDelivery, setActiveDelivery] = useState(null);
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState({ lat: 10.8505, lng: 76.2711 });
  
  const watchId = useRef(null);

  const fetchData = async () => {
    try {
      const [delRes, statsRes] = await Promise.all([
        api.get('/deliveries'),
        api.get('/deliveries/stats')
      ]);
      const data = delRes.data.data;
      setDeliveries(data);
      const active = data.find(d => !['Delivered', 'Cancelled', 'Failed'].includes(d.status));
      setActiveDelivery(active);
      setStats(statsRes.data.data.summary);
      setHistory(statsRes.data.data.history);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if ("geolocation" in navigator) {
      watchId.current = navigator.geolocation.watchPosition(
        (pos) => {
          const newCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setLocation(newCoords);
          api.patch('/deliveries/location', newCoords);
          socket.emit('driverLocationUpdate', { driverId: user._id, ...newCoords });
        },
        (err) => console.error(err),
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
    return () => watchId.current && navigator.geolocation.clearWatch(watchId.current);
  }, [user._id]);

  useEffect(() => {
    fetchData();
    socket.on('deliveryUpdate', fetchData);
    socket.on('rerouteNotification', fetchData);
    return () => {
       socket.off('deliveryUpdate');
       socket.off('rerouteNotification');
    };
  }, []);

  const updateStatus = async (status, note = '') => {
    if (!activeDelivery) return;
    try {
      await api.patch(`/deliveries/${activeDelivery._id}/status`, { status, note });
      fetchData();
    } catch (err) {
      alert('Status update failed');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-screen bg-[#0b1120]"><RotateCcw className="animate-spin text-cyan-500" /></div>;

  return (
    <div className="min-h-screen pb-20 max-w-lg mx-auto px-4">
      {/* Driver Header */}
      <header className="pt-8 pb-6">
        <div className="glass-panel p-6 flex items-center justify-between border-t-2 border-indigo-500 shadow-2xl">
           <div className="flex items-center space-x-4">
              <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center">
                 <Truck className="w-7 h-7 text-indigo-400" />
              </div>
              <div>
                 <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Fleet Operator</p>
                 <h2 className="text-xl font-black text-white">{user.name}</h2>
                 <p className="text-[10px] text-cyan-400 font-bold uppercase">{user.employeeId} • {user.assignedHub?.name || 'CENTRAL'}</p>
              </div>
           </div>
           <button onClick={() => { localStorage.clear(); window.location.href='/login'; }} className="p-3 bg-red-500/10 text-red-400 rounded-xl hover:bg-red-500/20 border border-red-500/20">
              <XCircle className="w-5 h-5" />
           </button>
        </div>
      </header>

      {/* Persistent Tactical Map HUD */}
      <div className="relative h-[280px] rounded-[2.5rem] overflow-hidden border-4 border-slate-800 shadow-3xl mb-8 group">
         <LogisticsMap 
            role="Driver" 
            user={user} 
            deliveries={activeDelivery ? [activeDelivery] : []} 
            drivers={[{...user, currentLiveLocation: location}]} 
            hubs={user.assignedHub ? [user.assignedHub] : []} 
         />
         
         {!activeDelivery && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#0b1120]/60 backdrop-blur-[4px] pointer-events-none">
               <div className="text-center">
                  <div className="w-12 h-12 bg-slate-900/80 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-slate-700 animate-pulse">
                     <Activity className="w-6 h-6 text-cyan-500/40" />
                  </div>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Neural Standby</p>
               </div>
            </div>
         )}
      </div>

      <AnimatePresence mode="wait">
        {activeDelivery ? (
          <motion.div 
            key="active" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
            className="space-y-6"
          >
             {/* Dispatcher Command Header */}
             <div className="glass-panel p-4 bg-indigo-500/5 border-l-4 border-indigo-500 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                   <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
                      <Shield className="w-5 h-5 text-indigo-400" />
                   </div>
                   <div>
                      <p className="text-[8px] text-slate-500 font-black uppercase tracking-widest leading-none mb-1">Command</p>
                      <p className="text-sm font-black text-white">{activeDelivery.dispatcher?.name || 'Logistics HQ'}</p>
                   </div>
                </div>
                <a href={`tel:${activeDelivery.dispatcher?.phone}`} className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg">
                   <Phone className="w-4 h-4" />
                </a>
             </div>

             {/* Active Mission Details */}
             <div className="glass-panel p-8 space-y-6">
                <div className="flex justify-between items-start">
                   <div>
                      <h3 className="text-[10px] font-black text-cyan-400 uppercase tracking-widest mb-1">Mission ID</h3>
                      <p className="text-3xl font-black tracking-tighter">{activeDelivery.trackingId}</p>
                   </div>
                   <span className="px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-indigo-500/20 bg-indigo-500/10 text-indigo-400">
                      {activeDelivery.status}
                   </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800">
                      <p className="text-[9px] text-slate-500 font-black uppercase mb-1">Distance to Target</p>
                      <div className="flex items-center space-x-2">
                         <Waypoints className="w-4 h-4 text-cyan-400" />
                         <p className="text-lg font-black text-white">4.8 KM</p>
                      </div>
                   </div>
                   <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800">
                      <p className="text-[9px] text-slate-500 font-black uppercase mb-1">Estimated ETA</p>
                      <div className="flex items-center space-x-2">
                         <Clock className="w-4 h-4 text-orange-400" />
                         <p className="text-lg font-black text-white">12 MINS</p>
                      </div>
                   </div>
                </div>

                <div className="space-y-4 pt-4">
                   {activeDelivery.status === 'Assigned' && (
                      <button onClick={() => updateStatus('Picked Up')} className="w-full py-5 bg-cyan-600 hover:bg-cyan-500 rounded-2xl font-black text-xl uppercase tracking-[0.2em] shadow-2xl transition-all active:scale-95">Accept & Pickup</button>
                   )}
                   {activeDelivery.status === 'Picked Up' && (
                      <button onClick={() => updateStatus('In Transit')} className="w-full py-5 bg-indigo-600 hover:bg-indigo-500 rounded-2xl font-black text-xl uppercase tracking-[0.2em] shadow-2xl transition-all active:scale-95">Initiate Transit</button>
                   )}
                   {activeDelivery.status === 'In Transit' && (
                      <button onClick={() => updateStatus('Delivered')} className="w-full py-5 bg-green-600 hover:bg-green-500 rounded-2xl font-black text-xl uppercase tracking-[0.2em] shadow-2xl transition-all active:scale-95 flex items-center justify-center space-x-3">
                         <CheckCircle className="w-7 h-7" />
                         <span>Confirm Delivery</span>
                      </button>
                   )}
                </div>
             </div>
          </motion.div>
        ) : (
          <motion.div 
            key="standby" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="space-y-8"
          >
             {/* Performance Analytics Grid */}
             <div className="grid grid-cols-2 gap-4">
                <div className="glass-panel p-6 border-l-4 border-indigo-500">
                   <div className="flex items-center justify-between mb-2">
                      <TrendingUp className="w-4 h-4 text-indigo-400" />
                      <span className="text-[8px] font-black text-slate-500 uppercase">Growth</span>
                   </div>
                   <p className="text-3xl font-black text-white">{stats?.completed || 0}</p>
                   <p className="text-[10px] text-slate-500 font-black uppercase">Delivered</p>
                </div>
                <div className="glass-panel p-6 border-l-4 border-cyan-500">
                   <div className="flex items-center justify-between mb-2">
                      <DollarSign className="w-4 h-4 text-cyan-400" />
                      <span className="text-[8px] font-black text-slate-500 uppercase">Revenue</span>
                   </div>
                   <p className="text-3xl font-black text-white">${stats?.totalEarnings || 0}</p>
                   <p className="text-[10px] text-slate-500 font-black uppercase">Earned Today</p>
                </div>
                <div className="col-span-2 glass-panel p-6 flex items-center justify-between bg-gradient-to-r from-indigo-500/10 to-transparent">
                   <div>
                      <p className="text-[10px] text-slate-500 font-black uppercase mb-1">Lifetime Distance</p>
                      <p className="text-2xl font-black text-white">{stats?.totalDistance || 0} KM</p>
                   </div>
                   <BarChart3 className="w-10 h-10 text-indigo-500/20" />
                </div>
             </div>

             {/* Delivery History Section */}
             <div className="space-y-4">
                <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.3em] flex items-center space-x-3">
                   <History className="w-4 h-4" />
                   <span>Recent History</span>
                </h3>
                <div className="space-y-3">
                   {history.map(item => (
                      <div key={item._id} className="glass-panel p-4 flex items-center justify-between border-slate-800/50 hover:border-indigo-500/30 transition-all">
                         <div className="flex items-center space-x-4">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${item.status === 'Delivered' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                               <Package className="w-4 h-4" />
                            </div>
                            <div>
                               <p className="text-xs font-bold text-white">{item.trackingId}</p>
                               <p className="text-[9px] text-slate-500 font-black uppercase">{item.destinationHub?.name || 'External Point'}</p>
                            </div>
                         </div>
                         <div className="text-right">
                            <p className="text-[10px] font-black text-green-400">+${item.deliveryFee || 15}</p>
                            <p className="text-[8px] text-slate-600 font-bold uppercase">{new Date(item.updatedAt).toLocaleDateString()}</p>
                         </div>
                      </div>
                   ))}
                </div>
             </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Persistent Refresh/Logout */}
      <div className="mt-12 flex flex-col items-center space-y-4">
         <button onClick={fetchData} className="px-8 py-3 bg-slate-800 text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-700 transition-all">Refresh Fleet Intelligence</button>
         <button onClick={() => { localStorage.clear(); window.location.href='/login'; }} className="text-slate-600 hover:text-red-400 text-[10px] font-black uppercase tracking-[0.3em] transition-colors">Terminate Session</button>
      </div>
    </div>
  );
};

export default DriverDashboard;
