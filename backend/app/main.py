
from fastapi.middleware.cors import CORSMiddleware

import pandas as pd
from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.responses import StreamingResponse
from io import BytesIO, StringIO
from app.cleaner import clean_dataframe

from app.analyzer import generate_report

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
    missing_strategy: str = Form("none")
):
    try:
        contents = await file.read()
        df = load_dataframe(contents, file.filename or "")

        cleaned_df, summary = clean_dataframe(
            df,
            remove_duplicates=remove_duplicates,
            missing_strategy=missing_strategy
        )

        preview = (
            cleaned_df.head(10)
            .astype(object)
            .where(pd.notna(cleaned_df.head(10)), None)
            .to_dict(orient="records")
        )

        return {
            "filename": file.filename,
            "summary": summary,
            "preview": preview
        }

    except HTTPException:
        raise
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=f"Cleaning failed: {str(error)}"
        )


@app.post("/clean/download")
async def clean_download(
    file: UploadFile = File(...),
    remove_duplicates: bool = Form(False),
    missing_strategy: str = Form("none")
):
    try:
        contents = await file.read()
        df = load_dataframe(contents, file.filename or "")

        cleaned_df, _ = clean_dataframe(
            df,
            remove_duplicates=remove_duplicates,
            missing_strategy=missing_strategy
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
    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=f"Cleaning failed: {str(error)}"
        )
