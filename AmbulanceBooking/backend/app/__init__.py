from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from config import Config

db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()
cors = CORS()

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": "*"}})

    from app.routes.auth import auth_bp
    from app.routes.ambulances import ambulances_bp
    from app.routes.bookings import bookings_bp
    from app.routes.hospitals import hospitals_bp

    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(ambulances_bp, url_prefix='/api/ambulances')
    app.register_blueprint(bookings_bp, url_prefix='/api/bookings')
    app.register_blueprint(hospitals_bp, url_prefix='/api/hospitals')

    @app.route('/api/health', methods=['GET'])
    def health_check():
        return {"status": "healthy"}, 200

    return app
