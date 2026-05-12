from datetime import datetime
from . import db

class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(100), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    contact_no = db.Column(db.String(20), nullable=False)
    role = db.Column(db.String(20), nullable=False) # 'patient', 'driver', 'hospital_admin'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Driver live location
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    location_updated_at = db.Column(db.DateTime, nullable=True)
    
    # Relationships
    patient_bookings = db.relationship('Booking', foreign_keys='Booking.patient_id', backref='patient', lazy=True)
    driver_assignments = db.relationship('Booking', foreign_keys='Booking.driver_id', backref='driver', lazy=True)
    hospital_id = db.Column(db.Integer, db.ForeignKey('hospitals.id'), nullable=True) # If role is hospital_admin

class Hospital(db.Model):
    __tablename__ = 'hospitals'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    address = db.Column(db.String(255), nullable=False)
    city = db.Column(db.String(100), nullable=False)
    contact_no = db.Column(db.String(20), nullable=False)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    
    admins = db.relationship('User', backref='hospital', lazy=True)
    ambulances = db.relationship('Ambulance', backref='hospital', lazy=True)

class Ambulance(db.Model):
    __tablename__ = 'ambulances'
    id = db.Column(db.Integer, primary_key=True)
    vehicle_number = db.Column(db.String(50), unique=True, nullable=False)
    type = db.Column(db.String(50), nullable=False) # 'Basic', 'Advance Life Support', etc.
    capacity = db.Column(db.Integer, nullable=False)
    status = db.Column(db.String(20), default='Available') # 'Available', 'Busy', 'Maintenance'
    price_per_km = db.Column(db.Float, nullable=False)
    latitude = db.Column(db.Float, nullable=True) # Current location
    longitude = db.Column(db.Float, nullable=True)
    
    hospital_id = db.Column(db.Integer, db.ForeignKey('hospitals.id'), nullable=True)
    bookings = db.relationship('Booking', backref='ambulance', lazy=True)

class Booking(db.Model):
    __tablename__ = 'bookings'
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    ambulance_id = db.Column(db.Integer, db.ForeignKey('ambulances.id'), nullable=False)
    driver_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True) # Assigned driver
    
    pickup_address = db.Column(db.String(255), nullable=False)
    pickup_lat = db.Column(db.Float, nullable=True)
    pickup_lng = db.Column(db.Float, nullable=True)
    
    dropoff_address = db.Column(db.String(255), nullable=False)
    dropoff_lat = db.Column(db.Float, nullable=True)
    dropoff_lng = db.Column(db.Float, nullable=True)
    
    status = db.Column(db.String(20), default='Pending')
    message = db.Column(db.Text, nullable=True)
    pickup_otp = db.Column(db.String(6), nullable=True)  # OTP for patient verification
    
    booking_time = db.Column(db.DateTime, default=datetime.utcnow)
    completion_time = db.Column(db.DateTime, nullable=True)
