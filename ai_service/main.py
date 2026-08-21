import logging
from contextlib import asynccontextmanager
from typing import Dict, Optional
from fastapi import FastAPI, File, UploadFile, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from predictor import predictor
from sqs_worker import start_sqs_worker_thread

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Start SQS inference consumer worker thread
    logger.info("FastAPI AI Service starting up. Launching SQS consumer thread...")
    worker_thread = start_sqs_worker_thread()
    yield
    logger.info("FastAPI AI Service shutting down.")


app = FastAPI(
    title="DICOM AI Triage Service",
    description="FastAPI microservice for DenseNet121 multi-label chest X-ray triage with Grad-CAM and SQS.",
    version="2.0.0",
    lifespan=lifespan
)

# Enable CORS for cross-origin integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PredictionResponse(BaseModel):
    priority: str = Field(..., example="HIGH", description="Triage priority level (HIGH, MEDIUM, ROUTINE)")
    score: float = Field(..., example=0.91, description="AI risk prediction score between 0.0 and 1.0")
    confidence: float = Field(..., example=0.91, description="Model confidence score between 0.0 and 1.0")
    findings: Optional[Dict[str, float]] = Field(default=None, description="Multi-label pathology probability scores")
    gradcamImage: Optional[str] = Field(default=None, description="Base64 encoded Grad-CAM saliency map overlay")


@app.get("/health")
def health_check():
    return {"status": "UP", "service": "FastAPI AI DenseNet121 Triage Engine with SQS Decoupling"}


@app.post("/predict", response_model=PredictionResponse)
@app.post("/api/predict", response_model=PredictionResponse)
async def predict(
    file: Optional[UploadFile] = File(None),
    request: Request = None
) -> PredictionResponse:
    """
    Predict endpoint for DICOM / medical imaging analysis.
    Accepts an uploaded image file or raw image payload and returns
    AI triage priority (from deterministic rule layer), multi-label findings, and Grad-CAM overlay.
    """
    image_bytes = None
    if file:
        image_bytes = await file.read()
    elif request:
        image_bytes = await request.body()

    # Perform inference via PyTorch predictor foundation
    result = predictor.predict(image_bytes=image_bytes)

    return PredictionResponse(
        priority=result["priority"],
        score=result["score"],
        confidence=result["confidence"],
        findings=result.get("findings"),
        gradcamImage=result.get("gradcamImage")
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

