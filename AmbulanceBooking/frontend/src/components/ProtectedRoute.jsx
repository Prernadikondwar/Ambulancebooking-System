import { Navigate } from 'react-router-dom';

function ProtectedRoute({ children, requiredRole }) {
    const token = sessionStorage.getItem('token');
    const role = sessionStorage.getItem('role');

    if (!token) return <Navigate to="/login" />;
    if (requiredRole && role !== requiredRole) return <Navigate to="/login" />; // Or an unauthorized page

    return children;
}

export default ProtectedRoute;
