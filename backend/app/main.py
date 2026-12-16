
from fastapi import FastAPI

app = FastAPI(
    title="DataCheck API",
    description="A data quality and cleaning platform.",
    version="0.1.0",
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
