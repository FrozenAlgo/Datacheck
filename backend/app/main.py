import ast
import json
from fastapi.middleware.cors import CORSMiddleware

import pandas as pd
from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.responses import StreamingResponse
from io import BytesIO, StringIO
from app.cleaner import clean_dataframe

from app.analyzer import generate_report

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
            # Also accept: label, sender
            columns = [
                column.strip()
                for column in value.split(",")
                if column.strip()
            ]

    if not isinstance(columns, list):
        raise ValueError(
            "Enter column names as a list, e.g. [\"label\"]."
        )

    if not all(isinstance(column, str) for column in columns):
        raise ValueError("Every column name must be a string.")

    return columns


app = FastAPI(
    title="DataCheck API",
    description="A data quality and cleaning platform.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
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


@app.post("/analyze")
async def analyze_file(file: UploadFile = File(...)):
    filename = file.filename or ""
    extension = filename.lower().rsplit(".", 1)[-1]

    if extension not in ["csv", "xlsx"]:
        raise HTTPException(
            status_code=400,
            detail="Only CSV and XLSX files are supported."
        )

    try:
        contents = await file.read()

        if extension == "csv":
            df = pd.read_csv(BytesIO(contents))
        else:
            df = pd.read_excel(BytesIO(contents), engine="openpyxl")

        if df.empty:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file contains no data."
            )

        report = generate_report(df)

        return {
            "filename": filename,
            "report": report
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=f"Could not process file: {str(error)}"
        )

def load_dataframe(contents, filename):
    extension = filename.lower().rsplit(".", 1)[-1]

    if extension == "csv":
        return pd.read_csv(BytesIO(contents))

    if extension == "xlsx":
        return pd.read_excel(
            BytesIO(contents),
            engine="openpyxl"
        )

    raise HTTPException(
        status_code=400,
        detail="Only CSV and XLSX files are supported."
    )



@app.post("/clean/preview")
async def clean_preview(
    file: UploadFile = File(...),
    remove_duplicates: bool = Form(False),
    missing_strategy: str = Form("none"),
    constant_value: str = Form("Unknown"),
    trim_whitespace: bool = Form(False),
    drop_columns: str = Form("[]"),
):
    try:
        contents = await file.read()
        df = load_dataframe(contents, file.filename or "")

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
        raise HTTPException(status_code=400, detail=str(error))
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Cleaning preview failed. Check the uploaded file and options."
        )


@app.post("/clean/download")
async def clean_download(
    file: UploadFile = File(...),
    remove_duplicates: bool = Form(False),
    missing_strategy: str = Form("none"),
    constant_value: str = Form("Unknown"),
    trim_whitespace: bool = Form(False),
    drop_columns: str = Form("[]"),
):
    try:
        contents = await file.read()
        df = load_dataframe(contents, file.filename or "")

        try:
            selected_columns = parse_drop_columns(drop_columns)
        except ValueError as error:
            raise HTTPException(status_code=400, detail=str(error))

        cleaned_df, _ = clean_dataframe(
            df,
            remove_duplicates=remove_duplicates,
            missing_strategy=missing_strategy,
            constant_value=constant_value,
            trim_whitespace=trim_whitespace,
            drop_columns=selected_columns,
        )

        output = StringIO()
        cleaned_df.to_csv(output, index=False)
        output.seek(0)

        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={
                "Content-Disposition":
                    'attachment; filename="datacheck_cleaned.csv"'
            }
        )

    except HTTPException:
        raise
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Cleaning download failed. Check the uploaded file and options."
        )
