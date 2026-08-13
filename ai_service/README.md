# FastAPI AI Service

FastAPI microservice for medical DICOM imaging triage predictions using PyTorch.

## Setup & Running Locally

### 1. Create & Activate Virtual Environment
```bash
cd ai_service
python3 -m venv venv
source venv/bin/activate
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Run FastAPI Service
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
or
```bash
python main.py
```

The service will run on **http://localhost:8000**.

- API Docs: `http://localhost:8000/docs`
- Health Check: `GET http://localhost:8000/health`
- Predict Endpoint: `POST http://localhost:8000/predict`

## Integrating Custom PyTorch Model
To connect your own PyTorch model:
1. Update `TriagePyTorchModel` class in `predictor.py` with your neural network architecture.
2. Place your trained `.pt` or `.pth` weights file in `ai_service/`.
3. Call `predictor.load_weights("path/to/your_model.pt")` in `predictor.py`.
