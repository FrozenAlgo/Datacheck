
from getpass import getpass

from app.database import SessionLocal
from app.models import User
from app.security import hash_password

email = "tester@datacheck.com"

password = getpass("Enter your new password: ")
confirm = getpass("Confirm your new password: ")

if len(password) < 8:
    raise ValueError("Password must be at least 8 characters.")

if password != confirm:
    raise ValueError("Passwords do not match.")

db = SessionLocal()

try:
    user = db.query(User).filter(User.email == email).first()

    if not user:
        raise ValueError("Tester account not found.")

    user.password_hash = hash_password(password)
    db.commit()

    print("Tester password updated successfully.")

finally:
    db.close()
