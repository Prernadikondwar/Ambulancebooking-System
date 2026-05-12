from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import Hospital, User
from app import db

hospitals_bp = Blueprint('hospitals', __name__)

@hospitals_bp.route('/', methods=['GET'], strict_slashes=False)
def get_hospitals():
    hospitals = Hospital.query.all()
    results = [
        {
            "id": h.id,
            "name": h.name,
            "address": h.address,
            "city": h.city,
            "contact_no": h.contact_no,
            "latitude": h.latitude,
            "longitude": h.longitude
        } for h in hospitals
    ]
    return jsonify(results), 200

@hospitals_bp.route('/', methods=['POST'], strict_slashes=False)
@jwt_required()
def create_hospital():
    import json
    current_user = json.loads(get_jwt_identity())
    if current_user.get('role') != 'hospital_admin':
        return jsonify({"msg": "Unauthorized"}), 403

    data = request.get_json()
    new_hospital = Hospital(
        name=data.get('name'),
        address=data.get('address'),
        city=data.get('city'),
        contact_no=data.get('contact_no'),
        latitude=data.get('latitude'),
        longitude=data.get('longitude')
    )

    db.session.add(new_hospital)
    db.session.commit()

    # Link the admin to this hospital
    user = User.query.get(current_user['id'])
    if user:
        user.hospital_id = new_hospital.id
        db.session.commit()

    return jsonify({"msg": "Hospital created successfully", "id": new_hospital.id}), 201

@hospitals_bp.route('/<int:id>', methods=['GET'])
def get_hospital(id):
    hospital = Hospital.query.get_or_404(id)
    return jsonify({
        "id": hospital.id,
        "name": hospital.name,
        "address": hospital.address,
        "city": hospital.city,
        "contact_no": hospital.contact_no
    }), 200
