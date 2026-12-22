
from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    BigInteger,
    Float,
    DateTime,
    ForeignKey,
    JSON,
    func,
)
from sqlalchemy.orm import relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    session_version = Column(
        Integer,
        default=0,
        nullable=False,
        server_default="0",
    )
    is_active = Column(Boolean, default=True, nullable=False)
    plan_id = Column(
        Integer,
        ForeignKey("plans.id"),
        nullable=True,
    )

    plan = relationship("Plan", back_populates="users")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    datasets = relationship(
        "Dataset",
        back_populates="user",
        cascade="all, delete-orphan",
    )


class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    filename = Column(String(255), nullable=False)
    file_format = Column(String(20), nullable=False)
    file_size_bytes = Column(BigInteger, nullable=True)

    # Location of the actual file in object storage.
    storage_key = Column(String(500), nullable=True)

    row_count = Column(BigInteger, nullable=True)
    column_count = Column(Integer, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="datasets")
    analysis_reports = relationship(
        "AnalysisReport",
        back_populates="dataset",
        cascade="all, delete-orphan",
    )
    cleaning_jobs = relationship(
        "CleaningJob",
        back_populates="dataset",
        cascade="all, delete-orphan",
    )


class AnalysisReport(Base):
    __tablename__ = "analysis_reports"

    id = Column(Integer, primary_key=True, index=True)
    dataset_id = Column(
        Integer,
        ForeignKey("datasets.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    quality_score = Column(Float, nullable=True)
    report_data = Column(JSON, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    dataset = relationship("Dataset", back_populates="analysis_reports")


class CleaningJob(Base):
    __tablename__ = "cleaning_jobs"

    id = Column(Integer, primary_key=True, index=True)
    dataset_id = Column(
        Integer,
        ForeignKey("datasets.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    operations = Column(JSON, nullable=False)
    rows_before = Column(BigInteger, nullable=True)
    rows_after = Column(BigInteger, nullable=True)
    output_storage_key = Column(String(500), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    dataset = relationship("Dataset", back_populates="cleaning_jobs")

class Plan(Base):
    __tablename__ = "plans"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, nullable=False)
    name = Column(String(100), nullable=False)

    max_file_size_bytes = Column(BigInteger, nullable=False)
    max_rows = Column(
        BigInteger,
        nullable=False,
        default=1_000_000,
        server_default="1000000",
    )
    max_columns = Column(
        Integer,
        nullable=False,
        default=500,
        server_default="500",
    )
    max_file_size_bytes = Column(BigInteger, nullable=False)

    max_rows = Column(
        BigInteger,
        nullable=False,
        default=1_000_000,
        server_default="1000000",
    )

    max_columns = Column(
        Integer,
        nullable=False,
        default=500,
        server_default="500",
    )

    max_uncompressed_file_size_bytes = Column(
        BigInteger,
        nullable=False,
        default=104857600,
        server_default="104857600",
    )

    max_datasets = Column(Integer, nullable=False)
    max_datasets = Column(Integer, nullable=False)
    max_analyses_per_period = Column(Integer, nullable=False)
    analysis_period_days = Column(Integer, nullable=False)
    max_storage_bytes = Column(BigInteger, nullable=False)

    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    users = relationship("User", back_populates="plan")
    
class AnalysisUsage(Base):
    __tablename__ = "analysis_usage"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Keep usage history even if the dataset is deleted.
    dataset_id = Column(
        Integer,
        ForeignKey("datasets.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )