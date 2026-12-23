# DataCheck

**A data quality and cleaning platform for CSV and Excel datasets.**

DataCheck helps users inspect datasets, identify data-quality issues, clean their data, and generate reports through a web-based workspace.

🌐 **Live Demo:** https://datacheck-ochre.vercel.app/login  
📡 **Backend API:** https://datacheck-api-9jpv.onrender.com  
📖 **API Documentation:** https://datacheck-api-9jpv.onrender.com/docs

---

## Overview

Working with raw datasets often involves missing values, duplicate records, inconsistent formatting, and other quality issues.

DataCheck provides a centralized workflow to upload datasets, analyze their quality, apply cleaning operations, and keep track of processed data.

The platform supports CSV and XLSX files and includes user authentication, saved datasets, usage limits, and downloadable reports.

## Features

### Dataset Analysis
- Upload CSV and XLSX files.
- Analyze rows, columns, missing values, and duplicate records.
- Generate column-level profiles and statistical summaries.
- Inspect distributions, outliers, and data relationships.
- View dataset quality reports.

### Data Cleaning
- Remove duplicate records.
- Handle missing values using configurable strategies.
- Trim whitespace from text fields.
- Drop selected columns.
- Preview cleaning operations before downloading results.
- Download cleaned datasets.

### Dataset Management
- Save and manage uploaded datasets.
- Re-analyze previously uploaded datasets.
- Access cleaning history.
- Download stored datasets and cleaning outputs.

### Reports and Dashboard
- Generate downloadable PDF quality reports.
- View dataset and usage statistics.
- Track plan limits and resource usage.

### Authentication and Security
- User registration and login.
- Password hashing and JWT-based authentication.
- Protected API endpoints and dataset ownership checks.
- Password changes and session invalidation.
- Request rate limiting and processing limits.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, JavaScript, Tailwind CSS |
| Backend | Python, FastAPI |
| Data Processing | Pandas, NumPy |
| Database | PostgreSQL (Neon) |
| ORM and Migrations | SQLAlchemy, Alembic |
| File Storage | Cloudflare R2 |
| Authentication | JWT, Argon2 |
| Deployment | Vercel, Render |

## Architecture

DataCheck uses a separated frontend and backend architecture.

1. The Next.js frontend provides the user interface and communicates with the backend API.
2. FastAPI handles authentication, dataset processing, cleaning operations, and report generation.
3. Pandas and NumPy perform data analysis and transformation.
4. PostgreSQL stores user accounts, datasets, analysis reports, cleaning history, and usage information.
5. Cloudflare R2 stores uploaded datasets and generated cleaning outputs.

## Deployment

| Component | Hosting |
|---|---|
| Frontend | Vercel |
| Backend API | Render |
| Database | Neon |
| Object Storage | Cloudflare R2 |

**Note:** The backend currently uses Render's free instance, which may sleep after periods of inactivity. The first request after inactivity can take longer while the service wakes up.

## Local Development

### Prerequisites

- Node.js and npm
- Python 3.13+
- PostgreSQL database
- Cloudflare R2 credentials

### 1. Clone the repository

```bash
git clone https://github.com/FrozenAlgo/Datacheck.git
cd Datacheck
```

### 2. Set up the backend

```powershell
cd backend

py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

Create a `.env` file in the `backend` directory and configure:

```env
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET_KEY=your_secret_key

R2_ACCOUNT_ID=your_account_id
R2_ACCESS_KEY_ID=your_access_key
R2_SECRET_ACCESS_KEY=your_secret_key
R2_BUCKET_NAME=datacheck-files
R2_ENDPOINT_URL=your_r2_endpoint
R2_REGION=auto

CORS_ORIGINS=http://localhost:3000
```

Run database migrations:

```powershell
alembic upgrade head
```

Start the backend:

```powershell
uvicorn app.main:app --reload
```

The API will be available at `http://127.0.0.1:8000`.

API documentation: `http://127.0.0.1:8000/docs`

### 3. Set up the frontend

Open another terminal:

```powershell
cd frontend
npm install
```

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Start the frontend:

```powershell
npm run dev
```

Open `http://localhost:3000`.

## Current Limitations and Future Work

The current analysis engine uses statistical and rule-based methods rather than AI.

Planned improvements include:

- AI-generated dataset insights.
- Natural-language questions about datasets.
- Intelligent cleaning recommendations.
- AI-powered explanations of statistical findings.

See [Development Roadmap](docs/ROADMAP.md) for the planned AI Analyst work.

## Project Status

DataCheck is deployed with its core dataset analysis, cleaning, authentication, storage, and reporting workflows implemented.

Further development will focus on improving the product and introducing AI-assisted analysis.

---

**Built as a full-stack data quality and cleaning platform.**