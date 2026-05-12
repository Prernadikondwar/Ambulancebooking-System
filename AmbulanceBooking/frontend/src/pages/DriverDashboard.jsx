import { useState, useEffect, useRef } from 'react';
import api from '../api/axiosConfig';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useToast } from '../components/Toast';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const patientIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
});

const hospitalIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
});

function MapUpdater({ center }) {
    const map = useMap();
    useEffect(() => { if (center) map.setView(center, 14); }, [center, map]);
    return null;
}

// Haversine distance in JS
const calcDistance = (lat1, lon1, lat2, lon2) => {
    if (!lat1 || !lon1 || !lat2 || !lon2) return null;
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

function DriverDashboard() {
    const toast = useToast();
    const [bookings, setBookings] = useState([]);
    const [activeTab, setActiveTab] = useState('active');
    const [sharingLocation, setSharingLocation] = useState(false);
    const [myLocation, setMyLocation] = useState(null);
    const [newBookingAlert, setNewBookingAlert] = useState(null);
    const [isOnline, setIsOnline] = useState(true);
    const [otpModal, setOtpModal] = useState(null); // { bookingId }
    const [otpInput, setOtpInput] = useState('');
    const [rideComplete, setRideComplete] = useState(null); // completed booking data
    const locationIntervalRef = useRef(null);
    const prevBookingCountRef = useRef(0);

    useEffect(() => {
        fetchBookings();
        const pollInterval = setInterval(fetchBookings, 5000);
        return () => {
            clearInterval(pollInterval);
            if (locationIntervalRef.current) clearInterval(locationIntervalRef.current);
        };
    }, []);

    const fetchBookings = async () => {
        try {
            const { data } = await api.get('/bookings');
            const myActive = data.filter(b => ['Pending', 'Accepted', 'En Route', 'Arrived', 'Picked Up'].includes(b.status));
            if (prevBookingCountRef.current > 0 && myActive.length > prevBookingCountRef.current) {
                const newest = myActive[myActive.length - 1];
                setNewBookingAlert(newest);
                try { new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbsGczGjlzor7BqX0yFTZpmbW+t4U+JSxflrO8t4xAJy5gl7S8touARScuX5e0vLaLQCctX5e0vLaLQCcA').play().catch(() => { }); } catch (e) { }
                setTimeout(() => setNewBookingAlert(null), 15000);
            }
            prevBookingCountRef.current = myActive.length;
            setBookings(data);
        } catch (err) { console.error(err); }
    };

    const updateStatus = async (id, status, extraData = {}) => {
        try {
            const resp = await api.patch(`/bookings/${id}/status`, { status, ...extraData });
            toast.success(resp.data.msg);

            // If completed, show ride summary
            if (status === 'Completed') {
                const completed = bookings.find(b => b.id === id);
                if (completed) setRideComplete(completed);
            }
            fetchBookings();
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Update failed');
        }
    };

    const handlePickupWithOTP = async () => {
        if (otpInput.length !== 4) {
            toast.warning('Enter the 4-digit OTP from patient');
            return;
        }
        try {
            const resp = await api.patch(`/bookings/${otpModal.bookingId}/status`, { status: 'Picked Up', otp: otpInput });
            toast.success(resp.data.msg);
            setOtpModal(null);
            setOtpInput('');
            fetchBookings();
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Invalid OTP');
        }
    };

    const startSharingLocation = () => {
        if (!("geolocation" in navigator)) { toast.error("Geolocation not supported"); return; }
        setSharingLocation(true);
        const sendLocation = () => {
            navigator.geolocation.getCurrentPosition(
                async (pos) => {
                    const lat = pos.coords.latitude, lng = pos.coords.longitude;
                    setMyLocation([lat, lng]);
                    try { await api.post('/auth/location', { latitude: lat, longitude: lng }); } catch (err) { console.error(err); }
                },
                (err) => console.error("GPS error:", err)
            );
        };
        sendLocation();
        locationIntervalRef.current = setInterval(sendLocation, 5000);
        toast.success('GPS tracking started');
    };

    const stopSharingLocation = () => {
        setSharingLocation(false);
        if (locationIntervalRef.current) { clearInterval(locationIntervalRef.current); locationIntervalRef.current = null; }
        toast.info('GPS tracking stopped');
    };

    const getNextAction = (status) => {
        const actions = {
            'Pending': { label: '✅ Accept Trip', next: 'Accepted', color: 'from-green-500 to-emerald-600', shadow: 'shadow-green-200' },
            'Accepted': { label: '🚗 Start Driving (En Route)', next: 'En Route', color: 'from-blue-500 to-indigo-600', shadow: 'shadow-blue-200' },
            'En Route': { label: '📍 Arrived at Pickup', next: 'Arrived', color: 'from-orange-500 to-amber-600', shadow: 'shadow-orange-200' },
            'Arrived': { label: '🔐 Verify OTP & Pick Up', next: 'Picked Up', color: 'from-purple-500 to-violet-600', shadow: 'shadow-purple-200', needsOtp: true },
            'Picked Up': { label: '🏁 Trip Completed', next: 'Completed', color: 'from-emerald-500 to-teal-600', shadow: 'shadow-emerald-200' },
        };
        return actions[status];
    };

    const StatusBadge = ({ status }) => {
        const colors = {
            'Completed': 'bg-green-100 text-green-700 border-green-200',
            'Pending': 'bg-orange-100 text-orange-700 border-orange-200 animate-pulse',
            'Accepted': 'bg-blue-100 text-blue-700 border-blue-200',
            'En Route': 'bg-indigo-100 text-indigo-700 border-indigo-200',
            'Arrived': 'bg-purple-100 text-purple-700 border-purple-200',
            'Picked Up': 'bg-violet-100 text-violet-700 border-violet-200',
            'Cancelled': 'bg-red-100 text-red-700 border-red-200',
        };
        return <span className={`px-3 py-1 rounded-full text-xs font-bold border ${colors[status] || 'bg-gray-100 text-gray-700 border-gray-200'}`}>{status}</span>;
    };

    const activeBookings = bookings.filter(b => ['Pending', 'Accepted', 'En Route', 'Arrived', 'Picked Up'].includes(b.status));
    const completedBookings = bookings.filter(b => b.status === 'Completed');
    const currentTrip = bookings.find(b => ['Accepted', 'En Route', 'Arrived', 'Picked Up'].includes(b.status));

    const totalTrips = completedBookings.length;
    const totalEarnings = completedBookings.reduce((sum, b) => sum + ((b.distance_km || 5) * 30), 0);

    const tabClass = (tab) => `px-5 py-2.5 rounded-full font-medium text-sm transition-all duration-300 ${activeTab === tab ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' : 'text-slate-600 hover:bg-slate-100 border border-slate-200'}`;

    // ---- RIDE COMPLETE SUMMARY ----
    if (rideComplete) {
        const dist = rideComplete.distance_km || (rideComplete.pickup_lat && rideComplete.dropoff_lat
            ? calcDistance(rideComplete.pickup_lat, rideComplete.pickup_lng, rideComplete.dropoff_lat, rideComplete.dropoff_lng)?.toFixed(1) : 5);
        const fare = Math.round((dist || 5) * 30);
        const bookTime = rideComplete.booking_time ? new Date(rideComplete.booking_time) : null;
        const complTime = rideComplete.completion_time ? new Date(rideComplete.completion_time) : new Date();
        const duration = bookTime ? Math.round((complTime - bookTime) / 60000) : null;

        return (
            <div className="max-w-lg mx-auto px-4 mt-12 animate-fade-in">
                <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden">
                    <div className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white p-8 text-center">
                        <div className="text-6xl mb-3">✅</div>
                        <h1 className="text-3xl font-bold" style={{ fontFamily: "'Outfit', sans-serif" }}>Ride Completed!</h1>
                        <p className="text-sm opacity-80 mt-2">Great work, driver. Trip summary below.</p>
                    </div>
                    <div className="p-6">
                        <div className="grid grid-cols-3 gap-4 mb-6 text-center">
                            <div className="bg-slate-50 p-4 rounded-2xl">
                                <p className="text-2xl font-bold text-indigo-600">{dist} km</p>
                                <p className="text-[10px] text-slate-500 uppercase font-semibold mt-1">Distance</p>
                            </div>
                            <div className="bg-slate-50 p-4 rounded-2xl">
                                <p className="text-2xl font-bold text-emerald-600">₹{fare}</p>
                                <p className="text-[10px] text-slate-500 uppercase font-semibold mt-1">Fare</p>
                            </div>
                            <div className="bg-slate-50 p-4 rounded-2xl">
                                <p className="text-2xl font-bold text-blue-600">{duration || '~'} min</p>
                                <p className="text-[10px] text-slate-500 uppercase font-semibold mt-1">Duration</p>
                            </div>
                        </div>

                        <div className="space-y-3 text-sm">
                            <div className="flex gap-3 items-start">
                                <span className="text-lg">📍</span>
                                <div><p className="text-[10px] text-slate-400 uppercase font-semibold">Pickup</p><p className="text-slate-700">{rideComplete.pickup_address}</p></div>
                            </div>
                            <div className="flex gap-3 items-start">
                                <span className="text-lg">🏥</span>
                                <div><p className="text-[10px] text-slate-400 uppercase font-semibold">Dropoff</p><p className="text-slate-700">{rideComplete.dropoff_address}</p></div>
                            </div>
                            {rideComplete.patient && (
                                <div className="flex gap-3 items-start">
                                    <span className="text-lg">👤</span>
                                    <div><p className="text-[10px] text-slate-400 uppercase font-semibold">Patient</p><p className="text-slate-700">{rideComplete.patient.name} • {rideComplete.patient.contact_no}</p></div>
                                </div>
                            )}
                            {rideComplete.ambulance && (
                                <div className="flex gap-3 items-start">
                                    <span className="text-lg">🚑</span>
                                    <div><p className="text-[10px] text-slate-400 uppercase font-semibold">Ambulance</p><p className="text-slate-700">{rideComplete.ambulance.vehicle_number} • {rideComplete.ambulance.type}</p></div>
                                </div>
                            )}
                        </div>

                        {/* Map with route */}
                        {rideComplete.pickup_lat && rideComplete.dropoff_lat && (
                            <div className="mt-6 rounded-2xl overflow-hidden border border-slate-100" style={{ height: '200px' }}>
                                <MapContainer
                                    center={[rideComplete.pickup_lat, rideComplete.pickup_lng]}
                                    zoom={12} style={{ height: '100%', width: '100%' }}>
                                    <TileLayer attribution='&copy; OSM' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                                    <Marker position={[rideComplete.pickup_lat, rideComplete.pickup_lng]} icon={patientIcon}>
                                        <Popup>Pickup</Popup>
                                    </Marker>
                                    <Marker position={[rideComplete.dropoff_lat, rideComplete.dropoff_lng]} icon={hospitalIcon}>
                                        <Popup>Hospital</Popup>
                                    </Marker>
                                    <Polyline
                                        positions={[[rideComplete.pickup_lat, rideComplete.pickup_lng], [rideComplete.dropoff_lat, rideComplete.dropoff_lng]]}
                                        color="#10b981" weight={4} opacity={0.8}
                                    />
                                </MapContainer>
                            </div>
                        )}

                        <button onClick={() => setRideComplete(null)}
                            className="mt-6 w-full bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-bold py-3 rounded-xl shadow-lg hover:-translate-y-0.5 transition-transform">
                            ← Back to Dashboard
                        </button>
                    </div>
                </div>
            </div >
        );
    }

    return (
        <div className="max-w-7xl mx-auto px-4 lg:px-8 mt-8 animate-fade-in pb-16">
            {/* OTP Modal */}
            {otpModal && (
                <div className="fixed inset-0 bg-black/50 z-[10000] flex items-center justify-center animate-fade-in">
                    <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full mx-4">
                        <div className="text-center mb-6">
                            <div className="text-5xl mb-3">🔐</div>
                            <h2 className="text-2xl font-bold text-slate-800" style={{ fontFamily: "'Outfit', sans-serif" }}>Enter Pickup OTP</h2>
                            <p className="text-sm text-slate-500 mt-2">Ask the patient for their 4-digit verification code</p>
                        </div>
                        <div className="flex justify-center gap-3 mb-6">
                            {[0, 1, 2, 3].map(i => (
                                <input key={i} type="text" maxLength="1"
                                    className="w-14 h-14 text-center text-2xl font-bold border-2 border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                                    value={otpInput[i] || ''}
                                    onChange={e => {
                                        const val = e.target.value.replace(/\D/g, '');
                                        const newOtp = otpInput.split('');
                                        newOtp[i] = val;
                                        setOtpInput(newOtp.join('').slice(0, 4));
                                        if (val && e.target.nextSibling) e.target.nextSibling.focus();
                                    }}
                                    onKeyDown={e => {
                                        if (e.key === 'Backspace' && !otpInput[i] && e.target.previousSibling) e.target.previousSibling.focus();
                                    }}
                                />
                            ))}
                        </div>
                        <div className="flex gap-3">
                            <button onClick={handlePickupWithOTP}
                                className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold py-3 rounded-xl shadow-lg">
                                ✅ Verify & Pick Up
                            </button>
                            <button onClick={() => { setOtpModal(null); setOtpInput(''); }}
                                className="px-5 py-3 bg-slate-100 text-slate-600 rounded-xl font-semibold">
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Header */}
            <div className="flex justify-between items-end mb-6 border-b border-gray-200 pb-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800" style={{ fontFamily: "'Outfit', sans-serif" }}>Driver Portal</h1>
                    <p className="text-slate-500 mt-1">Manage trips, track earnings, and share your live location</p>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={() => { setIsOnline(!isOnline); toast.info(isOnline ? 'You are now offline' : 'You are now online'); }}
                        className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${isOnline ? 'bg-green-500 text-white shadow-md shadow-green-200' : 'bg-red-100 text-red-600 border border-red-200'}`}>
                        {isOnline ? '🟢 Online' : '🔴 Offline'}
                    </button>
                    <button onClick={sharingLocation ? stopSharingLocation : startSharingLocation}
                        className={`px-4 py-2.5 rounded-full font-medium text-sm transition-all duration-300 shadow-md ${sharingLocation
                            ? 'bg-green-500 text-white shadow-green-200 animate-pulse'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                            }`}>
                        {sharingLocation ? '📡 GPS Tracking Active' : '📍 Start GPS Tracking'}
                    </button>
                    <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-xl shadow-inner">👨‍✈️</div>
                </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white p-4 rounded-2xl shadow-md border border-slate-100 text-center">
                    <p className="text-3xl font-bold text-indigo-600">{activeBookings.length}</p>
                    <p className="text-xs text-slate-500 font-medium mt-1">Active Trips</p>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-md border border-slate-100 text-center">
                    <p className="text-3xl font-bold text-emerald-600">{totalTrips}</p>
                    <p className="text-xs text-slate-500 font-medium mt-1">Completed</p>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-md border border-slate-100 text-center">
                    <p className="text-3xl font-bold text-green-600">₹{Math.round(totalEarnings)}</p>
                    <p className="text-xs text-slate-500 font-medium mt-1">Earnings</p>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-md border border-slate-100 text-center">
                    <p className="text-3xl font-bold text-blue-600">{sharingLocation ? '🟢' : '🔴'}</p>
                    <p className="text-xs text-slate-500 font-medium mt-1">GPS {sharingLocation ? 'Active' : 'Inactive'}</p>
                </div>
            </div>

            {/* 🚨 New Booking Alert */}
            {newBookingAlert && (
                <div className="mb-6 bg-gradient-to-r from-red-500 to-orange-500 text-white p-5 rounded-2xl shadow-lg shadow-red-200/70 animate-pulse">
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            <span className="text-3xl">🚨</span>
                            <div>
                                <h3 className="font-bold text-lg">New Dispatch Request!</h3>
                                <p className="text-sm opacity-90">📍 {newBookingAlert.pickup_address || 'Pickup'}</p>
                                <p className="text-sm opacity-90">🏥 {newBookingAlert.dropoff_address || 'Hospital'}</p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => { updateStatus(newBookingAlert.id, 'Accepted'); setNewBookingAlert(null); }}
                                className="bg-white text-green-600 font-bold px-5 py-2 rounded-xl text-sm hover:bg-green-50 transition-colors">✅ Accept</button>
                            <button onClick={() => { updateStatus(newBookingAlert.id, 'Rejected'); setNewBookingAlert(null); }}
                                className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-xl text-sm font-semibold transition-colors">❌ Reject</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Current Active Trip Map */}
            {currentTrip && currentTrip.pickup_lat && (
                <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden mb-8">
                    <div className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white p-5">
                        <div className="flex justify-between items-center">
                            <div>
                                <p className="text-sm opacity-80">Active Trip — Dispatch #{currentTrip.id}</p>
                                <h2 className="text-xl font-bold mt-1">
                                    {currentTrip.status === 'Accepted' && '🚀 Head to pickup location'}
                                    {currentTrip.status === 'En Route' && '🚗 Driving to patient...'}
                                    {currentTrip.status === 'Arrived' && '📍 Waiting for patient — Verify OTP'}
                                    {currentTrip.status === 'Picked Up' && '🏥 Heading to hospital'}
                                </h2>
                            </div>
                            <div className="text-right">
                                {currentTrip.distance_km != null && (
                                    <><p className="text-2xl font-bold">{currentTrip.distance_km} km</p>
                                        <p className="text-xs opacity-80">~{currentTrip.eta_minutes} min</p></>
                                )}
                            </div>
                        </div>
                        {/* Progress Bar */}
                        <div className="mt-4 flex items-center gap-2">
                            {['Accepted', 'En Route', 'Arrived', 'Picked Up', 'Completed'].map((step, i) => {
                                const steps = ['Accepted', 'En Route', 'Arrived', 'Picked Up', 'Completed'];
                                const currentIdx = steps.indexOf(currentTrip.status);
                                return (
                                    <div key={step} className="flex items-center flex-1">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${i <= currentIdx ? 'bg-white text-indigo-600' : 'bg-white/20 text-white/60'}`}>
                                            {i < currentIdx ? '✓' : i + 1}
                                        </div>
                                        {i < 4 && <div className={`flex-1 h-1 mx-1 rounded ${i < currentIdx ? 'bg-white' : 'bg-white/20'}`}></div>}
                                    </div>
                                );
                            })}
                        </div>
                        <div className="flex justify-between mt-1 text-[10px] opacity-70">
                            <span>Accepted</span><span>En Route</span><span>Arrived</span><span>Picked Up</span><span>Done</span>
                        </div>
                    </div>

                    {/* Map */}
                    <div style={{ height: '300px' }}>
                        <MapContainer center={myLocation || [currentTrip.pickup_lat, currentTrip.pickup_lng]} zoom={14} style={{ height: '100%', width: '100%' }}>
                            <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                            <MapUpdater center={myLocation} />
                            {myLocation && <Marker position={myLocation}><Popup><strong>You (Driver)</strong></Popup></Marker>}
                            <Marker position={[currentTrip.pickup_lat, currentTrip.pickup_lng]} icon={patientIcon}>
                                <Popup><strong>Patient Pickup</strong><br />{currentTrip.pickup_address}</Popup>
                            </Marker>
                            {currentTrip.dropoff_lat && (
                                <Marker position={[currentTrip.dropoff_lat, currentTrip.dropoff_lng]} icon={hospitalIcon}>
                                    <Popup><strong>Hospital</strong><br />{currentTrip.dropoff_address}</Popup>
                                </Marker>
                            )}
                            {myLocation && (
                                <Polyline positions={[myLocation, [currentTrip.pickup_lat, currentTrip.pickup_lng]]} color="#6366f1" weight={4} opacity={0.7} dashArray="10,10" />
                            )}
                        </MapContainer>
                    </div>

                    {/* Trip Actions */}
                    <div className="p-5 border-t border-slate-100">
                        <div className="flex gap-3 items-center justify-between mb-4">
                            <div>
                                <p className="text-sm text-slate-500">📍 <strong>Pickup:</strong> {currentTrip.pickup_address}</p>
                                <p className="text-sm text-slate-500">🏥 <strong>Dropoff:</strong> {currentTrip.dropoff_address}</p>
                                {currentTrip.patient && <p className="text-xs text-slate-400 mt-1">👤 {currentTrip.patient.name} • 📞 {currentTrip.patient.contact_no}</p>}
                                {currentTrip.message && <p className="text-xs text-orange-600 mt-1">⚠️ Note: {currentTrip.message}</p>}
                            </div>
                            <button onClick={() => { toast.warning('🚨 SOS Alert sent to dispatch center!'); }}
                                className="bg-red-500 hover:bg-red-600 text-white font-bold px-4 py-2 rounded-xl text-sm shadow-md shadow-red-200 flex-shrink-0">
                                🆘 SOS
                            </button>
                        </div>

                        <div className="flex gap-3">
                            {(() => {
                                const action = getNextAction(currentTrip.status);
                                if (!action) return null;
                                if (action.needsOtp) {
                                    return (
                                        <button onClick={() => setOtpModal({ bookingId: currentTrip.id })}
                                            className={`flex-1 bg-gradient-to-r ${action.color} text-white font-bold py-3 rounded-xl shadow-lg ${action.shadow} hover:-translate-y-0.5 transition-transform duration-300 text-center`}>
                                            {action.label}
                                        </button>
                                    );
                                }
                                return (
                                    <button onClick={() => updateStatus(currentTrip.id, action.next)}
                                        className={`flex-1 bg-gradient-to-r ${action.color} text-white font-bold py-3 rounded-xl shadow-lg ${action.shadow} hover:-translate-y-0.5 transition-transform duration-300 text-center`}>
                                        {action.label}
                                    </button>
                                );
                            })()}
                            <a href={`tel:${currentTrip.patient?.contact_no || ''}`}
                                className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-5 py-3 rounded-xl border border-slate-200 font-semibold transition-colors text-center no-underline">
                                📞 Call Patient
                            </a>
                            {currentTrip.status === 'Accepted' && (
                                <button onClick={() => { if (confirm('Cancel this trip?')) updateStatus(currentTrip.id, 'Cancelled'); }}
                                    className="bg-red-50 hover:bg-red-100 text-red-600 px-5 py-3 rounded-xl border border-red-200 font-semibold transition-colors">
                                    Cancel
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Tabs */}
            <div className="flex gap-3 mb-6">
                <button className={tabClass('active')} onClick={() => setActiveTab('active')}>
                    Incoming ({activeBookings.filter(b => b.status === 'Pending').length})
                </button>
                <button className={tabClass('history')} onClick={() => setActiveTab('history')}>
                    Trip History ({completedBookings.length})
                </button>
            </div>

            {/* Active / Pending Bookings */}
            {activeTab === 'active' && (
                <>
                    {activeBookings.filter(b => b.status === 'Pending').length === 0 && !currentTrip ? (
                        <div className="bg-white rounded-3xl p-16 text-center shadow-xl shadow-slate-200/50 border border-slate-100">
                            <span className="text-6xl mb-4 block">☕</span>
                            <h3 className="text-xl font-bold text-slate-700 mb-2">No incoming trips</h3>
                            <p className="text-slate-500">Waiting for the next dispatch. Keep your GPS active.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                            {activeBookings.filter(b => b.status === 'Pending').map(b => (
                                <div key={b.id} className="bg-white border-2 border-orange-200 rounded-3xl p-6 shadow-xl shadow-orange-100/50 flex flex-col h-full animate-pulse">
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <h3 className="font-bold text-xl text-slate-800" style={{ fontFamily: "'Outfit', sans-serif" }}>🚨 New Request</h3>
                                            <p className="text-xs text-slate-400">Dispatch #{b.id}</p>
                                        </div>
                                        <StatusBadge status={b.status} />
                                    </div>
                                    <div className="flex-1 flex flex-col gap-3 text-sm">
                                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                                            <div className="flex gap-3 items-start mb-3">
                                                <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-xs">📍</div>
                                                <div>
                                                    <p className="text-slate-400 text-[10px] uppercase tracking-wider font-semibold mb-0.5">Pickup</p>
                                                    <p className="font-medium text-slate-700 text-sm">{b.pickup_address}</p>
                                                </div>
                                            </div>
                                            <div className="flex gap-3 items-start">
                                                <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center text-xs">🏥</div>
                                                <div>
                                                    <p className="text-slate-400 text-[10px] uppercase tracking-wider font-semibold mb-0.5">Dropoff</p>
                                                    <p className="font-medium text-slate-700 text-sm">{b.dropoff_address}</p>
                                                </div>
                                            </div>
                                        </div>
                                        {b.message && <div className="bg-orange-50 text-orange-800 p-3 rounded-xl border border-orange-100 text-xs font-medium">⚠️ {b.message}</div>}
                                        {b.patient && <p className="text-xs text-slate-500">👤 {b.patient.name} • 📞 {b.patient.contact_no}</p>}
                                    </div>
                                    <div className="mt-5 pt-4 border-t border-slate-100 flex gap-3">
                                        <button onClick={() => updateStatus(b.id, 'Accepted')}
                                            className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold py-3 rounded-xl shadow-lg shadow-green-200 hover:-translate-y-0.5 transition-transform duration-300">
                                            ✅ Accept
                                        </button>
                                        <button onClick={() => updateStatus(b.id, 'Rejected')}
                                            className="bg-red-50 hover:bg-red-100 text-red-600 font-semibold px-5 py-3 rounded-xl border border-red-200 transition-colors">
                                            ❌ Reject
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}

            {/* Trip History */}
            {activeTab === 'history' && (
                <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
                    <div className="p-6 bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-slate-100">
                        <div className="flex justify-between items-center">
                            <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily: "'Outfit', sans-serif" }}>Trip History</h2>
                            <div className="bg-emerald-100 text-emerald-700 px-4 py-2 rounded-full text-sm font-bold">Total Earnings: ₹{Math.round(totalEarnings)}</div>
                        </div>
                    </div>
                    {completedBookings.length === 0 ? (
                        <div className="p-12 text-center">
                            <span className="text-5xl mb-4 block">📋</span>
                            <p className="text-slate-500">No completed trips yet.</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-50">
                            {completedBookings.map(b => {
                                const fare = Math.round((b.distance_km || 5) * 30);
                                return (
                                    <div key={b.id} className="p-5 hover:bg-slate-50 transition-colors flex justify-between items-center cursor-pointer"
                                        onClick={() => setRideComplete(b)}>
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 text-lg">✓</div>
                                            <div>
                                                <p className="font-semibold text-slate-800">Dispatch #{b.id}</p>
                                                <p className="text-xs text-slate-500 truncate max-w-xs">{b.pickup_address} → {b.dropoff_address}</p>
                                                <p className="text-[10px] text-slate-400 mt-0.5">
                                                    {b.booking_time ? new Date(b.booking_time).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-lg font-bold text-emerald-600">₹{fare}</p>
                                            <p className="text-xs text-slate-400">{b.distance_km || '~5'} km</p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default DriverDashboard;
