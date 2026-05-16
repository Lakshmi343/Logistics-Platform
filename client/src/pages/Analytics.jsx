import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area } from 'recharts';
import { TrendingUp, Clock, Zap, AlertCircle } from 'lucide-react';
import api from '../services/api';

const Analytics = () => {
  const [data, setData] = useState({
    efficiency: [],
    traffic: [],
    performance: []
  });

  useEffect(() => {
    // Simulated analytics data based on existing routes
    const fetchAnalytics = async () => {
      try {
        const res = await api.get('/routes');
        const routes = res.data.data;
        
        const efficiencyData = routes.map(r => ({
          name: `${r.source.name.split(' ')[0]} → ${r.destination.name.split(' ')[0]}`,
          cost: (r.distance * 0.5) + (r.fuelCost * 1.2)
        })).slice(0, 6);

        const trafficData = [
          { time: '00:00', level: 10 },
          { time: '04:00', level: 5 },
          { time: '08:00', level: 85 },
          { time: '12:00', level: 45 },
          { time: '16:00', level: 90 },
          { time: '20:00', level: 30 },
          { time: '23:59', level: 15 },
        ];

        setData({
          efficiency: efficiencyData,
          traffic: trafficData,
          performance: [
            { day: 'Mon', speed: 65 },
            { day: 'Tue', speed: 58 },
            { day: 'Wed', speed: 72 },
            { day: 'Thu', speed: 45 },
            { day: 'Fri', speed: 80 },
          ]
        });
      } catch (err) {
        console.error(err);
      }
    };
    fetchAnalytics();
  }, []);

  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-3xl font-bold neon-text">Network Analytics</h2>
        <p className="text-slate-400">Deep insights into delivery performance and route efficiency.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-panel p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-cyan-400" />
              <span>Route Efficiency Score</span>
            </h3>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.efficiency}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }}
                  itemStyle={{ color: '#22d3ee' }}
                />
                <Bar dataKey="cost" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="glass-panel p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold flex items-center space-x-2">
              <Clock className="w-5 h-5 text-orange-400" />
              <span>Global Traffic Patterns</span>
            </h3>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.traffic}>
                <defs>
                  <linearGradient id="colorTraffic" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }}
                />
                <Area type="monotone" dataKey="level" stroke="#f97316" fillOpacity={1} fill="url(#colorTraffic)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Analytics;
