from app import create_app, db
from app.models import User, Ambulance, Booking, Hospital

app = create_app()

@app.shell_context_processor
def make_shell_context():
    return {'db': db, 'User': User, 'Ambulance': Ambulance, 'Booking': Booking, 'Hospital': Hospital}

if __name__ == '__main__':
    app.run(debug=True, port=5000)
