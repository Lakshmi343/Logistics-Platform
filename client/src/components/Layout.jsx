import React from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../redux/slices/authSlice';
import { LayoutDashboard, Route, Map, BarChart3, Users, LogOut, Truck } from 'lucide-react';

const SidebarItem = ({ to, icon: Icon, label }) => (
  <Link to={to} className="flex items-center space-x-3 p-3 rounded-lg hover:bg-cyan-500/20 transition-colors group">
    <Icon className="w-5 h-5 text-slate-400 group-hover:text-cyan-400" />
    <span className="text-slate-300 group-hover:text-white font-medium">{label}</span>
  </Link>
);

const Layout = () => {
  const { user } = useSelector(state => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 glass-panel m-4 flex flex-col">
        <div className="p-6 flex items-center space-x-3">
          <Truck className="w-8 h-8 text-cyan-400" />
          <h1 className="text-xl font-bold neon-text">LogiSmart</h1>
        </div>

        <nav className="flex-1 px-4 space-y-2 py-4 custom-scrollbar overflow-y-auto">
          <SidebarItem to="/" icon={LayoutDashboard} label="Dashboard" />
          <SidebarItem to="/hubs" icon={Map} label="Hub Management" />
          <SidebarItem to="/routes" icon={Route} label="Route Network" />
          <SidebarItem to="/optimize" icon={Truck} label="Optimizer" />
          <SidebarItem to="/analytics" icon={BarChart3} label="Analytics" />
          {user?.role === 'Admin' && (
            <SidebarItem to="/admin" icon={Users} label="User Control" />
          )}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center space-x-3 mb-4 p-2">
            <div className="w-10 h-10 rounded-full bg-cyan-500/10 flex items-center justify-center border border-cyan-500/30">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-bold truncate w-32">{user?.name}</p>
              <p className="text-xs text-slate-500">{user?.role}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-2 p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8 custom-scrollbar">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
