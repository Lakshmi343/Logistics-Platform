import React from 'react';
import { useSelector } from 'react-redux';
import AdminDashboard from '../components/dashboards/AdminDashboard';
import DispatcherDashboard from '../components/dashboards/DispatcherDashboard';
import DriverDashboard from '../components/dashboards/DriverDashboard';

const Dashboard = () => {
  const { user } = useSelector((state) => state.auth);

  if (!user) return null;

  switch (user.role) {
    case 'Admin':
      return <AdminDashboard />;
    case 'Dispatcher':
      return <DispatcherDashboard user={user} />;
    case 'Driver':
      return <DriverDashboard user={user} />;
    default:
      return <AdminDashboard />;
  }
};

export default Dashboard;
