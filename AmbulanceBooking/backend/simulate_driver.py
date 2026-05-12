import requests
import time
import math

# Login as driver
resp = requests.post('http://localhost:5000/api/auth/login', json={
    "email": "driver@demo.com",
    "password": "password123"
})
token = resp.json()['access_token']
headers = {'Authorization': f'Bearer {token}'}

# Mumbai coordinates: 19.0760, 72.8777
# Simulating movement towards patient at 19.05, 72.90
start_lat, start_lng = 19.0760, 72.8777
end_lat, end_lng = 19.0500, 72.9000
steps = 20

print("Simulating driver movement...")
for i in range(steps + 1):
    # Interpolate
    lat = start_lat + (end_lat - start_lat) * (i / steps)
    lng = start_lng + (end_lng - start_lng) * (i / steps)
    
    requests.post('http://localhost:5000/api/auth/location', headers=headers, json={
        "latitude": lat,
        "longitude": lng
    })
    print(f"Driver moved to: {lat:.4f}, {lng:.4f}")
    time.sleep(2)
print("Simulation complete.")
