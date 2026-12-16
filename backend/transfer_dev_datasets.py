
from app.database import SessionLocal
from app.models import User, Dataset

db = SessionLocal()

try:
    dev_user = db.query(User).filter(
        User.email == "dev@datacheck.local"
    ).first()

    target_user = db.query(User).filter(
        User.email == "tester@datacheck.com"
    ).first()

    if not dev_user or not target_user:
        raise Exception("Required user account not found.")

    datasets = db.query(Dataset).filter(
        Dataset.user_id == dev_user.id
    ).all()

    for dataset in datasets:
        dataset.user_id = target_user.id

    db.commit()

    print(f"Successfully transferred {len(datasets)} datasets.")

except Exception:
    db.rollback()
    raise

finally:
    db.close()
