import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Route as RouteIcon, AlertTriangle, Activity, Clock } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../../services/api';
import socket, { connectSocket } from '../../socket';

const StatCard = ({ icon: Icon, label, value, color }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="glass-panel p-6 flex items-center space-x-4 border-l-4 border-cyan-500"
  >
    <div className={`p-4 rounded-xl ${color} bg-opacity-10`}>
      <Icon className={`w-6 h-6 ${color.replace('bg-', 'text-')}`} />
    </div>
    <div>
      <p className="text-slate-400 text-sm font-medium">{label}</p>
      <p className="text-3xl font-bold tracking-tight">{value}</p>
    </div>
  </motion.div>
);

const AdminDashboard = () => {
  const [stats, setStats] = useState({ hubs: 0, routes: 0, blocked: 0, traffic: 'Normal' });
  const [alerts, setAlerts] = useState([]);
  const [chartData, setChartData] = useState([]);

  const fetchData = async () => {
    try {
      const [hubsRes, routesRes, alertsRes] = await Promise.all([
        api.get('/hubs'),
        api.get('/routes'),
        api.get('/routes/alerts')
      ]);
      
      const routes = routesRes.data.data;
      setStats({
        hubs: hubsRes.data.data.length,
        routes: routes.length,
        blocked: routes.filter(r => r.isBlocked).length,
        traffic: routes.some(r => r.trafficPenalty > 50) ? 'Heavy' : 'Normal'
      });
      setAlerts(alertsRes.data.data);

      const times = ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '23:59'];
      setChartData(times.map(t => ({
        time: t,
        load: Math.floor(Math.random() * 40) + 20 + (t.startsWith('08') || t.startsWith('16') ? 30 : 0)
      })));

    } catch (err) {
      console.error('Error fetching dashboard stats', err);
    }
  };

  useEffect(() => {
    fetchData();
    connectSocket();

    socket.on('trafficUpdate', (data) => {
      if (data.alert) {
        setAlerts(prev => [
          {
            _id: Date.now().toString(),
            action: data.isBlocked ? 'ROUTE_BLOCKED' : 'TRAFFIC_UPDATED',
            details: { route: data.alert.message },
            createdAt: new Date().toISOString()
          },
          ...prev.slice(0, 9)
        ]);
        fetchData();
      }
    });

    return () => {
      socket.off('trafficUpdate');
    };
  }, []);

  return (
    <div className="space-y-8 pb-12">
      <header>
        <h2 className="text-4xl font-black neon-text uppercase tracking-tighter">Command Terminal</h2>
        <p className="text-slate-400 font-medium">Real-time logistics neural network status.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={MapPin} label="Total Hubs" value={stats.hubs} color="bg-cyan-500" />
        <StatCard icon={RouteIcon} label="Network Edges" value={stats.routes} color="bg-indigo-500" />
        <StatCard icon={AlertTriangle} label="System Blocks" value={stats.blocked} color="bg-red-500" />
        <StatCard icon={Activity} label="Traffic Index" value={stats.traffic} color="bg-orange-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 glass-panel p-6 flex flex-col">
          <h3 className="text-xl font-bold mb-6 flex items-center space-x-2">
            <Activity className="w-5 h-5 text-cyan-400" />
            <span>Neural Load Activity</span>
          </h3>
          <div className="flex-1 min-h-[300px] w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorLoad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px' }}
                  />
                  <Area type="monotone" dataKey="load" stroke="#06b6d4" fillOpacity={1} fill="url(#colorLoad)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-700 italic text-sm">
                Awaiting telemetry data...
              </div>
            )}
          </div>
        </div>

        <div className="glass-panel p-6 flex flex-col h-[400px]">
          <h3 className="text-xl font-bold mb-6 flex items-center space-x-2">
            <Clock className="w-5 h-5 text-red-400" />
            <span>System Alerts</span>
          </h3>
          <div className="flex-1 overflow-y-auto space-y-4 custom-scrollbar pr-2">
            <AnimatePresence initial={false}>
              {alerts.length > 0 ? alerts.map((alert) => (
                <motion.div 
                  key={alert._id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className={`p-4 rounded-xl border-l-4 transition-all ${
                    alert.action === 'ROUTE_BLOCKED' 
                      ? 'bg-red-500/10 border-red-500' 
                      : 'bg-orange-500/10 border-orange-500'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <p className={`font-bold text-sm ${
                      alert.action === 'ROUTE_BLOCKED' ? 'text-red-400' : 'text-orange-400'
                    }`}>
                      {alert.action.replace('_', ' ')}
                    </p>
                    <span className="text-[10px] text-slate-500">
                      {new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 line-clamp-1">
                    {alert.details?.route || 'System event triggered'}
                  </p>
                </motion.div>
              )) : (
                <div className="flex flex-col items-center justify-center h-full text-slate-600 italic text-sm">
                  <Activity className="w-8 h-8 mb-2 opacity-20" />
                  <span>No recent alerts detected</span>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
