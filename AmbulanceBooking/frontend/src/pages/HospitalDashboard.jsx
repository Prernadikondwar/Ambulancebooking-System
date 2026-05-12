import { useState, useEffect } from 'react';
import api from '../api/axiosConfig';
import { useToast } from '../components/Toast';

function HospitalDashboard() {
    const toast = useToast();
    const [bookings, setBookings] = useState([]);
    const [ambulances, setAmbulances] = useState([]);
    const [hospitals, setHospitals] = useState([]);
    const [activeTab, setActiveTab] = useState('bookings');
    const [ambulanceForm, setAmbulanceForm] = useState({
        vehicle_number: '', type: 'Basic Life Support', capacity: 2, price_per_km: '', hospital_id: ''
    });
    const [hospitalForm, setHospitalForm] = useState({
        name: '', address: '', city: '', contact_no: '', latitude: '', longitude: ''
    });
    const [addLoading, setAddLoading] = useState(false);

    useEffect(() => {
        fetchBookings();
        fetchAmbulances();
        fetchHospitals();
    }, []);

    const fetchBookings = async () => {
        try {
            const { data } = await api.get('/bookings');
            setBookings(data);
        } catch (err) { console.error(err); }
    };

    const fetchAmbulances = async () => {
        try {
            const { data } = await api.get('/ambulances');
            setAmbulances(data);
        } catch (err) { console.error(err); }
    };

    const fetchHospitals = async () => {
        try {
            const { data } = await api.get('/hospitals');
            setHospitals(data);
        } catch (err) { console.error(err); }
    };

    const handleAddAmbulance = async (e) => {
        e.preventDefault();
        setAddLoading(true);
        try {
            await api.post('/ambulances', ambulanceForm);
            setAmbulanceForm({ vehicle_number: '', type: 'Basic Life Support', capacity: 2, price_per_km: '', hospital_id: '' });
            toast.success('Ambulance added successfully!');
            fetchAmbulances();
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Failed to add ambulance');
        } finally {
            setAddLoading(false);
        }
    };

    const handleRegisterHospital = async (e) => {
        e.preventDefault();
        setAddLoading(true);
        try {
            const payload = {
                ...hospitalForm,
                latitude: hospitalForm.latitude ? parseFloat(hospitalForm.latitude) : null,
                longitude: hospitalForm.longitude ? parseFloat(hospitalForm.longitude) : null,
            };
            await api.post('/hospitals', payload);
            setHospitalForm({ name: '', address: '', city: '', contact_no: '', latitude: '', longitude: '' });
            toast.success('Hospital registered successfully!');
            fetchHospitals();
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Failed to register hospital');
        } finally {
            setAddLoading(false);
        }
    };

    const StatusBadge = ({ status }) => {
        const colors = {
            'Completed': 'bg-green-100 text-green-700 border-green-200',
            'Pending': 'bg-orange-100 text-orange-700 border-orange-200',
            'Accepted': 'bg-blue-100 text-blue-700 border-blue-200',
            'Cancelled': 'bg-red-100 text-red-700 border-red-200',
            'Available': 'bg-emerald-100 text-emerald-700 border-emerald-200',
            'Busy': 'bg-yellow-100 text-yellow-700 border-yellow-200',
            'Maintenance': 'bg-gray-100 text-gray-700 border-gray-200',
        };
        const colorClass = colors[status] || 'bg-gray-100 text-gray-700 border-gray-200';
        return <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${colorClass}`}>{status}</span>;
    };

    const inputClass = "w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all";
    const tabClass = (tab) => `px-6 py-3 rounded-full font-medium text-sm transition-all duration-300 ${activeTab === tab ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' : 'text-slate-600 hover:bg-slate-100'}`;

    return (
        <div className="max-w-7xl mx-auto px-4 lg:px-8 mt-8 animate-fade-in">
            <div className="flex justify-between items-end mb-8 border-b border-gray-200 pb-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800" style={{ fontFamily: "'Outfit', sans-serif" }}>Hospital Admin</h1>
                    <p className="text-slate-500 mt-2">Manage ambulances, view bookings, and monitor fleet status</p>
                </div>
                <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center text-xl shadow-inner">🏥</div>
            </div>

            {/* Tabs */}
            <div className="flex gap-3 mb-8 flex-wrap">
                <button className={tabClass('bookings')} onClick={() => setActiveTab('bookings')}>All Bookings</button>
                <button className={tabClass('ambulances')} onClick={() => setActiveTab('ambulances')}>Fleet Management</button>
                <button className={tabClass('add')} onClick={() => setActiveTab('add')}>Add Ambulance</button>
                <button className={tabClass('register_hospital')} onClick={() => setActiveTab('register_hospital')}>Register Hospital</button>
            </div>

            {/* Bookings Tab */}
            {activeTab === 'bookings' && (
                <div className="bg-white p-8 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100">
                    <h2 className="text-2xl font-bold text-slate-800 mb-6" style={{ fontFamily: "'Outfit', sans-serif" }}>All Bookings</h2>
                    {bookings.length === 0 ? (
                        <div className="text-center py-16">
                            <span className="text-5xl mb-4 block">📋</span>
                            <p className="text-slate-500 text-lg">No bookings found in the system.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead>
                                    <tr className="border-b border-slate-200 text-slate-500 uppercase text-xs tracking-wider">
                                        <th className="py-3 px-4">ID</th>
                                        <th className="py-3 px-4">Patient</th>
                                        <th className="py-3 px-4">Ambulance</th>
                                        <th className="py-3 px-4">Pickup</th>
                                        <th className="py-3 px-4">Dropoff</th>
                                        <th className="py-3 px-4">Status</th>
                                        <th className="py-3 px-4">Time</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {bookings.map(b => (
                                        <tr key={b.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                            <td className="py-4 px-4 font-bold text-slate-800">#{b.id}</td>
                                            <td className="py-4 px-4 text-slate-600">Patient #{b.patient_id}</td>
                                            <td className="py-4 px-4 text-slate-600">Unit #{b.ambulance_id}</td>
                                            <td className="py-4 px-4 text-slate-600">{b.pickup_address}</td>
                                            <td className="py-4 px-4 text-slate-600">{b.dropoff_address}</td>
                                            <td className="py-4 px-4"><StatusBadge status={b.status} /></td>
                                            <td className="py-4 px-4 text-slate-400 text-xs">{b.booking_time ? new Date(b.booking_time).toLocaleString() : '—'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Ambulances Tab */}
            {activeTab === 'ambulances' && (
                <div className="bg-white p-8 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100">
                    <h2 className="text-2xl font-bold text-slate-800 mb-6" style={{ fontFamily: "'Outfit', sans-serif" }}>Fleet Overview</h2>
                    {ambulances.length === 0 ? (
                        <div className="text-center py-16">
                            <span className="text-5xl mb-4 block">🚑</span>
                            <p className="text-slate-500 text-lg">No ambulances in the fleet yet.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                            {ambulances.map(a => (
                                <div key={a.id} className="border border-slate-100 rounded-2xl p-6 bg-slate-50 hover:bg-white hover:shadow-md transition-all duration-300">
                                    <div className="flex justify-between items-start mb-3">
                                        <h3 className="font-bold text-slate-800 text-lg">{a.vehicle_number}</h3>
                                        <StatusBadge status={a.status} />
                                    </div>
                                    <div className="flex flex-col gap-2 text-sm text-slate-600">
                                        <p><strong className="text-slate-700">Type:</strong> {a.type}</p>
                                        <p><strong className="text-slate-700">Capacity:</strong> {a.capacity} patients</p>
                                        <p><strong className="text-slate-700">Rate:</strong> ₹{a.price_per_km}/km</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Add Ambulance Tab */}
            {activeTab === 'add' && (
                <div className="bg-white p-8 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 max-w-lg">
                    <h2 className="text-2xl font-bold text-slate-800 mb-6" style={{ fontFamily: "'Outfit', sans-serif" }}>Register New Ambulance</h2>
                    <form onSubmit={handleAddAmbulance} className="flex flex-col gap-5">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Vehicle Number</label>
                            <input className={inputClass} required placeholder="MH-01-XX-1234"
                                value={ambulanceForm.vehicle_number}
                                onChange={e => setAmbulanceForm({ ...ambulanceForm, vehicle_number: e.target.value })} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Ambulance Type</label>
                            <select className={inputClass}
                                value={ambulanceForm.type}
                                onChange={e => setAmbulanceForm({ ...ambulanceForm, type: e.target.value })}>
                                <option value="Basic Life Support">Basic Life Support</option>
                                <option value="Advanced Life Support">Advanced Life Support</option>
                                <option value="Patient Transport">Patient Transport</option>
                                <option value="ICU on Wheels">ICU on Wheels</option>
                            </select>
                        </div>
                        <div className="flex gap-4">
                            <div className="flex-1">
                                <label className="block text-sm font-medium text-slate-700 mb-1">Capacity</label>
                                <input type="number" min="1" className={inputClass} required
                                    value={ambulanceForm.capacity}
                                    onChange={e => setAmbulanceForm({ ...ambulanceForm, capacity: parseInt(e.target.value) || 1 })} />
                            </div>
                            <div className="flex-1">
                                <label className="block text-sm font-medium text-slate-700 mb-1">Price/km (₹)</label>
                                <input type="number" min="1" className={inputClass} required placeholder="25"
                                    value={ambulanceForm.price_per_km}
                                    onChange={e => setAmbulanceForm({ ...ambulanceForm, price_per_km: parseFloat(e.target.value) || 0 })} />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Assign to Hospital</label>
                            <select className={inputClass}
                                value={ambulanceForm.hospital_id}
                                onChange={e => setAmbulanceForm({ ...ambulanceForm, hospital_id: e.target.value })}>
                                <option value="">-- Select Hospital --</option>
                                {hospitals.map(h => (
                                    <option key={h.id} value={h.id}>{h.name} — {h.city}</option>
                                ))}
                            </select>
                        </div>
                        <button type="submit" disabled={addLoading}
                            className="mt-2 w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold py-3 rounded-xl shadow-lg shadow-purple-500/30 hover:-translate-y-0.5 transition-transform duration-300">
                            {addLoading ? 'Adding...' : 'Register Ambulance'}
                        </button>
                    </form>
                </div>
            )}

            {/* Register Hospital Tab */}
            {activeTab === 'register_hospital' && (
                <div className="bg-white p-8 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 max-w-2xl">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 text-xl">🏥</div>
                        <h2 className="text-2xl font-bold text-slate-800" style={{ fontFamily: "'Outfit', sans-serif" }}>Register New Hospital</h2>
                    </div>
                    <p className="text-slate-500 text-sm mb-6">Add a new hospital to the network. Ambulances can then be assigned to this hospital.</p>
                    <form onSubmit={handleRegisterHospital} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-slate-700 mb-1">Hospital Name *</label>
                            <input required className={inputClass} placeholder="e.g. Apollo Hospital"
                                value={hospitalForm.name} onChange={e => setHospitalForm({ ...hospitalForm, name: e.target.value })} />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-slate-700 mb-1">Address *</label>
                            <input required className={inputClass} placeholder="Full address"
                                value={hospitalForm.address} onChange={e => setHospitalForm({ ...hospitalForm, address: e.target.value })} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">City *</label>
                            <input required className={inputClass} placeholder="e.g. Nagpur"
                                value={hospitalForm.city} onChange={e => setHospitalForm({ ...hospitalForm, city: e.target.value })} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Contact Number</label>
                            <input className={inputClass} placeholder="+91 XXX XXXX XXXX"
                                value={hospitalForm.contact_no} onChange={e => setHospitalForm({ ...hospitalForm, contact_no: e.target.value })} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Latitude</label>
                            <input type="number" step="any" className={inputClass} placeholder="e.g. 21.1458"
                                value={hospitalForm.latitude} onChange={e => setHospitalForm({ ...hospitalForm, latitude: e.target.value })} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Longitude</label>
                            <input type="number" step="any" className={inputClass} placeholder="e.g. 79.0882"
                                value={hospitalForm.longitude} onChange={e => setHospitalForm({ ...hospitalForm, longitude: e.target.value })} />
                        </div>
                        <div className="md:col-span-2 mt-2">
                            <button type="submit" disabled={addLoading}
                                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold py-3 rounded-xl shadow-lg shadow-emerald-500/30 hover:-translate-y-0.5 transition-transform duration-300">
                                {addLoading ? 'Registering...' : '🏥 Register Hospital'}
                            </button>
                        </div>
                    </form>

                    {/* Existing Hospitals List */}
                    <div className="mt-8 border-t border-slate-100 pt-6">
                        <h3 className="text-lg font-bold text-slate-700 mb-4">{hospitals.length} Hospitals in Network</h3>
                        <div className="grid gap-2 max-h-60 overflow-y-auto">
                            {hospitals.map(h => (
                                <div key={h.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl text-sm">
                                    <div>
                                        <p className="font-semibold text-slate-800">{h.name}</p>
                                        <p className="text-xs text-slate-500">{h.address} • {h.city}</p>
                                    </div>
                                    {h.latitude && <span className="text-xs text-emerald-600 font-mono">📍 {h.latitude?.toFixed(2)}, {h.longitude?.toFixed(2)}</span>}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default HospitalDashboard;
