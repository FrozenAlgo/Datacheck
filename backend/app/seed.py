
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app.models import User

db: Session = SessionLocal()

try:
    user = db.query(User).filter(
        User.email == "dev@datacheck.local"
    ).first()

    if not user:
        user = User(
            full_name="Development User",
            email="dev@datacheck.local",
            password_hash="temporary-development-account",
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    print("Development user ID:", user.id)

finally:
    db.close()
