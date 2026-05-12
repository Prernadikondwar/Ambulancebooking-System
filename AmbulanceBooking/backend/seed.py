"""Seed script: loads real Indian hospitals from hospital.json and creates ambulances per city."""
import json as json_lib
from app import create_app, db
from app.models import User, Hospital, Ambulance
from werkzeug.security import generate_password_hash

# City coordinates (lat, lng) for geocoding hospitals
CITY_COORDS = {
    "Mumbai":         (19.0760, 72.8777),
    "Delhi":          (28.6139, 77.2090),
    "Nagpur":         (21.1458, 79.0882),
    "Pune":           (18.5204, 73.8567),
    "Chennai":        (13.0827, 80.2707),
    "Hyderabad":      (17.3850, 78.4867),
    "Bangalore":      (12.9716, 77.5946),
    "Lucknow":        (26.8467, 80.9462),
    "Noida":          (28.5355, 77.3910),
    "Varanasi":       (25.3176, 82.9739),
    "Coimbatore":     (11.0168, 76.9558),
    "Vellore":        (12.9165, 79.1325),
    "Anantapuram":    (14.6819, 77.5006),
    "Tirupati":       (13.6288, 79.4192),
    "Vijayawada":     (16.5062, 80.6480),
    "Visakhapatnam":  (17.6868, 83.2185),
    "Moti Bagh":      (28.5833, 77.1750),
    "Jasola Vihar":   (28.5400, 77.2900),
    "Ansari Nagar West": (28.5672, 77.2100),
    "Rajinder Nagar": (28.6406, 77.1789),
}

AMB_TYPES = ["Basic Life Support", "Advanced Life Support", "ICU on Wheels", "Patient Transport"]

import random
random.seed(42)  # Reproducible

app = create_app()

with app.app_context():
    db.drop_all()
    db.create_all()
    print("Seeding database with real Indian hospitals...")

    # Load hospital list
    with open('hospitalLists/hospital.json', 'r') as f:
        hospital_data = json_lib.load(f)

    all_hospitals = []
    hospital_count = 0

    # Process state-based hospitals
    for state, cities in hospital_data.get('states', {}).items():
        if isinstance(cities, dict):
            # Format: { "City": ["Hospital 1", "Hospital 2"] }
            for city, hospital_names in cities.items():
                coords = CITY_COORDS.get(city, (20.5937, 78.9629))  # Default India center
                for i, name in enumerate(hospital_names):
                    # Offset each hospital slightly within the city
                    lat = coords[0] + random.uniform(-0.03, 0.03)
                    lng = coords[1] + random.uniform(-0.03, 0.03)
                    h = Hospital(
                        name=name,
                        address=f"{city}, {state}",
                        city=city,
                        contact_no=f"+91 {random.randint(70, 99)}{random.randint(10000000, 99999999)}",
                        latitude=round(lat, 6),
                        longitude=round(lng, 6)
                    )
                    all_hospitals.append(h)
                    hospital_count += 1
        elif isinstance(cities, list):
            # Format: Delhi-style list of dicts
            for entry in cities:
                if isinstance(entry, dict):
                    name = entry.get('name', 'Unknown Hospital')
                    location = entry.get('location', state)
                    coords = CITY_COORDS.get(location, CITY_COORDS.get(state, (28.6139, 77.2090)))
                    lat = coords[0] + random.uniform(-0.03, 0.03)
                    lng = coords[1] + random.uniform(-0.03, 0.03)
                    h = Hospital(
                        name=name,
                        address=f"{location}, {state}",
                        city=state,
                        contact_no=f"+91 {random.randint(70, 99)}{random.randint(10000000, 99999999)}",
                        latitude=round(lat, 6),
                        longitude=round(lng, 6)
                    )
                    all_hospitals.append(h)
                    hospital_count += 1

    db.session.add_all(all_hospitals)
    db.session.flush()

    print(f"   ✅ {hospital_count} real hospitals loaded from hospital.json")

    # ── Users ──
    patient = User(
        full_name="Ravi Kumar", email="patient@demo.com",
        password_hash=generate_password_hash("password123"),
        contact_no="+91 98765 43210", role="patient"
    )
    # Create one driver per major city
    drivers = []
    driver_cities = {
        "Mumbai":    ("Suresh Singh",      "driver@demo.com"),
        "Delhi":     ("Rajesh Verma",      "driver.delhi@demo.com"),
        "Nagpur":    ("Amit Deshmukh",     "driver.nagpur@demo.com"),
        "Chennai":   ("Karthik Rajan",     "driver.chennai@demo.com"),
        "Pune":      ("Vikas Patil",       "driver.pune@demo.com"),
        "Lucknow":   ("Arun Yadav",        "driver.lucknow@demo.com"),
        "Hyderabad": ("Mohammed Irfan",    "driver.hyd@demo.com"),
        "Bangalore": ("Deepak Kumar",      "driver.blr@demo.com"),
    }
    for city, (name, email) in driver_cities.items():
        coords = CITY_COORDS[city]
        d = User(
            full_name=name, email=email,
            password_hash=generate_password_hash("password123"),
            contact_no=f"+91 {random.randint(70, 99)}{random.randint(10000000, 99999999)}",
            role="driver",
            latitude=coords[0] + random.uniform(-0.02, 0.02),
            longitude=coords[1] + random.uniform(-0.02, 0.02)
        )
        drivers.append(d)

    admin = User(
        full_name="Dr. Priya Sharma", email="admin@demo.com",
        password_hash=generate_password_hash("password123"),
        contact_no="+91 76543 21098", role="hospital_admin",
        hospital_id=all_hospitals[0].id if all_hospitals else None
    )
    db.session.add_all([patient] + drivers + [admin])

    # ── Ambulances: 2-3 per major city ──
    ambulances = []
    amb_cities = {
        "Mumbai": 3, "Delhi": 3, "Nagpur": 3, "Pune": 2,
        "Chennai": 2, "Hyderabad": 2, "Bangalore": 2, "Lucknow": 2,
        "Vijayawada": 1, "Visakhapatnam": 1, "Noida": 1, "Coimbatore": 1,
    }

    state_codes = {
        "Mumbai": "MH", "Delhi": "DL", "Nagpur": "MH", "Pune": "MH",
        "Chennai": "TN", "Hyderabad": "TS", "Bangalore": "KA", "Lucknow": "UP",
        "Vijayawada": "AP", "Visakhapatnam": "AP", "Noida": "UP", "Coimbatore": "TN",
    }

    for city, count in amb_cities.items():
        coords = CITY_COORDS.get(city, (20.5937, 78.9629))
        # Find a hospital in this city
        city_hospital = next((h for h in all_hospitals if h.city == city), all_hospitals[0])
        code = state_codes.get(city, "IN")

        for i in range(count):
            lat = coords[0] + random.uniform(-0.04, 0.04)
            lng = coords[1] + random.uniform(-0.04, 0.04)
            amb_type = AMB_TYPES[i % len(AMB_TYPES)]
            price = {"Basic Life Support": 25, "Advanced Life Support": 50, "ICU on Wheels": 75, "Patient Transport": 15}
            a = Ambulance(
                vehicle_number=f"{code}-{random.randint(10,99)}-{chr(65+i)}{chr(66+i)}-{random.randint(1000,9999)}",
                type=amb_type,
                capacity=random.choice([1, 2, 3]),
                price_per_km=price.get(amb_type, 25),
                hospital_id=city_hospital.id,
                latitude=round(lat, 6),
                longitude=round(lng, 6)
            )
            ambulances.append(a)

    db.session.add_all(ambulances)
    db.session.commit()

    print(f"   ✅ {len(ambulances)} ambulances deployed across {len(amb_cities)} cities")
    print(f"   ✅ {len(drivers)} drivers stationed in major cities")
    print()
    print("   Demo accounts (password: password123):")
    print("   - Patient: patient@demo.com")
    for city, (name, email) in driver_cities.items():
        print(f"   - Driver ({city}): {email}")
    print("   - Admin:   admin@demo.com")
