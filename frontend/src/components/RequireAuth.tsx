import { Navigate, useLocation } from 'react-router-dom';
import { getToken } from '../lib/auth';

export default function RequireAuth({ children }: { children: JSX.Element }) {
  const token = getToken();
  const location = useLocation();

  if (!token) {
    // Redirect to login page, but save the current location they were trying to go to
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
