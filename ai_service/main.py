from fastapi import FastAPI, File, UploadFile, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional
from predictor import predictor

app = FastAPI(
    title="DICOM AI Triage Service",
    description="FastAPI microservice for DICOM image disease triage predictions using PyTorch.",
    version="1.0.0"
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


@app.get("/health")
def health_check():
    return {"status": "UP", "service": "FastAPI AI Triage Engine"}


@app.post("/predict", response_model=PredictionResponse)
@app.post("/api/predict", response_model=PredictionResponse)
async def predict(
    file: Optional[UploadFile] = File(None),
    request: Request = None
) -> PredictionResponse:
    """
    Predict endpoint for DICOM / medical imaging analysis.
    Accepts an uploaded image file or raw image payload and returns AI triage priority, score, and confidence.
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
        confidence=result["confidence"]
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
