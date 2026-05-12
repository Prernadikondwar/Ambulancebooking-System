from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import Ambulance, Hospital
from app import db

ambulances_bp = Blueprint('ambulances', __name__)

from app.utils import calculate_distance

@ambulances_bp.route('/', methods=['GET'], strict_slashes=False)
def get_ambulances():
    # Publicly accessible endpoint to see available ambulances
    status = request.args.get('status')
    user_lat = request.args.get('lat', type=float)
    user_lng = request.args.get('lng', type=float)
    
    query = Ambulance.query
    if status:
        query = query.filter_by(status=status)
        
    ambulances = query.all()
    results = []
    
    for a in ambulances:
        # Calculate distance if user coords are provided and ambulance has coords
        dist = None
        if user_lat is not None and user_lng is not None and a.latitude and a.longitude:
            dist = calculate_distance(user_lat, user_lng, a.latitude, a.longitude)
            
        results.append({
            "id": a.id,
            "vehicle_number": a.vehicle_number,
            "type": a.type,
            "capacity": a.capacity,
            "status": a.status,
            "price_per_km": a.price_per_km,
            "hospital_id": a.hospital_id,
            "latitude": a.latitude,
            "longitude": a.longitude,
            "distance_km": round(dist, 2) if dist is not None else None
        })
        
    # Sort by nearest distance if possible
    if user_lat is not None and user_lng is not None:
        results.sort(key=lambda x: x['distance_km'] if x['distance_km'] is not None else float('inf'))

    return jsonify(results), 200

@ambulances_bp.route('/', methods=['POST'], strict_slashes=False)
@jwt_required()
def add_ambulance():
    import json
    current_user = json.loads(get_jwt_identity())
    if current_user.get('role') != 'hospital_admin':
        return jsonify({"msg": "Unauthorized"}), 403
        
    data = request.get_json()
    new_ambulance = Ambulance(
        vehicle_number=data.get('vehicle_number'),
        type=data.get('type'),
        capacity=data.get('capacity', 1),
        price_per_km=data.get('price_per_km'),
        hospital_id=data.get('hospital_id')
    )
    
    db.session.add(new_ambulance)
    db.session.commit()
    
    return jsonify({"msg": "Ambulance added successfully", "id": new_ambulance.id}), 201

@ambulances_bp.route('/<int:id>', methods=['PUT', 'PATCH'])
@jwt_required()
def update_ambulance(id):
    import json
    current_user = json.loads(get_jwt_identity())
    # Driver or hospital admin can update status
    if current_user.get('role') not in ['hospital_admin', 'driver']:
        return jsonify({"msg": "Unauthorized"}), 403

    ambulance = Ambulance.query.get_or_404(id)
    data = request.get_json()
    
    if 'status' in data:
        ambulance.status = data['status']
        
    db.session.commit()
    return jsonify({"msg": "Ambulance updated"}), 200
