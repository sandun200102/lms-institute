import { Navigate } from 'react-router-dom';
import { dashboardPathFor, useAuth } from '../context/AuthContext';
import { Spinner } from './Motion';

export default function Protected({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner full />;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to={dashboardPathFor(user.role)} replace />;
  return children;
}
