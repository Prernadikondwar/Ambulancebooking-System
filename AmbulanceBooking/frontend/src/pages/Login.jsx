import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axiosConfig';
import { useToast } from '../components/Toast';

function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const toast = useToast();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { data } = await api.post('/auth/login', { email, password });
            sessionStorage.setItem('token', data.access_token);
            sessionStorage.setItem('role', data.user.role);

            if (data.user.role === 'patient') navigate('/patient-dashboard');
            else if (data.user.role === 'driver') navigate('/driver-dashboard');
            else if (data.user.role === 'hospital_admin') navigate('/hospital-dashboard');
            else navigate('/');
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex bg-white rounded-3xl shadow-2xl overflow-hidden max-w-6xl mx-auto my-10 min-h-[600px] border border-gray-100 animate-slide-up">
            {/* Form Section */}
            <div className="w-full lg:w-1/2 p-8 md:p-16 flex flex-col justify-center">
                <div className="mb-8">
                    <h2 className="text-4xl font-outfit font-bold text-slate-800 mb-2">Welcome Back</h2>
                    <p className="text-slate-500">Please enter your details to access your dashboard.</p>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                        <input
                            type="email" placeholder="john@example.com" required
                            className="w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                            value={email} onChange={e => setEmail(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                        <input
                            type="password" placeholder="••••••••" required
                            className="w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                            value={password} onChange={e => setPassword(e.target.value)}
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="mt-4 w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-3 rounded-xl shadow-lg shadow-blue-500/30 hover:shadow-indigo-500/30 hover:-translate-y-0.5 transition-all duration-300 focus:ring-4 focus:ring-blue-200">
                        {loading ? 'Signing In...' : 'Sign In'}
                    </button>
                </form>

                <p className="mt-8 text-center text-slate-600">
                    Don't have an account? <Link to="/register" className="font-semibold text-blue-600 hover:text-indigo-600 transition-colors">Sign up</Link>
                </p>
            </div>

            {/* Image Section */}
            <div className="hidden lg:flex w-1/2 bg-blue-50 items-center justify-center p-12 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-600/10 to-indigo-600/10 z-0"></div>
                <img
                    src="/ambulance_hero.png"
                    alt="Advanced Life Support"
                    className="relative z-10 w-full object-contain animate-fade-in drop-shadow-2xl mix-blend-multiply"
                />
            </div>
        </div>
    );
}

export default Login;
