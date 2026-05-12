import { Link } from 'react-router-dom';

function Home() {
    const token = sessionStorage.getItem('token');
    const role = sessionStorage.getItem('role');

    // Dynamic CTA based on user session
    let ctaLink = "/login";
    let ctaText = "Book an Ambulance Now";
    if (token) {
        if (role === 'patient') {
            ctaLink = "/patient-dashboard";
        } else if (role === 'driver') {
            ctaLink = "/driver-dashboard";
            ctaText = "Go to Driver Portal";
        } else if (role === 'hospital_admin') {
            ctaLink = "/hospital-dashboard";
            ctaText = "Go to Admin Dashboard";
        }
    }

    return (
        <div className="bg-slate-50 min-h-screen font-sans">
            {/* Hero Section */}
            <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 text-white pb-20 pt-16 lg:pt-24 min-h-[85vh] flex items-center">
                <div className="absolute inset-0 overflow-hidden">
                    <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
                    <div className="absolute top-40 -left-40 w-96 h-96 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
                </div>

                <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10 flex flex-col lg:flex-row items-center gap-12 lg:gap-20 w-full">
                    <div className="w-full lg:w-1/2 flex flex-col items-center lg:items-start text-center lg:text-left animate-slide-up">
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-blue-200 text-sm font-semibold mb-6">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                            Live GPS Tracking Available
                        </div>
                        <h1 className="text-5xl lg:text-7xl font-bold mb-6 leading-tight tracking-tight" style={{ fontFamily: "'Outfit', sans-serif" }}>
                            Emergency Response <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">At Your Fingertips</span>
                        </h1>
                        <p className="text-lg lg:text-xl text-slate-300 mb-10 max-w-xl leading-relaxed">
                            AeroCare connects you with the nearest available ambulance in seconds. Real-time GPS tracking, OTP verification, and transparent routing for absolute peace of mind.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                            <Link to={ctaLink} className="px-8 py-4 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 text-white rounded-2xl font-bold text-lg shadow-xl shadow-blue-500/30 transition-all hover:-translate-y-1 text-center w-full sm:w-auto">
                                {ctaText}
                            </Link>
                            {!token && (
                                <Link to="/register" className="px-8 py-4 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-2xl font-bold text-lg backdrop-blur-md transition-all text-center w-full sm:w-auto">
                                    Register as Driver
                                </Link>
                            )}
                        </div>
                    </div>

                    <div className="w-full lg:w-1/2 relative flex justify-center lg:justify-end animate-fade-in mt-12 lg:mt-0">
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 to-transparent z-10 lg:hidden"></div>
                        <img
                            src="/ambulance_hero.png"
                            alt="AeroCare Ambulance App"
                            className="w-full max-w-2xl object-contain drop-shadow-2xl relative z-20 hover:scale-105 transition-transform duration-700"
                        />
                    </div>
                </div>

                {/* Wave divider at bottom */}
                <div className="absolute bottom-0 left-0 w-full overflow-hidden leading-none">
                    <svg className="relative block w-[calc(110%+1.3px)] h-[80px]" data-name="Layer 1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 120" preserveAspectRatio="none">
                        <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V120H0V95.8C59.71,118.08,130.83,120.3,191.53,109.92Z" className="fill-slate-50"></path>
                    </svg>
                </div>
            </section>

            {/* How It Works */}
            <section className="py-20 lg:py-32 relative bg-slate-50">
                <div className="max-w-7xl mx-auto px-6 lg:px-8">
                    <div className="text-center max-w-3xl mx-auto mb-20 animate-slide-up">
                        <h2 className="text-4xl lg:text-5xl font-bold text-slate-900 mb-6" style={{ fontFamily: "'Outfit', sans-serif" }}>How AeroCare Works</h2>
                        <p className="text-slate-600 text-lg">We've streamlined the entire process from dispatch to dropoff to ensure the fastest response times possible.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-12 lg:gap-8 relative z-10">
                        {[
                            { step: '1', title: 'Smart Dispatch', icon: '📍', desc: 'Our algorithm instantly locates the nearest available ambulance within a 50km radius and dispatches it.' },
                            { step: '2', title: 'Live Tracking', icon: '📱', desc: 'Securely track the ambulance in real-time. Share your secure 4-digit pickup OTP when the driver arrives.' },
                            { step: '3', title: 'Safe Transit', icon: '🏥', desc: 'The driver is navigated to your selected hospital, and a full fare & distance summary is generated upon arrival.' },
                        ].map((item, i) => (
                            <div key={i} className="bg-white rounded-3xl p-8 lg:p-10 shadow-xl shadow-slate-200/50 border border-slate-100 relative group hover:-translate-y-2 transition-transform duration-300">
                                <div className="w-16 h-16 bg-gradient-to-br from-indigo-50 to-blue-50 rounded-2xl flex items-center justify-center text-3xl mb-8 group-hover:scale-110 transition-transform">
                                    {item.icon}
                                </div>
                                <div className="absolute top-8 right-8 text-8xl font-black text-slate-50 opacity-50 group-hover:opacity-100 transition-opacity" style={{ fontFamily: "'Outfit', sans-serif" }}>{item.step}</div>
                                <h3 className="text-2xl font-bold text-slate-800 mb-4 relative z-10">{item.title}</h3>
                                <p className="text-slate-600 leading-relaxed relative z-10">{item.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Stats / Proof Section */}
            <section className="py-20 bg-white border-y border-slate-100">
                <div className="max-w-7xl mx-auto px-6 lg:px-8">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-12">
                        {[
                            { value: '47+', label: 'Partner Hospitals' },
                            { value: '23+', label: 'Active Ambulances' },
                            { value: '< 15m', label: 'Average ETA' },
                            { value: '100%', label: 'GPS Tracked' },
                        ].map((stat, i) => (
                            <div key={i} className="text-center">
                                <p className="text-4xl lg:text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 mb-2" style={{ fontFamily: "'Outfit', sans-serif" }}>{stat.value}</p>
                                <p className="text-slate-500 font-medium uppercase tracking-wider text-sm">{stat.label}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Final CTA */}
            <section className="py-24 bg-gradient-to-br from-slate-900 to-indigo-950 text-center px-6">
                <div className="max-w-3xl mx-auto animate-fade-in">
                    <h2 className="text-4xl lg:text-5xl font-bold text-white mb-6" style={{ fontFamily: "'Outfit', sans-serif" }}>Ready for the unexpected?</h2>
                    <p className="text-indigo-200 text-lg mb-10">Register now as a patient to have the fastest dispatch system ready when an emergency strikes.</p>
                    <Link to="/register" className="inline-block px-10 py-5 bg-white text-slate-900 hover:bg-indigo-50 rounded-2xl font-bold text-xl shadow-2xl transition-all hover:scale-105">
                        Create Free Account
                    </Link>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-slate-950 text-slate-400 py-12 px-6 border-t border-slate-800">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center">
                            <span className="text-white font-bold text-sm" style={{ fontFamily: "'Outfit', sans-serif" }}>A</span>
                        </div>
                        <span className="font-bold text-xl text-white" style={{ fontFamily: "'Outfit', sans-serif" }}>AeroCare</span>
                    </div>
                    <p className="text-sm">© 2026 AeroCare Medical Services. Modern Ambulance Booking.</p>
                </div>
            </footer>
        </div>
    );
}

export default Home;
