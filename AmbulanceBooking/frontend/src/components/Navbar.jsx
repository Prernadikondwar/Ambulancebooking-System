import { Link, useNavigate, useLocation } from 'react-router-dom';

function Navbar() {
    const navigate = useNavigate();
    const location = useLocation();
    const token = sessionStorage.getItem('token');
    const userRole = sessionStorage.getItem('role');

    const handleLogout = () => {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('role');
        navigate('/login');
    };

    const isActive = (path) => location.pathname === path;
    const navLinkClass = (path) => `transition-all duration-300 font-medium px-4 py-2 rounded-full ${isActive(path) ? 'bg-blue-600 outline-none text-white shadow-md' : 'text-slate-600 hover:bg-slate-100 hover:text-blue-600'}`;

    return (
        <nav className="fixed w-full z-50 top-0 transition-all duration-300 glass border-b border-gray-200">
            <div className="max-w-7xl mx-auto px-6 lg:px-8">
                <div className="flex justify-between h-20 items-center">
                    <div className="flex-shrink-0 flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
                            <span className="text-white font-bold text-xl" style={{ fontFamily: "'Outfit', sans-serif" }}>A</span>
                        </div>
                        <Link to="/" className="font-bold text-2xl bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-indigo-700" style={{ fontFamily: "'Outfit', sans-serif" }}>
                            AeroCare
                        </Link>
                    </div>
                    <div className="flex items-center gap-2">
                        {!token ? (
                            <>
                                <Link to="/login" className={navLinkClass('/login')}>Login</Link>
                                <Link to="/register" className={`ml-2 px-6 py-2.5 rounded-full font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md shadow-blue-500/20 transition-transform transform hover:-translate-y-0.5 duration-300`}>
                                    Get Started
                                </Link>
                            </>
                        ) : (
                            <>
                                {userRole === 'patient' && <Link to="/patient-dashboard" className={navLinkClass('/patient-dashboard')}>Dashboard</Link>}
                                {userRole === 'driver' && <Link to="/driver-dashboard" className={navLinkClass('/driver-dashboard')}>Driver Portal</Link>}
                                {userRole === 'hospital_admin' && <Link to="/hospital-dashboard" className={navLinkClass('/hospital-dashboard')}>Hospital Admin</Link>}
                                <button
                                    onClick={handleLogout}
                                    className="ml-4 px-5 py-2 rounded-full font-medium text-red-600 bg-red-50 hover:bg-red-100 transition-colors border border-red-100">
                                    Logout
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
}

export default Navbar;
