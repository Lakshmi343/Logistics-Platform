import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, UserPlus, Shield, Mail, Trash2, Loader2, X, 
  Phone, Briefcase, MapPin, CheckCircle, AlertCircle,
  Truck, ShieldAlert, Clock, Globe
} from 'lucide-react';
import api from '../services/api';

const Admin = () => {
  const [users, setUsers] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [creationRole, setCreationRole] = useState('Dispatcher'); // 'Dispatcher' or 'Driver'

  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'Dispatcher',
    phone: '', employeeId: '', assignedHub: '', status: 'Active',
    // Dispatcher specific
    department: '', shiftTiming: '', operationalZone: '',
    // Driver specific
    licenseNumber: '', vehicleNumber: '', vehicleType: 'Truck', deliveryCapacity: '',
    emergencyContact: { name: '', phone: '' }
  });

  const fetchData = async () => {
    try {
      const [uRes, hRes] = await Promise.all([
        api.get('/auth/users'),
        api.get('/hubs')
      ]);
      setUsers(uRes.data.data);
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

  const handleInvite = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/register', { ...form, role: creationRole });
      setShowModal(false);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to provision account');
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <header className="flex justify-between items-center">
        <div>
          <h2 className="text-4xl font-black neon-text tracking-tighter uppercase">Personnel HQ</h2>
          <p className="text-slate-400 font-medium tracking-wide">Manage Enterprise Logistics Staff & Roles</p>
        </div>
        <div className="flex space-x-4">
          <button 
            onClick={() => { setCreationRole('Dispatcher'); setShowModal(true); }}
            className="flex items-center space-x-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold transition-all shadow-lg shadow-indigo-500/20"
          >
            <Shield className="w-5 h-5" />
            <span>Provision Dispatcher</span>
          </button>
          <button 
            onClick={() => { setCreationRole('Driver'); setShowModal(true); }}
            className="flex items-center space-x-2 px-6 py-3 bg-cyan-600 hover:bg-cyan-500 rounded-xl font-bold transition-all shadow-lg shadow-cyan-500/20"
          >
            <Truck className="w-5 h-5" />
            <span>Provision Driver</span>
          </button>
        </div>
      </header>

      {/* User List with Detailed Roles */}
      <div className="grid grid-cols-1 gap-6">
        {users.map((user) => (
          <div key={user._id} className="glass-panel p-6 flex flex-col md:flex-row md:items-center justify-between border-l-4 border-slate-700 hover:border-cyan-500 transition-all">
            <div className="flex items-center space-x-6">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border shadow-inner ${user.role === 'Driver' ? 'bg-cyan-500/10 border-cyan-500/20' : 'bg-indigo-500/10 border-indigo-500/20'}`}>
                {user.role === 'Driver' ? <Truck className="w-7 h-7 text-cyan-400" /> : <Shield className="w-7 h-7 text-indigo-400" />}
              </div>
              <div>
                <p className="font-black text-xl">{user.name}</p>
                <div className="flex items-center space-x-4 mt-1">
                   <span className="text-xs font-black uppercase text-slate-500">{user.role} • {user.employeeId}</span>
                   <span className="w-1 h-1 bg-slate-700 rounded-full"></span>
                   <span className="text-xs text-cyan-500 font-bold">{user.assignedHub?.name || 'Unassigned Hub'}</span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-6 mt-4 md:mt-0">
               <div className="text-right">
                 <p className="text-[10px] text-slate-600 font-black uppercase">Account Status</p>
                 <p className={`text-xs font-black uppercase ${user.status === 'Active' ? 'text-green-400' : 'text-red-400'}`}>{user.status}</p>
               </div>
               <button onClick={() => api.delete(`/auth/users/${user._id}`).then(fetchData)} className="p-3 bg-red-500/10 text-red-400 rounded-xl hover:bg-red-500/20 transition-all">
                 <Trash2 className="w-5 h-5" />
               </button>
            </div>
          </div>
        ))}
      </div>

      {/* Role-Specific Provisioning Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
              className={`w-full max-w-4xl glass-panel p-10 relative border-t-8 ${creationRole === 'Driver' ? 'border-cyan-500' : 'border-indigo-500'}`}
            >
              <button onClick={() => setShowModal(false)} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors">
                <X className="w-8 h-8" />
              </button>

              <div className="mb-10">
                <h3 className="text-4xl font-black tracking-tighter uppercase">Provision {creationRole}</h3>
                <p className="text-slate-400 font-medium">Enter technical credentials and operational assignment.</p>
              </div>

              <form onSubmit={handleInvite} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {/* Section 1: Identity */}
                <div className="space-y-4">
                  <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest border-b border-slate-800 pb-2">Core Identity</h4>
                  <input type="text" placeholder="Full Name" required className="admin-input w-full" onChange={e => setForm({...form, name: e.target.value})} />
                  <input type="email" placeholder="Corporate Email" required className="admin-input w-full" onChange={e => setForm({...form, email: e.target.value})} />
                  <input type="password" placeholder="Initial Password" required className="admin-input w-full" onChange={e => setForm({...form, password: e.target.value})} />
                  <input type="text" placeholder="Employee ID" required className="admin-input w-full" onChange={e => setForm({...form, employeeId: e.target.value})} />
                </div>

                {/* Section 2: Contact & Hub */}
                <div className="space-y-4">
                  <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest border-b border-slate-800 pb-2">Operational Links</h4>
                  <input type="tel" placeholder="Phone Number" className="admin-input w-full" onChange={e => setForm({...form, phone: e.target.value})} />
                  <select required className="admin-input w-full" onChange={e => setForm({...form, assignedHub: e.target.value})}>
                    <option value="">Select Assigned Hub</option>
                    {hubs.map(h => <option key={h._id} value={h._id}>{h.name}</option>)}
                  </select>
                  
                  {creationRole === 'Dispatcher' ? (
                    <>
                      <input type="text" placeholder="Department" className="admin-input w-full" onChange={e => setForm({...form, department: e.target.value})} />
                      <select className="admin-input w-full" onChange={e => setForm({...form, shiftTiming: e.target.value})}>
                        <option value="">Shift Timing</option>
                        <option value="Morning">Morning (06:00 - 14:00)</option>
                        <option value="Evening">Evening (14:00 - 22:00)</option>
                        <option value="Night">Night (22:00 - 06:00)</option>
                      </select>
                    </>
                  ) : (
                    <>
                      <input type="text" placeholder="License Number" className="admin-input w-full" onChange={e => setForm({...form, licenseNumber: e.target.value})} />
                      <input type="text" placeholder="Vehicle Number" className="admin-input w-full" onChange={e => setForm({...form, vehicleNumber: e.target.value})} />
                    </>
                  )}
                </div>

                {/* Section 3: Specialized Specs */}
                <div className="space-y-4">
                  <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest border-b border-slate-800 pb-2">Technical Specs</h4>
                  {creationRole === 'Dispatcher' ? (
                    <>
                      <input type="text" placeholder="Operational Zone" className="admin-input w-full" onChange={e => setForm({...form, operationalZone: e.target.value})} />
                      <div className="p-4 bg-slate-900 rounded-xl text-[10px] text-slate-500 uppercase font-black space-y-2">
                        <div className="flex items-center space-x-2"><CheckCircle className="w-3 h-3 text-indigo-400" /><span>Can Assign Drivers</span></div>
                        <div className="flex items-center space-x-2"><CheckCircle className="w-3 h-3 text-indigo-400" /><span>Can Optimize Routes</span></div>
                        <div className="flex items-center space-x-2"><CheckCircle className="w-3 h-3 text-indigo-400" /><span>Can Monitor Live Traffic</span></div>
                      </div>
                    </>
                  ) : (
                    <>
                      <select className="admin-input w-full" onChange={e => setForm({...form, vehicleType: e.target.value})}>
                        <option value="Truck">Heavy Truck</option>
                        <option value="Van">Delivery Van</option>
                        <option value="Bike">Motorbike</option>
                      </select>
                      <input type="number" placeholder="Delivery Capacity (KG)" className="admin-input w-full" onChange={e => setForm({...form, deliveryCapacity: e.target.value})} />
                      <div className="space-y-2">
                         <input type="text" placeholder="Emergency Contact Name" className="admin-input w-full text-xs" onChange={e => setForm({...form, emergencyContact: {...form.emergencyContact, name: e.target.value}})} />
                         <input type="tel" placeholder="Emergency Contact Phone" className="admin-input w-full text-xs" onChange={e => setForm({...form, emergencyContact: {...form.emergencyContact, phone: e.target.value}})} />
                      </div>
                    </>
                  )}
                </div>

                <div className="md:col-span-2 lg:col-span-3 pt-6">
                  <button type="submit" className={`w-full py-4 rounded-2xl font-black text-xl tracking-[0.2em] uppercase shadow-2xl transition-all active:scale-95 ${creationRole === 'Driver' ? 'bg-cyan-600 shadow-cyan-500/30' : 'bg-indigo-600 shadow-indigo-500/30'}`}>
                    Deploy {creationRole} Credentials
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        .admin-input {
          background: rgba(15, 23, 42, 0.5);
          border: 1px solid #1e293b;
          border-radius: 0.75rem;
          padding: 1rem;
          color: white;
          font-size: 0.875rem;
          font-weight: 600;
          outline: none;
          transition: all 0.2s;
        }
        .admin-input:focus {
          border-color: #22d3ee;
          box-shadow: 0 0 15px rgba(34, 211, 238, 0.1);
        }
      `}</style>
    </div>
  );
};

export default Admin;
