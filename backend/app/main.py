import os
import ast
import json

from io import BytesIO, StringIO
from zipfile import ZipFile, BadZipFile
import pandas as pd
from fastapi import (
    FastAPI,
    UploadFile,
    File,
    HTTPException,
    Form,
    Depends,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi import Request
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
from sqlalchemy.orm import Session
from datetime import datetime, timedelta, timezone
from app.cleaner import clean_dataframe
from app.analyzer import generate_report
from app.database import get_db
from app.models import (
    User,
    Dataset,
    AnalysisReport,
    CleaningJob,
    Plan,
    AnalysisUsage,
)

import re
from pydantic import BaseModel, Field
from fastapi.security import OAuth2PasswordRequestForm

from app.security import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
    validate_password_strength,
    DUMMY_PASSWORD_HASH,
)

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)
from xml.sax.saxutils import escape

from app.storage import upload_file, download_file, delete_file
from sqlalchemy import func


import logging
logger = logging.getLogger(__name__)



def parse_drop_columns(value):
    """Accept JSON lists, Python-style lists, or comma-separated names."""

    if not value or not value.strip():
        return []

    value = value.strip()

    try:
        columns = json.loads(value)
    except json.JSONDecodeError:
        try:
            columns = ast.literal_eval(value)
        except (ValueError, SyntaxError):
            columns = [
                column.strip()
                for column in value.split(",")
                if column.strip()
            ]

    if not isinstance(columns, list):
        raise ValueError(
            'Enter column names as a list, e.g. ["label"].'
        )

    if not all(isinstance(column, str) for column in columns):
        raise ValueError("Every column name must be a string.")

    return columns


app = FastAPI(
    title="DataCheck API",
    description="A data quality and cleaning platform.",
    version="0.1.0",
)
limiter = Limiter(key_func=get_remote_address)

app.state.limiter = limiter
app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler,
)
class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=8, max_length=128)

class PasswordChangeRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class ProfileUpdateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {
        "message": "Welcome to DataCheck API",
        "status": "running",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "DataCheck",
    }


@app.post("/auth/register", status_code=201)
@limiter.limit("3/hour")
def register_user(
    request: Request,
    data: RegisterRequest,
    db: Session = Depends(get_db),
):
    email = data.email.strip().lower()
    full_name = data.full_name.strip()

    if len(full_name) < 2:
        raise HTTPException(
            status_code=400,
            detail="Name must contain at least 2 non-space characters.",
        )

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid email address.",
        )
    
    password_error = validate_password_strength(data.password)

    if password_error:
        raise HTTPException(
            status_code=400,
            detail=password_error,
        )

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists.",
        )

    free_plan = db.query(Plan).filter(
        Plan.code == "free",
        Plan.is_active.is_(True),
    ).first()

    if not free_plan:
        raise HTTPException(
            status_code=503,
            detail="Registration is temporarily unavailable.",
        )

    user = User(
        full_name=full_name,
        email=email,
        password_hash=hash_password(data.password),
        plan=free_plan,
    )

    try:
        db.add(user)
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not create your account.",
        )

    return {
        "message": "Account created successfully.",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
        },
    }


@app.post("/auth/login")
@limiter.limit("5/minute")
def login_user(
    request: Request,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    email = form_data.username.strip().lower()

    user = db.query(User).filter(
        User.email == email
    ).first()

    password_hash_to_check = (
        user.password_hash if user else DUMMY_PASSWORD_HASH
    )

    password_valid = verify_password(
        form_data.password,
        password_hash_to_check,
    )

    if not user or not user.is_active or not password_valid:
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_access_token(user.id, user.session_version)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
        },
    }


@app.get("/auth/me")
def get_me(
    current_user: User = Depends(get_current_user),
):
    return {
        "id": current_user.id,
        "full_name": current_user.full_name,
        "email": current_user.email,
    }


@app.patch("/auth/profile")
def update_profile(
    data: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    full_name = data.full_name.strip()

    if len(full_name) < 2:
        raise HTTPException(
            status_code=400,
            detail="Name must contain at least 2 characters.",
        )

    current_user.full_name = full_name

    try:
        db.commit()
        db.refresh(current_user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not update your profile.",
        )

    return {
        "message": "Profile updated successfully.",
        "user": {
            "id": current_user.id,
            "full_name": current_user.full_name,
            "email": current_user.email,
        },
    }


@app.post("/auth/change-password")
def change_password(
    data: PasswordChangeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(
        data.current_password,
        current_user.password_hash,
    ):
        raise HTTPException(
            status_code=400,
            detail="Your current password is incorrect.",
        )

    if data.current_password == data.new_password:
        raise HTTPException(
            status_code=400,
            detail="Your new password must be different.",
        )

    password_error = validate_password_strength(data.new_password)

    if password_error:
        raise HTTPException(
            status_code=400,
            detail=password_error,
        )
    current_user.password_hash = hash_password(data.new_password)
    current_user.session_version += 1

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not update your password.",
        )

    new_token = create_access_token(
        current_user.id,
        current_user.session_version,
    )

    return {
        "message": "Password updated successfully.",
        "access_token": new_token,
        "token_type": "bearer",
    }



@app.post("/analyze")
async def analyze_file(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    filename = file.filename or ""
    extension = filename.lower().rsplit(".", 1)[-1]

    if extension not in ["csv", "xlsx"]:
        raise HTTPException(
            status_code=400,
            detail="Only CSV and XLSX files are supported."
        )

    storage_key = None
    uploaded_to_storage = False

    try:
        # Lock the user row to prevent simultaneous uploads
        # from bypassing their plan limits.
        locked_user = (
            db.query(User)
            .filter(User.id == current_user.id)
            .with_for_update()
            .first()
        )

        if not locked_user or not locked_user.is_active:
            raise HTTPException(
                status_code=401,
                detail="Your account is unavailable."
            )

        plan = locked_user.plan

        if not plan or not plan.is_active:
            raise HTTPException(
                status_code=403,
                detail="Your account does not have an active plan."
            )

        # Check the number of stored datasets.
        dataset_count = (
            db.query(Dataset)
            .filter(Dataset.user_id == locked_user.id)
            .count()
        )

        if dataset_count >= plan.max_datasets:
            raise HTTPException(
                status_code=403,
                detail=(
                    f"You have reached your plan limit of "
                    f"{plan.max_datasets} datasets. "
                    "Delete an existing dataset to upload another."
                )
            )

        # Read only up to the allowed file size plus one byte.
        # This prevents oversized files from being loaded fully into memory.
        chunks = []
        total_size = 0

        while True:
            remaining = plan.max_file_size_bytes + 1 - total_size
            chunk = await file.read(min(1024 * 1024, remaining))

            if not chunk:
                break

            chunks.append(chunk)
            total_size += len(chunk)

            if total_size > plan.max_file_size_bytes:
                raise HTTPException(
                    status_code=413,
                    detail=(
                        f"File exceeds your plan's maximum file size "
                        f"of {plan.max_file_size_bytes // (1024 * 1024)} MB."
                    )
                )

        contents = b"".join(chunks)

        # Check total storage allowance.
        current_storage = (
            db.query(func.coalesce(func.sum(Dataset.file_size_bytes), 0))
            .filter(Dataset.user_id == locked_user.id)
            .scalar()
            or 0
        )

        if current_storage + total_size > plan.max_storage_bytes:
            raise HTTPException(
                status_code=403,
                detail="You have reached your plan's total storage allowance."
            )

        # Check rolling analysis allowance.
        period_start = (
            datetime.now(timezone.utc)
            - timedelta(days=plan.analysis_period_days)
        )

        analyses_used = (
            db.query(AnalysisUsage)
            .filter(
                AnalysisUsage.user_id == locked_user.id,
                AnalysisUsage.created_at >= period_start,
            )
            .count()
        )

        if analyses_used >= plan.max_analyses_per_period:
            raise HTTPException(
                status_code=429,
                detail=(
                    f"You have used all {plan.max_analyses_per_period} "
                    f"analyses allowed in your "
                    f"{plan.analysis_period_days}-day period."
                )
            )

        # Read and analyze the uploaded dataset.
        df = load_dataframe(contents, filename, plan)

        if df.empty:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file contains no data."
            )

        report = generate_report(df)

        # Create dataset record.
        dataset = Dataset(
            user_id=locked_user.id,
            filename=filename,
            file_format=extension,
            file_size_bytes=total_size,
            row_count=len(df),
            column_count=len(df.columns),
        )

        db.add(dataset)
        db.flush()

        # Upload original file to Cloudflare R2.
        storage_key = (
            f"users/{locked_user.id}/"
            f"datasets/{dataset.id}/original.{extension}"
        )

        upload_file(
            contents,
            storage_key,
            file.content_type or "application/octet-stream",
        )
        uploaded_to_storage = True

        dataset.storage_key = storage_key

        # Save analysis report.
        analysis = AnalysisReport(
            dataset_id=dataset.id,
            quality_score=None,
            report_data=report,
        )

        db.add(analysis)

        # Record successful analysis usage.
        usage = AnalysisUsage(
            user_id=locked_user.id,
            dataset_id=dataset.id,
        )

        db.add(usage)

        # Save dataset, report and usage together.
        db.commit()

        return {
            "dataset_id": dataset.id,
            "filename": filename,
            "report": report,
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()

        # Remove uploaded file if the database transaction fails.
        if uploaded_to_storage and storage_key:
            try:
                delete_file(storage_key)
            except Exception:
                logger.exception(
                    "Failed to clean up uploaded dataset after database failure: %s",
                    storage_key,
                )

        raise HTTPException(
            status_code=500,
            detail="Could not process and store the uploaded dataset."
        )


def load_dataframe(contents, filename, plan):
    extension = filename.lower().rsplit(".", 1)[-1]

    if extension == "xlsx":
        try:
            with ZipFile(BytesIO(contents)) as archive:
                uncompressed_size = sum(
                    item.file_size for item in archive.infolist()
                )

            if uncompressed_size > plan.max_uncompressed_file_size_bytes:
                raise HTTPException(
                    status_code=413,
                    detail="The XLSX file expands beyond your plan's processing limit.",
                )

        except BadZipFile:
            raise HTTPException(
                status_code=400,
                detail="The XLSX file is invalid or corrupted.",
            )

        df = pd.read_excel(
            BytesIO(contents),
            engine="openpyxl",
        )

    elif extension == "csv":
        df = pd.read_csv(
            BytesIO(contents),
            nrows=plan.max_rows + 1,
        )

    else:
        raise HTTPException(
            status_code=400,
            detail="Only CSV and XLSX files are supported.",
        )

    if len(df) > plan.max_rows:
        raise HTTPException(
            status_code=413,
            detail=f"Dataset exceeds your plan's limit of {plan.max_rows} rows.",
        )

    if len(df.columns) > plan.max_columns:
        raise HTTPException(
            status_code=413,
            detail=f"Dataset exceeds your plan's limit of {plan.max_columns} columns.",
        )

    return df
def save_cleaning_job(
    db,
    dataset,
    user_id,
    cleaned_df,
    summary,
    options,
):
    output = StringIO()
    cleaned_df.to_csv(output, index=False)
    cleaned_contents = output.getvalue().encode("utf-8")

    job = CleaningJob(
        dataset_id=dataset.id,
        operations={
            "summary": summary,
            "options": options,
        },
        rows_before=summary["rows_before"],
        rows_after=summary["rows_after"],
    )

    storage_key = None
    uploaded = False

    try:
        db.add(job)
        db.flush()

        storage_key = (
            f"users/{user_id}/datasets/{dataset.id}/"
            f"cleaning/{job.id}.csv"
        )

        upload_file(
            cleaned_contents,
            storage_key,
            "text/csv",
        )
        uploaded = True

        job.output_storage_key = storage_key
        db.commit()

        return job, cleaned_contents

    except Exception:
        db.rollback()

        if uploaded and storage_key:
            try:
                delete_file(storage_key)
            except Exception:
                logger.exception(
                    "Failed to clean up cleaning output after database failure: %s",
                    storage_key,
                )

        raise


@app.post("/datasets/{dataset_id}/analyze")
def reanalyze_saved_dataset(
    dataset_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        # Lock the user row to prevent concurrent quota bypass.
        locked_user = (
            db.query(User)
            .filter(User.id == current_user.id)
            .with_for_update()
            .first()
        )

        if not locked_user or not locked_user.is_active:
            raise HTTPException(
                status_code=401,
                detail="Your account is unavailable.",
            )

        plan = locked_user.plan

        if not plan or not plan.is_active:
            raise HTTPException(
                status_code=403,
                detail="Your account does not have an active plan.",
            )

        # Verify dataset ownership.
        dataset = (
            db.query(Dataset)
            .filter(
                Dataset.id == dataset_id,
                Dataset.user_id == locked_user.id,
            )
            .first()
        )

        if not dataset:
            raise HTTPException(
                status_code=404,
                detail="Dataset not found.",
            )

        if not dataset.storage_key:
            raise HTTPException(
                status_code=404,
                detail="Original file is not available.",
            )

        # Check the rolling analysis allowance.
        period_start = (
            datetime.now(timezone.utc)
            - timedelta(days=plan.analysis_period_days)
        )

        analyses_used = (
            db.query(AnalysisUsage)
            .filter(
                AnalysisUsage.user_id == locked_user.id,
                AnalysisUsage.created_at >= period_start,
            )
            .count()
        )

        if analyses_used >= plan.max_analyses_per_period:
            raise HTTPException(
                status_code=429,
                detail=(
                    f"You have used all {plan.max_analyses_per_period} "
                    f"analyses allowed in your "
                    f"{plan.analysis_period_days}-day period."
                ),
            )

        # Retrieve the original file from Cloudflare R2.
        file_body, _ = download_file(dataset.storage_key)

        try:
            contents = file_body.read()
        finally:
            file_body.close()

        # Generate a fresh report.
        df = load_dataframe(contents, dataset.filename, plan)

        if df.empty:
            raise HTTPException(
                status_code=400,
                detail="The saved dataset contains no data.",
            )

        report = generate_report(df)

        # Save a new report and usage record.
        analysis = AnalysisReport(
            dataset_id=dataset.id,
            quality_score=None,
            report_data=report,
        )

        usage = AnalysisUsage(
            user_id=locked_user.id,
            dataset_id=dataset.id,
        )

        db.add(analysis)
        db.add(usage)
        db.commit()

        return {
            "dataset_id": dataset.id,
            "filename": dataset.filename,
            "report": report,
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        logger.exception(
            "Failed to retrieve or re-analyze dataset ID: %s",
            dataset_id,
        )
        raise HTTPException(
            status_code=502,
            detail="Could not retrieve or re-analyze the saved dataset.",
        )


@app.post("/clean/preview")
async def clean_preview(
    file: UploadFile = File(...),
    remove_duplicates: bool = Form(False),
    missing_strategy: str = Form("none"),
    constant_value: str = Form("Unknown"),
    trim_whitespace: bool = Form(False),
    drop_columns: str = Form("[]"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    
):
    try:
        locked_user = (
            db.query(User)
            .filter(User.id == current_user.id)
            .first()
        )

        if not locked_user or not locked_user.is_active:
            raise HTTPException(
                status_code=401,
                detail="Your account is unavailable."
            )

        plan = locked_user.plan

        if not plan or not plan.is_active:
            raise HTTPException(
                status_code=403,
                detail="Your account does not have an active plan."
            )

        chunks = []
        total_size = 0

        while True:
            remaining = plan.max_file_size_bytes + 1 - total_size
            chunk = await file.read(min(1024 * 1024, remaining))

            if not chunk:
                break

            chunks.append(chunk)
            total_size += len(chunk)

            if total_size > plan.max_file_size_bytes:
                raise HTTPException(
                    status_code=413,
                    detail=(
                        f"File exceeds your plan's maximum file size "
                        f"of {plan.max_file_size_bytes // (1024 * 1024)} MB."
                    )
                )

        contents = b"".join(chunks)
        df = load_dataframe(contents, file.filename or "", plan)

        try:
            selected_columns = parse_drop_columns(drop_columns)
        except ValueError as error:
            raise HTTPException(
                status_code=400,
                detail=str(error)
            )

        cleaned_df, summary = clean_dataframe(
            df,
            remove_duplicates=remove_duplicates,
            missing_strategy=missing_strategy,
            constant_value=constant_value,
            trim_whitespace=trim_whitespace,
            drop_columns=selected_columns,
        )

        preview_df = cleaned_df.head(10).astype(object)
        preview_df = preview_df.where(
            pd.notna(preview_df), None
        )

        return {
            "filename": file.filename,
            "summary": summary,
            "preview": preview_df.to_dict(orient="records"),
        }

    except HTTPException:
        raise

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Cleaning preview failed. Check the uploaded file and options."
        )


@app.post("/datasets/{dataset_id}/clean/preview")
def preview_saved_dataset(
    dataset_id: int,
    remove_duplicates: bool = Form(False),
    missing_strategy: str = Form("none"),
    constant_value: str = Form("Unknown"),
    trim_whitespace: bool = Form(False),
    drop_columns: str = Form("[]"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    dataset = (
        db.query(Dataset)
        .filter(
            Dataset.id == dataset_id,
            Dataset.user_id == current_user.id,
        )
        .first()
    )

    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    
    plan = current_user.plan

    if not plan or not plan.is_active:
        raise HTTPException(
            status_code=403,
            detail="Your account does not have an active plan.",
        )

    if not dataset.storage_key:
        raise HTTPException(
            status_code=404,
            detail="Original file is not available.",
        )

    try:
        file_body, _ = download_file(dataset.storage_key)

        try:
            contents = file_body.read()
        finally:
            file_body.close()

        df = load_dataframe(contents, dataset.filename, plan)
        selected_columns = parse_drop_columns(drop_columns)

        cleaned_df, summary = clean_dataframe(
            df,
            remove_duplicates=remove_duplicates,
            missing_strategy=missing_strategy,
            constant_value=constant_value,
            trim_whitespace=trim_whitespace,
            drop_columns=selected_columns,
        )

        preview_df = cleaned_df.head(10).astype(object)
        preview_df = preview_df.where(pd.notna(preview_df), None)

        return {
            "dataset_id": dataset.id,
            "filename": dataset.filename,
            "summary": summary,
            "preview": preview_df.to_dict(orient="records"),
        }

    except HTTPException:
        raise
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except Exception:
        logger.exception(
            "Failed to preview saved dataset ID: %s",
            dataset_id,
        )
        raise HTTPException(
            status_code=502,
            detail="Could not retrieve or preview the saved dataset.",
        )


@app.post("/datasets/{dataset_id}/clean/download")
def download_cleaned_saved_dataset(
    dataset_id: int,
    remove_duplicates: bool = Form(False),
    missing_strategy: str = Form("none"),
    constant_value: str = Form("Unknown"),
    trim_whitespace: bool = Form(False),
    drop_columns: str = Form("[]"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    dataset = (
        db.query(Dataset)
        .filter(
            Dataset.id == dataset_id,
            Dataset.user_id == current_user.id,
        )
        .first()
    )

    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    
    plan = current_user.plan

    if not plan or not plan.is_active:
        raise HTTPException(
            status_code=403,
            detail="Your account does not have an active plan.",
        )

    if not dataset.storage_key:
        raise HTTPException(
            status_code=404,
            detail="Original file is not available.",
        )

    try:
        file_body, _ = download_file(dataset.storage_key)

        try:
            contents = file_body.read()
        finally:
            file_body.close()

        df = load_dataframe(contents, dataset.filename, plan)
        selected_columns = parse_drop_columns(drop_columns)

        cleaned_df, summary = clean_dataframe(
            df,
            remove_duplicates=remove_duplicates,
            missing_strategy=missing_strategy,
            constant_value=constant_value,
            trim_whitespace=trim_whitespace,
            drop_columns=selected_columns,
        )

        
        options = {
            "remove_duplicates": remove_duplicates,
            "missing_strategy": missing_strategy,
            "constant_value": constant_value,
            "trim_whitespace": trim_whitespace,
            "drop_columns": selected_columns,
        }

        job, cleaned_contents = save_cleaning_job(
            db=db,
            dataset=dataset,
            user_id=current_user.id,
            cleaned_df=cleaned_df,
            summary=summary,
            options=options,
        )


        base_name = dataset.filename.rsplit(".", 1)[0]
        safe_name = re.sub(r"[^A-Za-z0-9._-]", "_", base_name)

        return StreamingResponse(
            iter([cleaned_contents]),
            media_type="text/csv",
            headers={
                "Content-Disposition":
                    f'attachment; filename="{safe_name}_cleaned.csv"'
            },
        )

    except HTTPException:
        db.rollback()
        raise
    except ValueError as error:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(error))
    except Exception:
        db.rollback()
        logger.exception(
            "Failed to clean or download saved dataset ID: %s",
            dataset_id,
        )
        raise HTTPException(
            status_code=502,
            detail="Could not clean or download the saved dataset.",
        )


@app.post("/clean/download")
async def clean_download(
    file: UploadFile = File(...),
    dataset_id: int = Form(...),
    remove_duplicates: bool = Form(False),
    missing_strategy: str = Form("none"),
    constant_value: str = Form("Unknown"),
    trim_whitespace: bool = Form(False),
    drop_columns: str = Form("[]"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        dataset = (
            db.query(Dataset)
            .filter(
                Dataset.id == dataset_id,
                Dataset.user_id == current_user.id,
            )
            .first()
        )

        if not dataset:
            raise HTTPException(
                status_code=404,
                detail="Dataset not found."
            )

        locked_user = (
            db.query(User)
            .filter(User.id == current_user.id)
            .first()
        )

        if not locked_user or not locked_user.is_active:
            raise HTTPException(
                status_code=401,
                detail="Your account is unavailable."
            )

        plan = locked_user.plan

        if not plan or not plan.is_active:
            raise HTTPException(
                status_code=403,
                detail="Your account does not have an active plan."
            )

        chunks = []
        total_size = 0

        while True:
            remaining = plan.max_file_size_bytes + 1 - total_size
            chunk = await file.read(min(1024 * 1024, remaining))

            if not chunk:
                break

            chunks.append(chunk)
            total_size += len(chunk)

            if total_size > plan.max_file_size_bytes:
                raise HTTPException(
                    status_code=413,
                    detail=(
                        f"File exceeds your plan's maximum file size "
                        f"of {plan.max_file_size_bytes // (1024 * 1024)} MB."
                    )
                )

        contents = b"".join(chunks)
        df = load_dataframe(contents, file.filename or "", plan)

        try:
            selected_columns = parse_drop_columns(drop_columns)
        except ValueError as error:
            raise HTTPException(status_code=400, detail=str(error))

        cleaned_df, summary = clean_dataframe(
            df,
            remove_duplicates=remove_duplicates,
            missing_strategy=missing_strategy,
            constant_value=constant_value,
            trim_whitespace=trim_whitespace,
            drop_columns=selected_columns,
        )

        
        options = {
            "remove_duplicates": remove_duplicates,
            "missing_strategy": missing_strategy,
            "constant_value": constant_value,
            "trim_whitespace": trim_whitespace,
            "drop_columns": selected_columns,
        }

        job, cleaned_contents = save_cleaning_job(
            db=db,
            dataset=dataset,
            user_id=current_user.id,
            cleaned_df=cleaned_df,
            summary=summary,
            options=options,
        )


        return StreamingResponse(
            iter([cleaned_contents]),
            media_type="text/csv",
            headers={
                "Content-Disposition":
                    'attachment; filename="datacheck_cleaned.csv"'
            }
        )

    except HTTPException:
        db.rollback()
        raise

    except ValueError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Cleaning download failed. Check the uploaded file and options."
        )

    except Exception:
        db.rollback()
        logger.exception(
            "Failed to clean and download uploaded dataset for user ID: %s",
            current_user.id,
        )
        raise HTTPException(
            status_code=502,
            detail="Could not process the cleaning download.",
        )


@app.get("/datasets/{dataset_id}/cleaning-history")
def get_cleaning_history(
    dataset_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Verify that this dataset belongs to the logged-in user.
    dataset = (
        db.query(Dataset)
        .filter(
            Dataset.id == dataset_id,
            Dataset.user_id == current_user.id,
        )
        .first()
    )

    if not dataset:
        raise HTTPException(
            status_code=404,
            detail="Dataset not found.",
        )

    jobs = (
        db.query(CleaningJob)
        .filter(CleaningJob.dataset_id == dataset.id)
        .order_by(CleaningJob.created_at.desc())
        .all()
    )

    return {
        "dataset_id": dataset.id,
        "filename": dataset.filename,
        "total_jobs": len(jobs),
        "history": [
            {
                "id": job.id,
                "rows_before": job.rows_before,
                "rows_after": job.rows_after,
                "operations": (job.operations or {}).get("options", {}),
                "summary": (job.operations or {}).get("summary", {}),
                "created_at": (
                    job.created_at.isoformat()
                    if job.created_at else None
                ),
                "download_available": bool(job.output_storage_key),
            }
            for job in jobs
        ],
    }


@app.get("/cleaning-jobs/{job_id}/download")
def download_cleaning_job(
    job_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = (
        db.query(CleaningJob)
        .join(Dataset, CleaningJob.dataset_id == Dataset.id)
        .filter(
            CleaningJob.id == job_id,
            Dataset.user_id == current_user.id,
        )
        .first()
    )

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Cleaning job not found.",
        )

    if not job.output_storage_key:
        raise HTTPException(
            status_code=404,
            detail="This cleaning job has no saved output file.",
        )

    try:
        file_body, _ = download_file(job.output_storage_key)

        safe_filename = f"datacheck_cleaned_{job.id}.csv"

        def file_iterator():
            try:
                for chunk in file_body.iter_chunks(
                    chunk_size=1024 * 1024
                ):
                    if chunk:
                        yield chunk
            finally:
                file_body.close()

        return StreamingResponse(
            file_iterator(),
            media_type="text/csv",
            headers={
                "Content-Disposition":
                    f'attachment; filename="{safe_filename}"'
            },
        )

    except Exception:
        logger.exception(
            "Failed to download cleaning job ID: %s",
            job_id,
        )
        raise HTTPException(
            status_code=502,
            detail="Could not retrieve the cleaned file from storage.",
        )


@app.get("/datasets")
def get_datasets(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    datasets = (
        db.query(Dataset)
        .filter(Dataset.user_id == current_user.id)
        .order_by(Dataset.created_at.desc())
        .all()
    )

    return [
        {
            "id": dataset.id,
            "filename": dataset.filename,
            "file_format": dataset.file_format,
            "file_size_bytes": dataset.file_size_bytes,
            "row_count": dataset.row_count,
            "column_count": dataset.column_count,
            "created_at": dataset.created_at.isoformat()
            if dataset.created_at else None,
        }
        for dataset in datasets
    ]



@app.get("/datasets/{dataset_id}")
def get_dataset(
    dataset_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id,
        Dataset.user_id == current_user.id,
    ).first()

    if not dataset:
        raise HTTPException(
            status_code=404,
            detail="Dataset not found."
        )

    return {
        "id": dataset.id,
        "filename": dataset.filename,
        "file_format": dataset.file_format,
        "file_size_bytes": dataset.file_size_bytes,
        "row_count": dataset.row_count,
        "column_count": dataset.column_count,
        "created_at": dataset.created_at.isoformat()
        if dataset.created_at else None,
    }


@app.get("/datasets/{dataset_id}/download")
def download_dataset(
    dataset_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id,
        Dataset.user_id == current_user.id,
    ).first()

    if not dataset:
        raise HTTPException(
            status_code=404,
            detail="Dataset not found."
        )

    if not dataset.storage_key:
        raise HTTPException(
            status_code=404,
            detail="Original file is not available."
        )

    try:
        file_body, content_type = download_file(dataset.storage_key)

        safe_filename = re.sub(
            r"[^A-Za-z0-9._-]",
            "_",
            dataset.filename,
        )

        def file_iterator():
            try:
                for chunk in file_body.iter_chunks(
                    chunk_size=1024 * 1024
                ):
                    if chunk:
                        yield chunk
            finally:
                file_body.close()

        return StreamingResponse(
            file_iterator(),
            media_type=content_type or "application/octet-stream",
            headers={
                "Content-Disposition":
                    f'attachment; filename="{safe_filename}"'
            },
        )

    except Exception:
        logger.exception(
            "Failed to download original dataset ID: %s",
            dataset_id,
        )
        raise HTTPException(
            status_code=502,
            detail="Could not retrieve the original dataset."
        )


@app.get("/datasets/{dataset_id}/report")
def get_dataset_report(
    dataset_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id,
        Dataset.user_id == current_user.id,
    ).first()

    if not dataset:
        raise HTTPException(
            status_code=404,
            detail="Dataset not found."
        )

    report = (
        db.query(AnalysisReport)
        .filter(AnalysisReport.dataset_id == dataset.id)
        .order_by(AnalysisReport.created_at.desc())
        .first()
    )

    if not report:
        raise HTTPException(
            status_code=404,
            detail="Analysis report not found."
        )

    return {
        "dataset_id": dataset.id,
        "filename": dataset.filename,
        "report": report.report_data,
    }


@app.get("/reports")
def get_reports(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    reports = (
        db.query(AnalysisReport, Dataset)
        .join(Dataset, AnalysisReport.dataset_id == Dataset.id)
        .filter(Dataset.user_id == current_user.id)
        .order_by(AnalysisReport.created_at.desc())
        .all()
    )

    results = []

    for report, dataset in reports:
        data = report.report_data or {}

        rows = data.get("total_rows", 0) or 0
        columns = data.get("total_columns", 0) or 0
        cells = rows * columns

        if cells <= 0:
            quality_score = 100
        else:
            missing_ratio = (
                (data.get("total_missing_values", 0) or 0) / cells
            )
            duplicate_ratio = (
                (data.get("duplicate_rows", 0) or 0) / rows
                if rows > 0 else 0
            )

            penalty = missing_ratio * 55 + duplicate_ratio * 35
            quality_score = max(
                0,
                min(100, round(100 - penalty * 100))
            )

        results.append({
            "id": report.id,
            "dataset_id": dataset.id,
            "filename": dataset.filename,
            "file_format": dataset.file_format,
            "created_at": (
                report.created_at.isoformat()
                if report.created_at else None
            ),
            "total_rows": rows,
            "total_columns": columns,
            "total_missing_values": data.get(
                "total_missing_values", 0
            ),
            "duplicate_rows": data.get("duplicate_rows", 0),
            "quality_score": quality_score,
        })

    return results


@app.get("/reports/{report_id}/download")
def download_report_pdf(
    report_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = (
        db.query(AnalysisReport, Dataset)
        .join(Dataset, AnalysisReport.dataset_id == Dataset.id)
        .filter(
            AnalysisReport.id == report_id,
            Dataset.user_id == current_user.id,
        )
        .first()
    )

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Report not found."
        )

    analysis, dataset = result
    data = analysis.report_data or {}

    rows = data.get("total_rows", 0) or 0
    columns = data.get("total_columns", 0) or 0
    cells = rows * columns

    if cells <= 0:
        quality_score = 100
    else:
        missing_ratio = (
            (data.get("total_missing_values", 0) or 0) / cells
        )
        duplicate_ratio = (
            (data.get("duplicate_rows", 0) or 0) / rows
            if rows else 0
        )
        penalty = missing_ratio * 55 + duplicate_ratio * 35
        quality_score = max(0, min(100, round(100 - penalty * 100)))

    buffer = BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
    )

    styles = getSampleStyleSheet()
    story = []

    story.append(Paragraph("DataCheck Quality Report", styles["Title"]))
    story.append(Spacer(1, 8))

    story.append(Paragraph(
        f"<b>Dataset:</b> {escape(dataset.filename)}",
        styles["Normal"],
    ))
    story.append(Paragraph(
        f"<b>Format:</b> {escape(dataset.file_format.upper())}",
        styles["Normal"],
    ))
    story.append(Paragraph(
        f"<b>Report date:</b> {analysis.created_at.strftime('%d %B %Y, %H:%M') if analysis.created_at else 'N/A'}",
        styles["Normal"],
    ))

    story.append(Spacer(1, 18))
    story.append(Paragraph("Quality Summary", styles["Heading2"]))

    summary_data = [
        ["Metric", "Result"],
        ["Quality score", f"{quality_score}/100"],
        ["Total rows", f"{rows:,}"],
        ["Total columns", f"{columns:,}"],
        ["Missing values", f"{data.get('total_missing_values', 0):,}"],
        ["Duplicate rows", f"{data.get('duplicate_rows', 0):,}"],
    ]

    summary_table = Table(summary_data, colWidths=[75 * mm, 75 * mm])
    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#172554")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#F1F5F9")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("PADDING", (0, 0), (-1, -1), 8),
    ]))

    story.append(summary_table)
    story.append(Spacer(1, 20))

    story.append(Paragraph("Column Profile", styles["Heading2"]))
    story.append(Spacer(1, 8))

    column_data = [["Column", "Data type", "Missing", "Unique values"]]

    for column in data.get("columns", []):
        column_data.append([
            str(column.get("name", "")),
            str(column.get("data_type", "")),
            str(column.get("missing_count", 0)),
            str(column.get("unique_values", 0)),
        ])

    if len(column_data) == 1:
        column_data.append(["No column information available", "", "", ""])

    profile_table = Table(
        column_data,
        colWidths=[65 * mm, 35 * mm, 25 * mm, 35 * mm],
        repeatRows=1,
    )

    profile_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0F766E")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#F8FAFC")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("PADDING", (0, 0), (-1, -1), 6),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
    ]))

    story.append(profile_table)

    document.build(story)
    buffer.seek(0)

    safe_filename = re.sub(
        r"[^A-Za-z0-9_-]",
        "_",
        dataset.filename.rsplit(".", 1)[0],
    )

    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition":
                f'attachment; filename="DataCheck_{safe_filename}_report.pdf"'
        },
    )


@app.delete("/datasets/{dataset_id}")
def delete_dataset(
    dataset_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id,
        Dataset.user_id == current_user.id,
    ).first()

    if not dataset:
        raise HTTPException(
            status_code=404,
            detail="Dataset not found."
        )

    # Collect all associated R2 files before deleting DB records.
    storage_keys = []

    if dataset.storage_key:
        storage_keys.append(dataset.storage_key)

    cleaning_jobs = (
        db.query(CleaningJob)
        .filter(CleaningJob.dataset_id == dataset.id)
        .all()
    )

    for job in cleaning_jobs:
        if job.output_storage_key:
            storage_keys.append(job.output_storage_key)

    # Delete database records first.
    try:
        db.delete(dataset)
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not delete the dataset record."
        )

    # Clean up R2 files after successful database deletion.
    for storage_key in storage_keys:
        try:
            delete_file(storage_key)
        except Exception:
            logger.exception(
                "Could not delete R2 object: %s",
                storage_key,
            )

    return {
        "message": "Dataset and associated files deleted successfully.",
        "dataset_id": dataset_id,
    }
    
    
    
@app.get("/dashboard/stats")
def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    datasets = (
        db.query(Dataset)
        .filter(Dataset.user_id == current_user.id)
        .order_by(Dataset.created_at.desc())
        .all()
    )

    dataset_ids = [dataset.id for dataset in datasets]

    if not dataset_ids:
        return {
            "total_datasets": 0,
            "rows_analysed": 0,
            "issues_detected": 0,
            "issues_fixed": 0,
            "quality_trend": [],
            "issues_breakdown": [],
            "cleaning_activity": [],
            "upload_activity": [],
        }

    reports = (
        db.query(AnalysisReport)
        .join(Dataset, AnalysisReport.dataset_id == Dataset.id)
        .filter(Dataset.user_id == current_user.id)
        .order_by(AnalysisReport.created_at.asc())
        .all()
    )

    # Keep the latest report for each dataset.
    latest_reports = {}

    for report in reports:
        latest_reports[report.dataset_id] = report

    # Workspace-wide detected issues.
    missing_total = 0
    duplicate_total = 0

    for report in latest_reports.values():
        data = report.report_data or {}
        missing_total += data.get("total_missing_values", 0) or 0
        duplicate_total += data.get("duplicate_rows", 0) or 0

    # Quality trend across the latest 10 analyses.
    quality_trend = []

    for report in reports[-10:]:
        data = report.report_data or {}
        rows = data.get("total_rows", 0) or 0
        columns = data.get("total_columns", 0) or 0
        cells = rows * columns

        if cells <= 0:
            score = 100
        else:
            missing_ratio = (
                (data.get("total_missing_values", 0) or 0) / cells
            )
            duplicate_ratio = (
                (data.get("duplicate_rows", 0) or 0) / rows
                if rows > 0 else 0
            )

            penalty = missing_ratio * 55 + duplicate_ratio * 35
            score = max(0, min(100, round(100 - penalty * 100)))

        quality_trend.append({
            "date": report.created_at.strftime("%b %d"),
            "score": score,
        })

    # Cleaning activity and total issues fixed.
    cleaning_jobs = (
        db.query(CleaningJob)
        .join(Dataset, CleaningJob.dataset_id == Dataset.id)
        .filter(Dataset.user_id == current_user.id)
        .order_by(CleaningJob.created_at.asc())
        .all()
    )

    issues_fixed = 0
    cleaning_by_date = {}

    for job in cleaning_jobs:
        operations = job.operations or {}
        summary = operations.get("summary", {})

        duplicates_removed = max(
            0,
            (summary.get("duplicates_before", 0) or 0)
            - (summary.get("duplicates_after", 0) or 0),
        )

        missing_resolved = (
            summary.get("missing_values_resolved", 0) or 0
        )

        whitespace_changes = sum(
            item.get("cells_changed", 0) or 0
            for item in summary.get("cleaning_log", [])
            if item.get("operation") == "trim_whitespace"
        )

        fixed = (
            missing_resolved
            + duplicates_removed
            + whitespace_changes
        )

        issues_fixed += fixed

        day = job.created_at.strftime("%b %d")
        if day not in cleaning_by_date:
            cleaning_by_date[day] = {
                "date": day,
                "jobs": 0,
                "issues_fixed": 0,
            }

        cleaning_by_date[day]["jobs"] += 1
        cleaning_by_date[day]["issues_fixed"] += fixed

    # Upload activity.
    uploads_by_date = {}

    for dataset in datasets:
        day = dataset.created_at.strftime("%b %d")

        if day not in uploads_by_date:
            uploads_by_date[day] = {
                "date": day,
                "uploads": 0,
            }

        uploads_by_date[day]["uploads"] += 1

    return {
        "total_datasets": len(datasets),
        "rows_analysed": sum(
            dataset.row_count or 0 for dataset in datasets
        ),
        "issues_detected": missing_total + duplicate_total,
        "issues_fixed": issues_fixed,
        "quality_trend": quality_trend,
        "issues_breakdown": [
            {"name": "Missing values", "value": missing_total},
            {"name": "Duplicate rows", "value": duplicate_total},
        ],
        "cleaning_activity": list(cleaning_by_date.values())[-7:],
        "upload_activity": list(uploads_by_date.values())[-7:],
    }


@app.get("/usage")
def get_usage(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user = (
        db.query(User)
        .filter(User.id == current_user.id)
        .first()
    )

    if not user or not user.is_active:
        raise HTTPException(
            status_code=401,
            detail="Your account is unavailable."
        )

    plan = user.plan

    if not plan or not plan.is_active:
        raise HTTPException(
            status_code=403,
            detail="Your account does not have an active plan."
        )

    # Current dataset count.
    datasets_used = (
        db.query(Dataset)
        .filter(Dataset.user_id == user.id)
        .count()
    )

    # Total original-file storage currently used.
    storage_used = (
        db.query(func.coalesce(func.sum(Dataset.file_size_bytes), 0))
        .filter(Dataset.user_id == user.id)
        .scalar()
        or 0
    )

    # Rolling analysis period.
    now = datetime.now(timezone.utc)
    period_start = now - timedelta(days=plan.analysis_period_days)

    usage_query = db.query(AnalysisUsage).filter(
        AnalysisUsage.user_id == user.id,
        AnalysisUsage.created_at >= period_start,
    )

    analyses_used = usage_query.count()

    # The oldest current usage event is the next one to expire.
    oldest_usage = (
        db.query(func.min(AnalysisUsage.created_at))
        .filter(
            AnalysisUsage.user_id == user.id,
            AnalysisUsage.created_at >= period_start,
        )
        .scalar()
    )

    next_analysis_reset_at = (
        oldest_usage + timedelta(days=plan.analysis_period_days)
        if oldest_usage else None
    )

    return {
        "plan": {
            "name": plan.name,
            "code": plan.code,
        },
        "datasets": {
            "used": datasets_used,
            "limit": plan.max_datasets,
            "remaining": max(0, plan.max_datasets - datasets_used),
        },
        "analyses": {
            "used": analyses_used,
            "limit": plan.max_analyses_per_period,
            "remaining": max(
                0,
                plan.max_analyses_per_period - analyses_used,
            ),
            "period_days": plan.analysis_period_days,
            "next_reset_at": (
                next_analysis_reset_at.isoformat()
                if next_analysis_reset_at else None
            ),
        },
        "storage": {
            "used_bytes": storage_used,
            "limit_bytes": plan.max_storage_bytes,
            "remaining_bytes": max(
                0,
                plan.max_storage_bytes - storage_used,
            ),
        },
        "max_file_size_bytes": plan.max_file_size_bytes,
    }
