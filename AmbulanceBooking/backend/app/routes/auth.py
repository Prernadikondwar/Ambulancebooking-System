from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from app.models import User
from app import db

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    
    # Only allow patient and driver registration
    if data.get('role') not in ['patient', 'driver']:
        return jsonify({"msg": "Invalid role. Only 'patient' or 'driver' registration is allowed."}), 400
    
    if User.query.filter_by(email=data.get('email')).first():
        return jsonify({"msg": "Email already registered"}), 400
        
    hashed_password = generate_password_hash(data.get('password'))
    new_user = User(
        full_name=data.get('full_name'),
        email=data.get('email'),
        password_hash=hashed_password,
        contact_no=data.get('contact_no'),
        role=data.get('role', 'patient') # default 'patient'
    )
    
    db.session.add(new_user)
    db.session.commit()
    
    return jsonify({"msg": "User created successfully"}), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    user = User.query.filter_by(email=data.get('email')).first()
    
    if not user or not check_password_hash(user.password_hash, data.get('password')):
        return jsonify({"msg": "Bad email or password"}), 401
        
    import json
    identity_str = json.dumps({'id': user.id, 'role': user.role, 'email': user.email})
    access_token = create_access_token(identity=identity_str)
    return jsonify(access_token=access_token, user={"id": user.id, "full_name": user.full_name, "role": user.role}), 200

@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def me():
    import json
    current_user = json.loads(get_jwt_identity())
    user = User.query.get(current_user['id'])
    return jsonify({
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role
    }), 200

@auth_bp.route('/location', methods=['POST'])
@jwt_required()
def update_location():
    """Drivers update their live GPS location here."""
    import json
    current_user = json.loads(get_jwt_identity())
    if current_user.get('role') != 'driver':
        return jsonify({"msg": "Only drivers can update location"}), 403
    
    user = User.query.get(current_user['id'])
    data = request.get_json()
    
    from datetime import datetime
    user.latitude = data.get('latitude')
    user.longitude = data.get('longitude')
    user.location_updated_at = datetime.utcnow()
    
    db.session.commit()
    return jsonify({"msg": "Location updated"}), 200

