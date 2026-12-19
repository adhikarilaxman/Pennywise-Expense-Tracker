import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingScreen from './LoadingScreen.jsx';

function GuestRoute() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <LoadingScreen label="Checking your session" />;
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Outlet />;
}

export default GuestRoute;
