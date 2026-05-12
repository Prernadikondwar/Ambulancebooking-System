from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import Booking, Ambulance, User
from app import db
from app.utils import calculate_distance, estimate_eta
from datetime import datetime

bookings_bp = Blueprint('bookings', __name__)

@bookings_bp.route('/', methods=['POST'], strict_slashes=False)
@jwt_required()
def create_booking():
    import json
    current_user = json.loads(get_jwt_identity())
    if current_user.get('role') != 'patient':
        return jsonify({"msg": "Only patients can book ambulances"}), 403
        
    data = request.get_json()
    pickup_lat = data.get('pickup_lat')
    pickup_lng = data.get('pickup_lng')
    
    MAX_RADIUS_KM = 50  # Only assign ambulances & drivers within 50km
    
    # Auto-find nearest available ambulance within radius
    available_ambulances = Ambulance.query.filter_by(status='Available').all()
    if not available_ambulances:
        return jsonify({"msg": "No ambulances available right now. Please try again later."}), 400
    
    nearest_ambulance = None
    nearest_amb_dist = float('inf')
    
    if pickup_lat and pickup_lng:
        for a in available_ambulances:
            if a.latitude and a.longitude:
                dist = calculate_distance(pickup_lat, pickup_lng, a.latitude, a.longitude)
                if dist < nearest_amb_dist:
                    nearest_amb_dist = dist
                    nearest_ambulance = a
        
        # Reject if no ambulance within 50km radius
        if not nearest_ambulance or nearest_amb_dist > MAX_RADIUS_KM:
            return jsonify({
                "msg": f"No ambulances available within {MAX_RADIUS_KM}km of your location. "
                       f"Nearest is {round(nearest_amb_dist, 1)}km away. "
                       "Please try again or call emergency services."
            }), 400
    else:
        # No GPS — just pick first available
        nearest_ambulance = available_ambulances[0]
    
    # Auto-find nearest available driver within 50km radius
    # Exclude drivers who already have an active trip
    busy_driver_ids = [b.driver_id for b in Booking.query.filter(
        Booking.status.in_(['Accepted', 'En Route', 'Arrived', 'Picked Up']),
        Booking.driver_id != None
    ).all()]
    available_drivers = User.query.filter(
        User.role == 'driver',
        ~User.id.in_(busy_driver_ids) if busy_driver_ids else True
    ).all()
    assigned_driver_id = None
    driver_dist = None
    
    if available_drivers and pickup_lat and pickup_lng:
        best_driver = None
        best_dist = float('inf')
        
        for d in available_drivers:
            if d.latitude and d.longitude:
                dist = calculate_distance(pickup_lat, pickup_lng, d.latitude, d.longitude)
                if dist < best_dist:
                    best_dist = dist
                    best_driver = d
        
        # Only assign if driver is within 50km
        if best_driver and best_dist <= MAX_RADIUS_KM:
            assigned_driver_id = best_driver.id
            driver_dist = round(best_dist, 1)
    
    new_booking = Booking(
        patient_id=current_user.get('id'),
        ambulance_id=nearest_ambulance.id,
        driver_id=assigned_driver_id,
        pickup_address=data.get('pickup_address'),
        pickup_lat=pickup_lat,
        pickup_lng=pickup_lng,
        dropoff_address=data.get('dropoff_address'),
        dropoff_lat=data.get('dropoff_lat'),
        dropoff_lng=data.get('dropoff_lng'),
        message=data.get('message'),
        status='Accepted' if assigned_driver_id else 'Pending'
    )
    
    # Mark ambulance as busy
    nearest_ambulance.status = 'Busy'
    
    db.session.add(new_booking)
    db.session.commit()
    
    msg = f"Ambulance {nearest_ambulance.vehicle_number} dispatched ({round(nearest_amb_dist, 1)}km away)!"
    if assigned_driver_id:
        msg += f" Driver assigned ({driver_dist}km away)."
    else:
        msg += " Searching for nearest driver..."
    
    return jsonify({
        "msg": msg,
        "booking_id": new_booking.id,
        "ambulance": nearest_ambulance.vehicle_number,
        "ambulance_type": nearest_ambulance.type,
        "ambulance_distance_km": round(nearest_amb_dist, 1) if nearest_amb_dist != float('inf') else None,
        "driver_assigned": assigned_driver_id is not None
    }), 201

@bookings_bp.route('/', methods=['GET'], strict_slashes=False)
@jwt_required()
def get_bookings():
    import json
    current_user = json.loads(get_jwt_identity())
    role = current_user.get('role')
    user_id = current_user.get('id')
    
    if role == 'patient':
        bookings = Booking.query.filter_by(patient_id=user_id).all()
    elif role == 'driver':
        # Show driver's own bookings + unassigned pending bookings they can accept
        from sqlalchemy import or_
        bookings = Booking.query.filter(
            or_(
                Booking.driver_id == user_id,
                (Booking.status == 'Pending') & (Booking.driver_id == None)
            )
        ).all()
    elif role == 'hospital_admin':
        bookings = Booking.query.all()
    else:
        return jsonify({"msg": "Unauthorized"}), 403
        
    results = []
    for b in bookings:
        # Get driver info
        driver_info = None
        if b.driver_id:
            driver = User.query.get(b.driver_id)
            if driver:
                driver_info = {
                    "id": driver.id,
                    "name": driver.full_name,
                    "contact_no": driver.contact_no,
                    "latitude": driver.latitude,
                    "longitude": driver.longitude
                }
        
        # Get ambulance info
        amb = Ambulance.query.get(b.ambulance_id)
        ambulance_info = None
        if amb:
            ambulance_info = {
                "vehicle_number": amb.vehicle_number,
                "type": amb.type,
                "latitude": amb.latitude,
                "longitude": amb.longitude
            }
        
        # Calculate ETA if driver has location and booking has pickup coords
        eta_minutes = None
        distance_km = None
        if driver_info and driver_info.get('latitude') and b.pickup_lat:
            distance_km = calculate_distance(
                driver_info['latitude'], driver_info['longitude'],
                b.pickup_lat, b.pickup_lng
            )
            distance_km = round(distance_km, 2)
            eta_minutes = estimate_eta(distance_km)

        # Get patient info (for driver to call)
        patient = User.query.get(b.patient_id)
        patient_info = None
        if patient:
            patient_info = {
                "name": patient.full_name,
                "contact_no": patient.contact_no
            }

        results.append({
            "id": b.id,
            "patient_id": b.patient_id,
            "ambulance_id": b.ambulance_id,
            "driver_id": b.driver_id,
            "driver": driver_info,
            "ambulance": ambulance_info,
            "patient": patient_info,
            "pickup_address": b.pickup_address,
            "pickup_lat": b.pickup_lat,
            "pickup_lng": b.pickup_lng,
            "dropoff_address": b.dropoff_address,
            "dropoff_lat": b.dropoff_lat,
            "dropoff_lng": b.dropoff_lng,
            "status": b.status,
            "message": b.message,
            "pickup_otp": b.pickup_otp if b.status == 'Arrived' else None,
            "booking_time": b.booking_time.isoformat() if b.booking_time else None,
            "completion_time": b.completion_time.isoformat() if b.completion_time else None,
            "distance_km": distance_km,
            "eta_minutes": eta_minutes
        })
    return jsonify(results), 200

@bookings_bp.route('/<int:id>/track', methods=['GET'])
@jwt_required()
def track_booking(id):
    """Real-time tracking endpoint - returns driver's current location and ETA."""
    booking = Booking.query.get_or_404(id)
    
    if booking.status not in ['Accepted', 'Pending', 'En Route', 'Arrived', 'Picked Up']:
        return jsonify({
            "status": booking.status,
            "msg": "Booking is not active for tracking"
        }), 200
    
    driver_location = None
    eta_minutes = None
    distance_km = None
    driver_name = None
    driver_contact = None
    
    if booking.driver_id:
        driver = User.query.get(booking.driver_id)
        if driver:
            driver_name = driver.full_name
            driver_contact = driver.contact_no
            if driver.latitude and driver.longitude:
                driver_location = {
                    "latitude": driver.latitude,
                    "longitude": driver.longitude,
                    "updated_at": driver.location_updated_at.isoformat() if driver.location_updated_at else None
                }
                
                # Calculate distance and ETA to pickup
                if booking.pickup_lat and booking.pickup_lng:
                    distance_km = round(calculate_distance(
                        driver.latitude, driver.longitude,
                        booking.pickup_lat, booking.pickup_lng
                    ), 2)
                    eta_minutes = estimate_eta(distance_km)
    
    # Get ambulance info
    amb = Ambulance.query.get(booking.ambulance_id)
    
    return jsonify({
        "booking_id": booking.id,
        "status": booking.status,
        "driver_name": driver_name,
        "driver_contact": driver_contact,
        "driver_location": driver_location,
        "pickup": {
            "address": booking.pickup_address,
            "lat": booking.pickup_lat,
            "lng": booking.pickup_lng
        },
        "dropoff": {
            "address": booking.dropoff_address,
            "lat": booking.dropoff_lat,
            "lng": booking.dropoff_lng
        },
        "ambulance": {
            "vehicle_number": amb.vehicle_number if amb else None,
            "type": amb.type if amb else None
        },
        "distance_km": distance_km,
        "eta_minutes": eta_minutes,
        "pickup_otp": booking.pickup_otp if booking.status == 'Arrived' else None
    }), 200

@bookings_bp.route('/<int:id>/status', methods=['PATCH'])
@jwt_required()
def update_booking_status(id):
    import json, random
    current_user = json.loads(get_jwt_identity())
    booking = Booking.query.get_or_404(id)
    
    data = request.get_json()
    new_status = data.get('status')
    
    # Valid trip flow for drivers
    DRIVER_TRANSITIONS = {
        'Pending':    ['Accepted', 'Rejected'],
        'Accepted':   ['En Route', 'Cancelled'],
        'En Route':   ['Arrived'],
        'Arrived':    ['Picked Up'],
        'Picked Up':  ['Completed'],
    }
    
    if current_user.get('role') == 'driver':
        allowed = DRIVER_TRANSITIONS.get(booking.status, [])
        if new_status not in allowed:
            return jsonify({"msg": f"Cannot change from '{booking.status}' to '{new_status}'"}), 400
        
        if new_status == 'Accepted':
            booking.driver_id = current_user.get('id')
            booking.status = 'Accepted'
        elif new_status == 'Rejected':
            booking.driver_id = None
            booking.status = 'Pending'
        elif new_status == 'Arrived':
            # Generate 4-digit OTP for patient verification
            otp = str(random.randint(1000, 9999))
            booking.pickup_otp = otp
            booking.status = 'Arrived'
        elif new_status == 'Picked Up':
            # Verify OTP
            submitted_otp = data.get('otp')
            if not submitted_otp or submitted_otp != booking.pickup_otp:
                return jsonify({"msg": "Invalid OTP. Ask the patient for the correct pickup OTP."}), 400
            booking.status = 'Picked Up'
        elif new_status == 'Completed':
            booking.status = 'Completed'
            booking.completion_time = datetime.utcnow()
            amb = Ambulance.query.get(booking.ambulance_id)
            if amb:
                amb.status = 'Available'
        elif new_status == 'Cancelled':
            booking.status = 'Cancelled'
            booking.driver_id = None
            amb = Ambulance.query.get(booking.ambulance_id)
            if amb:
                amb.status = 'Available'
        else:
            booking.status = new_status
            
    elif current_user.get('role') == 'patient' and new_status == 'Cancelled':
        booking.status = 'Cancelled'
        booking.driver_id = None
        amb = Ambulance.query.get(booking.ambulance_id)
        if amb:
            amb.status = 'Available'
    else:
        return jsonify({"msg": "Unauthorized action"}), 403
        
    db.session.commit()
    return jsonify({"msg": f"Booking #{id} updated to '{booking.status}'", "status": booking.status}), 200

