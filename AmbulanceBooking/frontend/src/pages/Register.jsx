import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axiosConfig';
import { useToast } from '../components/Toast';

function Register() {
    const [formData, setFormData] = useState({
        full_name: '', email: '', password: '', contact_no: '', role: 'patient'
    });
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const toast = useToast();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.post('/auth/register', formData);
            toast.success('Registration successful! Please login.');
            navigate('/login');
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const inputClass = "w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all";

    return (
        <div className="flex bg-white rounded-3xl shadow-2xl overflow-hidden max-w-6xl mx-auto my-10 min-h-[600px] border border-gray-100 animate-slide-up bg-gradient-to-br from-white to-slate-50">

            {/* Form Section */}
            <div className="w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center">
                <div className="mb-8">
                    <h2 className="text-4xl font-outfit font-bold text-slate-800 mb-2">Create Account</h2>
                    <p className="text-slate-500">Join AeroCare to quickly book or manage emergency transports.</p>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                        <input name="full_name" placeholder="John Doe" required className={inputClass} onChange={handleChange} />
                    </div>
                    <div className="flex gap-4">
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                            <input name="email" type="email" placeholder="john@example.com" required className={inputClass} onChange={handleChange} />
                        </div>
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-slate-700 mb-1">Contact No</label>
                            <input name="contact_no" placeholder="+1 234 567 890" required className={inputClass} onChange={handleChange} />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                        <input name="password" type="password" placeholder="••••••••" required className={inputClass} onChange={handleChange} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">I am a...</label>
                        <select name="role" className={inputClass} onChange={handleChange}>
                            <option value="patient">Patient (Booking Rides)</option>
                            <option value="driver">Driver</option>

                        </select>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="mt-4 w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-3 rounded-xl shadow-lg shadow-blue-500/30 hover:-translate-y-0.5 transition-all duration-300 focus:ring-4 focus:ring-blue-200">
                        {loading ? 'Creating Account...' : 'Create Account'}
                    </button>
                </form>

                <p className="mt-8 text-center text-slate-600">
                    Already have an account? <Link to="/login" className="font-semibold text-blue-600 hover:text-indigo-600 transition-colors">Sign in here</Link>
                </p>
            </div>

            {/* Graphic Section */}
            <div className="hidden md:flex w-1/2 bg-blue-600 items-center justify-center p-12 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-b from-blue-500 to-indigo-700 opacity-90"></div>

                {/* Abstract decorative circles */}
                <div className="absolute top-10 right-10 w-32 h-32 rounded-full bg-white/10 backdrop-blur-3xl"></div>
                <div className="absolute bottom-20 -left-10 w-48 h-48 rounded-full bg-white/10 backdrop-blur-3xl"></div>

                <div className="relative z-10 text-white text-center max-w-sm">
                    <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl border border-white/30">
                        <span className="text-4xl">🚑</span>
                    </div>
                    <h3 className="text-3xl font-outfit font-bold mb-4">Fast. Reliable. <br />Life-saving.</h3>
                    <p className="text-blue-100/80 leading-relaxed font-light">
                        Our platform connects patients directly with the nearest available ambulances to ensure minimal wait times during critical emergencies.
                    </p>
                </div>
            </div>

        </div>
    );
}

export default Register;
