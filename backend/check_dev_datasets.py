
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

    if not dev_user:
        print("Development user not found.")
    elif not target_user:
        print("Test user not found.")
    else:
        datasets = db.query(Dataset).filter(
            Dataset.user_id == dev_user.id
        ).all()

        print(f"Development user ID: {dev_user.id}")
        print(f"Target user ID: {target_user.id}")
        print(f"Datasets to transfer: {len(datasets)}")

        for dataset in datasets:
            print(f"ID: {dataset.id} | File: {dataset.filename}")

finally:
    db.close()
