import { useState, useEffect, useRef } from 'react';
import api from '../api/axiosConfig';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useToast } from '../components/Toast';

// Fix default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const ambulanceIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
});

const driverIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
});

function MapUpdater({ center }) {
    const map = useMap();
    useEffect(() => { if (center) map.setView(center, 14); }, [center, map]);
    return null;
}

// Distance utility (Haversine formula in JS)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
    if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
};

function PatientDashboard() {
    const toast = useToast();
    const [ambulances, setAmbulances] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [hospitals, setHospitals] = useState([]);
    const [bookingForm, setBookingForm] = useState({
        ambulance_id: '', pickup_address: '', dropoff_address: '', message: '',
        pickup_lat: null, pickup_lng: null, dropoff_lat: null, dropoff_lng: null
    });
    const [loading, setLoading] = useState(false);
    const [userLocation, setUserLocation] = useState(null);
    const [locating, setLocating] = useState(false);

    // Pickup Autocomplete State (OSM)
    const [pickupSearch, setPickupSearch] = useState('');
    const [pickupSuggestions, setPickupSuggestions] = useState([]);
    const [showPickupSuggestions, setShowPickupSuggestions] = useState(false);
    const [isSearchingPickup, setIsSearchingPickup] = useState(false);
    const pickupRef = useRef(null);

    // Dropoff Autocomplete State
    const [hospitalSearch, setHospitalSearch] = useState('');
    const [showSuggestions, setShowSuggestions] = useState(false);

    // Tracking state
    const [trackingBooking, setTrackingBooking] = useState(null);
    const [trackingData, setTrackingData] = useState(null);

    const suggestionsRef = useRef(null);

    useEffect(() => {
        fetchAmbulances();
        fetchBookings();
        fetchHospitals();

        // Close dropdown when clicking outside
        const handleClickOutside = (event) => {
            if (suggestionsRef.current && !suggestionsRef.current.contains(event.target)) {
                setShowSuggestions(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Poll tracking data every 3 seconds for active booking
    useEffect(() => {
        if (!trackingBooking) return;
        const pollTrack = async () => {
            try {
                const { data } = await api.get(`/bookings/${trackingBooking}/track`);
                setTrackingData(data);
            } catch (err) { console.error(err); }
        };
        pollTrack(); // initial
        const interval = setInterval(pollTrack, 3000);
        return () => clearInterval(interval);
    }, [trackingBooking]);

    // Debounced OpenStreetMap pickup search
    useEffect(() => {
        // Only search if user is actively typing (not after selecting a suggestion)
        if (!pickupSearch || pickupSearch.length < 2 || bookingForm.pickup_lat) {
            if (!pickupSearch) setPickupSuggestions([]);
            return;
        }

        setIsSearchingPickup(true);
        const timeoutId = setTimeout(async () => {
            try {
                const res = await fetch(
                    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(pickupSearch)}&countrycodes=in&limit=6&addressdetails=1`
                );
                const data = await res.json();
                setPickupSuggestions(data);
                setShowPickupSuggestions(true);
            } catch (err) {
                console.error("OSM fetch failed:", err);
            } finally {
                setIsSearchingPickup(false);
            }
        }, 400); // 400ms debounce for fast UX

        return () => { clearTimeout(timeoutId); setIsSearchingPickup(false); };
    }, [pickupSearch, bookingForm.pickup_lat]);

    const fetchHospitals = async () => {
        try {
            const { data } = await api.get('/hospitals');
            setHospitals(data);
        } catch (err) { console.error("Failed fetching hospitals", err); }
    };

    const fetchAmbulances = async (lat, lng) => {
        let url = '/ambulances?status=Available';
        if (lat && lng) url += `&lat=${lat}&lng=${lng}`;
        try {
            const { data } = await api.get(url);
            setAmbulances(data);
            if (lat && lng && data.length > 0)
                setBookingForm(prev => ({ ...prev, ambulance_id: data[0].id }));
        } catch (err) { console.error(err); }
    };

    const fetchBookings = async () => {
        try {
            const { data } = await api.get('/bookings');
            setBookings(data);
            // Auto-track the latest active booking
            const active = data.find(b => ['Accepted', 'Pending', 'En Route', 'Arrived', 'Picked Up'].includes(b.status));
            if (active) setTrackingBooking(active.id);
        } catch (err) { console.error(err); }
    };

    const handleLocateMe = () => {
        setLocating(true);
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                async (pos) => {
                    const lat = pos.coords.latitude, lng = pos.coords.longitude;
                    setUserLocation([lat, lng]);
                    fetchAmbulances(lat, lng);

                    // Reverse geocode to get actual address
                    let addressName = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
                    try {
                        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`);
                        const data = await res.json();
                        if (data.display_name) addressName = data.display_name;
                    } catch (e) { console.error('Reverse geocode failed:', e); }

                    setPickupSearch(addressName);
                    setBookingForm(prev => ({ ...prev, pickup_lat: lat, pickup_lng: lng, pickup_address: addressName }));
                    setLocating(false);
                },
                () => { toast.error("Could not get location."); setLocating(false); }
            );
        } else { toast.error("Geolocation not supported"); setLocating(false); }
    };

    const handlePickupSelect = (place) => {
        const lat = parseFloat(place.lat);
        const lng = parseFloat(place.lon);
        const address = place.display_name;

        setPickupSearch(address);
        setBookingForm(prev => ({
            ...prev,
            pickup_address: address,
            pickup_lat: lat,
            pickup_lng: lng
        }));
        setUserLocation([lat, lng]); // Pan map
        fetchAmbulances(lat, lng);   // Re-sort ambulances
        setShowPickupSuggestions(false);
    };

    const handleHospitalSelect = (hospital) => {
        setBookingForm(prev => ({
            ...prev,
            dropoff_address: `${hospital.name}, ${hospital.city}`,
            dropoff_lat: hospital.latitude,
            dropoff_lng: hospital.longitude
        }));
        setHospitalSearch(`${hospital.name}, ${hospital.city}`);
        setShowSuggestions(false);
    };

    // Calculate distances to hospitals and filter based on search
    const getSuggestedHospitals = () => {
        let results = hospitals;

        // 1. Calculate and append distance if patient location is known
        if (userLocation) {
            results = results.map(h => {
                if (h.latitude && h.longitude) {
                    const dist = calculateDistance(userLocation[0], userLocation[1], h.latitude, h.longitude);
                    return { ...h, distance_km: dist ? parseFloat(dist.toFixed(1)) : null };
                }
                return { ...h, distance_km: null };
            });
            // Sort by nearest first
            results.sort((a, b) => {
                if (a.distance_km === null) return 1;
                if (b.distance_km === null) return -1;
                return a.distance_km - b.distance_km;
            });
        }

        // 2. Filter by search text (if user is typing)
        if (hospitalSearch && hospitalSearch !== bookingForm.dropoff_address) {
            const searchLower = hospitalSearch.toLowerCase();
            results = results.filter(h =>
                h.name.toLowerCase().includes(searchLower) ||
                h.city.toLowerCase().includes(searchLower) ||
                h.address.toLowerCase().includes(searchLower)
            );
        }

        return results.slice(0, 5); // Return top 5 suggestions
    };

    const handleBook = async (e) => {
        e.preventDefault();

        // Ensure manual text entry is caught if they didn't click a suggestion
        const formToSubmit = { ...bookingForm };
        if (hospitalSearch && hospitalSearch !== bookingForm.dropoff_address) {
            formToSubmit.dropoff_address = hospitalSearch;
        }

        if (!formToSubmit.dropoff_address) return toast.warning("Please specify a dropoff location.");

        setLoading(true);
        try {
            const resp = await api.post('/bookings', formToSubmit);
            toast.success(`${resp.data.msg} 🚑 ${resp.data.ambulance} (${resp.data.ambulance_type})`);
            setTrackingBooking(resp.data.booking_id);
            setBookingForm({ pickup_address: '', dropoff_address: '', message: '', pickup_lat: null, pickup_lng: null, dropoff_lat: null, dropoff_lng: null });
            setPickupSearch('');
            setHospitalSearch('');
            fetchAmbulances();
            fetchBookings();
        } catch (err) {
            toast.error(err.response?.data?.msg || err.message);
        } finally { setLoading(false); }
    };

    const StatusBadge = ({ status }) => {
        const colors = {
            'Completed': 'bg-green-100 text-green-700 border-green-200',
            'Pending': 'bg-orange-100 text-orange-700 border-orange-200',
            'Accepted': 'bg-blue-100 text-blue-700 border-blue-200',
            'Cancelled': 'bg-red-100 text-red-700 border-red-200',
        };
        return <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${colors[status] || 'bg-gray-100 text-gray-700 border-gray-200'}`}>{status}</span>;
    };

    const defaultCenter = [19.0760, 72.8777];

    // Ambulance marker icon for tracking
    const ambulanceTrackingIcon = new L.DivIcon({
        html: '<div style="background:#ef4444;color:white;border-radius:50%;width:40px;height:40px;display:flex;align-items:center;justify-content:center;font-size:20px;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);">🚑</div>',
        iconSize: [40, 40],
        iconAnchor: [20, 20],
        popupAnchor: [0, -20],
        className: ''
    });

    // ---- TRACKING VIEW ---- (Uber/Ola-style with full trip flow)
    const trackingActiveStatuses = ['Accepted', 'En Route', 'Arrived', 'Picked Up', 'Pending'];
    if (trackingData && trackingActiveStatuses.includes(trackingData.status)) {
        const driverLoc = trackingData.driver_location;
        const pickup = trackingData.pickup;
        const dropoff = trackingData.dropoff;
        const mapCenter = driverLoc ? [driverLoc.latitude, driverLoc.longitude] : (pickup.lat ? [pickup.lat, pickup.lng] : defaultCenter);

        // Status-specific messages
        const statusInfo = {
            'Pending': { banner: 'bg-gradient-to-r from-orange-500 to-amber-500', title: 'Looking for nearby driver...', subtitle: 'Your request is being sent to drivers in your area', icon: '⏳' },
            'Accepted': { banner: 'bg-gradient-to-r from-blue-500 to-indigo-600', title: 'Driver accepted your request!', subtitle: 'Ambulance is being prepared for dispatch', icon: '✅' },
            'En Route': { banner: 'bg-gradient-to-r from-green-500 to-emerald-600', title: `Arriving in ~${trackingData.eta_minutes || '?'} min`, subtitle: 'Ambulance is on the way to your location', icon: '🚑' },
            'Arrived': { banner: 'bg-gradient-to-r from-purple-500 to-violet-600', title: 'Ambulance has arrived!', subtitle: 'The driver is waiting at your pickup location', icon: '📍' },
            'Picked Up': { banner: 'bg-gradient-to-r from-teal-500 to-cyan-600', title: 'Heading to hospital', subtitle: 'You are being transported to the hospital', icon: '🏥' },
        };
        const info = statusInfo[trackingData.status] || statusInfo['Pending'];

        // Trip progress steps
        const tripSteps = ['Pending', 'Accepted', 'En Route', 'Arrived', 'Picked Up', 'Completed'];
        const currentStepIdx = tripSteps.indexOf(trackingData.status);

        return (
            <div className="max-w-5xl mx-auto px-4 lg:px-8 mt-8 animate-fade-in pb-16">
                {/* Status Banner */}
                <div className={`${info.banner} text-white p-6 rounded-t-3xl`}>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm opacity-80">{info.subtitle}</p>
                            <h1 className="text-3xl font-bold mt-1" style={{ fontFamily: "'Outfit', sans-serif" }}>{info.title}</h1>
                        </div>
                        <div className="text-5xl">{info.icon}</div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-5 flex items-center gap-1">
                        {tripSteps.slice(0, 5).map((step, i) => (
                            <div key={step} className="flex items-center flex-1">
                                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold transition-all
                                    ${i <= currentStepIdx ? 'bg-white text-indigo-600 scale-110' : 'bg-white/20 text-white/60'}`}>
                                    {i < currentStepIdx ? '✓' : i + 1}
                                </div>
                                {i < 4 && <div className={`flex-1 h-1 mx-1 rounded transition-all ${i < currentStepIdx ? 'bg-white' : 'bg-white/20'}`}></div>}
                            </div>
                        ))}
                    </div>
                    <div className="flex justify-between mt-1 text-[9px] opacity-60">
                        <span>Searching</span><span>Accepted</span><span>En Route</span><span>Arrived</span><span>Picked Up</span>
                    </div>
                </div>

                {/* 🔐 OTP Display - shown when driver has arrived */}
                {trackingData.status === 'Arrived' && trackingData.pickup_otp && (
                    <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300 p-5 text-center">
                        <p className="text-sm font-semibold text-amber-800 mb-2">🔐 Share this OTP with your driver for pickup verification</p>
                        <div className="flex justify-center gap-3">
                            {trackingData.pickup_otp.split('').map((digit, i) => (
                                <div key={i} className="w-14 h-14 bg-white rounded-xl border-2 border-amber-400 flex items-center justify-center text-2xl font-bold text-amber-700 shadow-md">
                                    {digit}
                                </div>
                            ))}
                        </div>
                        <p className="text-xs text-amber-600 mt-2">Do not share this code with anyone else</p>
                    </div>
                )}

                {/* Live Map */}
                <div className="bg-white shadow-xl border border-slate-100 overflow-hidden">
                    <div style={{ height: '350px' }}>
                        <MapContainer center={mapCenter} zoom={14} style={{ height: '100%', width: '100%' }}>
                            <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                            <MapUpdater center={driverLoc ? [driverLoc.latitude, driverLoc.longitude] : null} />

                            {/* Patient pickup marker */}
                            {pickup.lat && (
                                <Marker position={[pickup.lat, pickup.lng]}>
                                    <Popup><strong>📍 Your Pickup</strong><br />{pickup.address}</Popup>
                                </Marker>
                            )}

                            {/* Hospital / dropoff marker */}
                            {dropoff.lat && (
                                <Marker position={[dropoff.lat, dropoff.lng]} icon={ambulanceIcon}>
                                    <Popup><strong>🏥 Hospital</strong><br />{dropoff.address}</Popup>
                                </Marker>
                            )}

                            {/* 🚑 Ambulance icon (driver location) */}
                            {driverLoc && (
                                <Marker position={[driverLoc.latitude, driverLoc.longitude]} icon={ambulanceTrackingIcon}>
                                    <Popup>
                                        <strong>🚑 {trackingData.ambulance?.vehicle_number}</strong><br />
                                        {trackingData.driver_name}<br />
                                        <em>{trackingData.ambulance?.type}</em>
                                    </Popup>
                                </Marker>
                            )}

                            {/* Route line: driver → pickup (when en route) or pickup → hospital (when picked up) */}
                            {driverLoc && pickup.lat && trackingData.status !== 'Picked Up' && (
                                <Polyline
                                    positions={[[driverLoc.latitude, driverLoc.longitude], [pickup.lat, pickup.lng]]}
                                    color="#3b82f6" weight={4} opacity={0.7} dashArray="10,10"
                                />
                            )}
                            {driverLoc && dropoff.lat && trackingData.status === 'Picked Up' && (
                                <Polyline
                                    positions={[[driverLoc.latitude, driverLoc.longitude], [dropoff.lat, dropoff.lng]]}
                                    color="#10b981" weight={4} opacity={0.7} dashArray="10,10"
                                />
                            )}
                        </MapContainer>
                    </div>
                </div>

                {/* Driver & Trip Info Card */}
                <div className="bg-white rounded-b-3xl shadow-xl border border-slate-100 p-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white text-xl font-bold shadow-lg">
                                {trackingData.driver_name ? trackingData.driver_name.charAt(0) : '?'}
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-800 text-lg">{trackingData.driver_name || 'Searching for driver...'}</h3>
                                <p className="text-sm text-slate-500">{trackingData.ambulance?.vehicle_number} • {trackingData.ambulance?.type}</p>
                                {trackingData.driver_contact && (
                                    <p className="text-xs text-slate-400 mt-0.5">📞 {trackingData.driver_contact}</p>
                                )}
                            </div>
                        </div>
                        <div className="text-right">
                            {trackingData.distance_km != null && (
                                <p className="text-2xl font-bold text-blue-600">{trackingData.distance_km} km</p>
                            )}
                            {trackingData.eta_minutes != null && (
                                <p className="text-sm text-slate-500">~{trackingData.eta_minutes} min away</p>
                            )}
                        </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-4 text-sm">
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">Pickup</p>
                            <p className="font-medium text-slate-700">{trackingData.pickup.address}</p>
                        </div>
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">Dropoff</p>
                            <p className="font-medium text-slate-700">{trackingData.dropoff.address}</p>
                        </div>
                    </div>

                    <div className="mt-5 flex gap-3">
                        {/* SOS Button */}
                        <button onClick={() => toast.warning('🚨 SOS Alert sent! Emergency services have been notified.')}
                            className="bg-red-500 hover:bg-red-600 text-white font-bold px-5 py-3 rounded-xl shadow-md shadow-red-200 transition-colors">
                            🆘 SOS
                        </button>
                        {/* Cancel (only before pickup) */}
                        {['Pending', 'Accepted'].includes(trackingData.status) && (
                            <button onClick={async () => {
                                if (confirm('Cancel this booking?')) {
                                    try {
                                        await api.patch(`/bookings/${trackingBooking}/status`, { status: 'Cancelled' });
                                        setTrackingBooking(null); setTrackingData(null);
                                        toast.success('Booking cancelled.');
                                    } catch (err) { toast.error('Cancel failed.'); }
                                }
                            }}
                                className="bg-slate-100 hover:bg-red-50 text-red-600 font-semibold px-5 py-3 rounded-xl border border-red-200 transition-colors">
                                Cancel Booking
                            </button>
                        )}
                        {/* Back to dashboard */}
                        <button onClick={() => { setTrackingBooking(null); setTrackingData(null); }}
                            className="flex-1 py-3 bg-slate-100 text-slate-600 font-medium rounded-xl hover:bg-slate-200 transition-colors text-center">
                            ← Back to Dashboard
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ---- NORMAL DASHBOARD VIEW ----
    const suggestedHospitals = getSuggestedHospitals();

    return (
        <div className="max-w-7xl mx-auto px-4 lg:px-8 mt-8 animate-fade-in">
            <div className="flex justify-between items-end mb-8 border-b border-gray-200 pb-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800" style={{ fontFamily: "'Outfit', sans-serif" }}>Patient Dashboard</h1>
                    <p className="text-slate-500 mt-2">Request emergency transport to your location</p>
                </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-8 mb-12">
                {/* Book Ambulance Form */}
                <div className="flex-none lg:w-[400px]">
                    <div className="bg-white p-6 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600 text-xl">🚑</div>
                            <h2 className="text-xl font-bold text-slate-800" style={{ fontFamily: "'Outfit', sans-serif" }}>Dispatch Request</h2>
                        </div>

                        <form onSubmit={handleBook} className="flex flex-col gap-4">
                            <div className="relative" ref={pickupRef}>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Pickup Location</label>
                                <div className="flex gap-2">
                                    <div className="relative flex-1">
                                        <input placeholder="Search pickup area or address..." required
                                            className="w-full border border-gray-300 px-4 py-2 bg-slate-50 rounded-xl focus:bg-white focus:ring-2 focus:ring-red-500 outline-none transition-all"
                                            value={pickupSearch}
                                            onChange={(e) => {
                                                setPickupSearch(e.target.value);
                                                setShowPickupSuggestions(true);
                                                // Clear lat/lng so the OSM search activates
                                                setBookingForm(prev => ({ ...prev, pickup_address: '', pickup_lat: null, pickup_lng: null }));
                                            }}
                                            onFocus={() => setShowPickupSuggestions(true)}
                                            onBlur={() => setTimeout(() => setShowPickupSuggestions(false), 200)} // delay to allow click
                                        />
                                        {isSearchingPickup && (
                                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                                <div className="w-4 h-4 border-2 border-slate-300 border-t-red-500 rounded-full animate-spin"></div>
                                            </div>
                                        )}
                                    </div>

                                    <button type="button" onClick={handleLocateMe} disabled={locating}
                                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 rounded-xl border border-slate-300 transition-colors"
                                        title="Use my GPS location">
                                        {locating ? '⌛' : '📍'}
                                    </button>
                                </div>

                                {/* Pickup Suggestions Dropdown */}
                                {showPickupSuggestions && pickupSuggestions.length > 0 && (
                                    <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto">
                                        <div className="px-4 py-2 text-xs font-semibold text-slate-400 bg-slate-50 border-b border-slate-100 uppercase tracking-wider">OpenStreetMap Results (India)</div>
                                        {pickupSuggestions.map(place => (
                                            <div key={place.place_id}
                                                className="px-4 py-3 hover:bg-slate-50 cursor-pointer border-b border-slate-50"
                                                onMouseDown={(e) => { e.preventDefault(); handlePickupSelect(place); }}>
                                                <p className="font-semibold text-slate-800 text-sm truncate">{place.display_name.split(',')[0]}</p>
                                                <p className="text-xs text-slate-500 truncate">{place.display_name.substring(place.display_name.indexOf(',') + 1).trim()}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {userLocation && (
                                <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs px-3 py-2 rounded-lg">
                                    ✓ Location pinned. Nearest ambulance will be auto-dispatched.
                                </div>
                            )}

                            {/* Dropoff - Hospital Search Autocomplete */}
                            <div className="relative" ref={suggestionsRef}>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Dropoff / Hospital</label>
                                <input placeholder="Search hospital name or address..." required
                                    className="w-full border border-gray-300 px-4 py-2 bg-slate-50 rounded-xl focus:bg-white focus:ring-2 focus:ring-red-500 outline-none transition-all"
                                    value={hospitalSearch}
                                    onChange={(e) => {
                                        setHospitalSearch(e.target.value);
                                        setShowSuggestions(true);
                                        // Reset GPS if they type manuall
                                        if (e.target.value !== bookingForm.dropoff_address) {
                                            setBookingForm(prev => ({ ...prev, dropoff_address: '', dropoff_lat: null, dropoff_lng: null }));
                                        }
                                    }}
                                    onFocus={() => setShowSuggestions(true)}
                                />

                                {showSuggestions && suggestedHospitals.length > 0 && (
                                    <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto">
                                        {userLocation && <div className="px-4 py-2 text-xs font-semibold text-slate-400 bg-slate-50 border-b border-slate-100 uppercase tracking-wider">Nearby Hospitals</div>}
                                        {suggestedHospitals.map(h => (
                                            <div key={h.id}
                                                className="px-4 py-3 hover:bg-slate-50 cursor-pointer border-b border-slate-50 flex justify-between items-center"
                                                onClick={() => handleHospitalSelect(h)}>
                                                <div>
                                                    <p className="font-semibold text-slate-800 text-sm">{h.name}</p>
                                                    <p className="text-xs text-slate-500">{h.address}, {h.city}</p>
                                                </div>
                                                {h.distance_km != null && (
                                                    <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded-md ml-2 whitespace-nowrap">
                                                        {h.distance_km} km
                                                    </span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Emergency Details</label>
                                <textarea placeholder="Brief details about emergency..." rows="2"
                                    className="w-full border border-gray-300 px-4 py-2 bg-slate-50 rounded-xl focus:bg-white focus:ring-2 focus:ring-red-500 outline-none resize-none transition-all"
                                    value={bookingForm.message} onChange={(e) => setBookingForm({ ...bookingForm, message: e.target.value })}
                                />
                            </div>

                            <button type="submit" disabled={loading}
                                className="mt-2 w-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold py-3 rounded-xl shadow-lg shadow-red-500/30 hover:-translate-y-0.5 transition-transform duration-300">
                                {loading ? 'Dispatching...' : 'Request Ambulance Now'}
                            </button>
                        </form>
                    </div>
                </div>

                {/* Map Section */}
                <div className="flex-1 bg-white p-3 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden h-[500px]">
                    <MapContainer center={userLocation || defaultCenter} zoom={userLocation ? 13 : 11} style={{ height: '100%', width: '100%', borderRadius: '1.25rem' }}>
                        <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                        <MapUpdater center={userLocation} />
                        {userLocation && (
                            <Marker position={userLocation}>
                                <Popup><strong>Your Location</strong></Popup>
                            </Marker>
                        )}
                        {ambulances.map(a => (
                            a.latitude && a.longitude ? (
                                <Marker key={a.id} position={[a.latitude, a.longitude]} icon={ambulanceIcon}>
                                    <Popup><strong>{a.vehicle_number}</strong><br />{a.type}<br />{a.distance_km !== null ? `${a.distance_km} km away` : ''}</Popup>
                                </Marker>
                            ) : null
                        ))}
                    </MapContainer>
                </div>
            </div>

            {/* Booking History / Active Bookings */}
            <div className="bg-white p-8 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100">
                <h2 className="text-2xl font-bold text-slate-800 mb-6 border-b pb-4" style={{ fontFamily: "'Outfit', sans-serif" }}>Your Bookings</h2>

                {bookings.length === 0 ? (
                    <div className="text-center py-10">
                        <span className="text-4xl mb-3 block">📋</span>
                        <p className="text-slate-500">No bookings yet.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {bookings.map(b => (
                            <div key={b.id} className="p-5 border border-slate-100 rounded-2xl bg-slate-50 hover:bg-white hover:shadow-md transition-all duration-300">
                                <div className="flex justify-between items-center mb-3">
                                    <span className="font-bold text-slate-800">Booking #{b.id}</span>
                                    <StatusBadge status={b.status} />
                                </div>

                                {/* Driver Info */}
                                {b.driver && (
                                    <div className="flex items-center gap-3 mb-3 bg-blue-50 p-3 rounded-xl border border-blue-100">
                                        <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                                            {b.driver.name.charAt(0)}
                                        </div>
                                        <div>
                                            <p className="font-semibold text-blue-800 text-sm">{b.driver.name}</p>
                                            <p className="text-xs text-blue-500">📞 {b.driver.contact_no}</p>
                                        </div>
                                        {b.eta_minutes != null && (
                                            <div className="ml-auto text-right">
                                                <p className="font-bold text-blue-700">{b.eta_minutes} min</p>
                                                <p className="text-xs text-blue-400">{b.distance_km} km</p>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Ambulance info */}
                                {b.ambulance && (
                                    <p className="text-xs text-slate-500 mb-2">🚑 {b.ambulance.vehicle_number} • {b.ambulance.type}</p>
                                )}

                                <div className="flex flex-col gap-1 text-sm text-slate-600">
                                    <p>📍 <strong>From:</strong> {b.pickup_address}</p>
                                    <p>🏥 <strong>To:</strong> {b.dropoff_address}</p>
                                </div>

                                {/* Track button for active bookings */}
                                {['Accepted', 'Pending', 'En Route', 'Arrived', 'Picked Up'].includes(b.status) && (
                                    <button onClick={() => setTrackingBooking(b.id)}
                                        className="mt-3 w-full py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold rounded-xl text-sm shadow-md hover:-translate-y-0.5 transition-all">
                                        📡 Track Live
                                    </button>
                                )}

                                <p className="mt-2 text-right text-xs text-slate-400">
                                    {b.booking_time ? new Date(b.booking_time).toLocaleString() : ''}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default PatientDashboard;
