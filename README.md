# DICOM Early Disease Triage Platform

An enterprise medical imaging platform for managing DICOM study metadata, asynchronous AI triage via AWS SQS, DenseNet121 multi-label pathology classification with deterministic rule prioritization, Grad-CAM heatmap explainability, AWS HealthImaging integration, and interactive Cornerstone.js 2D chest X-ray viewing.

![Chest X-Ray AI Analysis Engine & Grad-CAM Heatmap Overlay](docs/images/xray_ai_analysis.jpg)

## Interface Preview

| Chest X-Ray AI Analysis Engine & Grad-CAM | Clinical Triage Dashboard |
| :---: | :---: |
| ![Chest X-Ray AI Analysis Engine](docs/images/xray_ai_analysis.jpg) | ![Clinical Triage Dashboard](docs/images/triage_dashboard.jpg) |
| *Cornerstone.js DICOM Viewer with DenseNet121 pathology classification & Grad-CAM heatmap overlay* | *Real-time study triage table with priority badges, multi-label findings & KPI metrics* |

## Architecture Overview

![System Architecture & Data Flow](docs/images/architecture_flow.jpg)

```
                   +------------------------------------------------------+
                   |                Single EC2 Instance                   |
                   |                                                      |
[Clinician / SPA]  |   +-------------------+      +--------------------+  |
Next.js Frontend   |   |   Spring Boot     | ===> |     PostgreSQL     |  |
(Cornerstone.js)   |   |   Backend (8080)  |      |   Database (5432)  |  |
      |            |   +-------------------+      +--------------------+  |
      |            |             |                           ^            |
      |            |             v (Enqueues Job)            | (Updates)  |
      |            |     [AWS SQS Queue]                     |            |
      |            |             |                           |            |
      |            |             v (Polls)                   |            |
      |            |   +-------------------+                 |            |
      |            |   |   FastAPI + AI    | ----------------+            |
      |            |   | DenseNet121 + CAM |  (Posts Callback)            |
      |            |   +-------------------+                              |
      |            +------------------------------------------------------+
      v
[AWS Cloud Services]
├── Amazon Cognito (User Pool & App Client JWT Auth)
├── Amazon SQS (Decoupled Asynchronous Inference Queue)
├── AWS HealthImaging (GetImageFrame & Data Store)
└── Amazon S3 (Staging Bucket for incoming DICOM ingest)
```

## Project Structure

```
DICOM Early Disease Triage/
├── backend/
│   ├── src/
│   │   ├── main/java/com/yourproject/
│   │   │   ├── config/             # SecurityConfig (Cognito OAuth2), AwsConfig
│   │   │   ├── controller/         # StudyController, HealthController
│   │   │   ├── dto/                # StudyDetailDto, InferenceCallbackRequest, etc.
│   │   │   ├── entity/             # Study, User, AuditLog
│   │   │   ├── repository/         # StudyRepository, UserRepository, AuditLogRepository
│   │   │   └── service/            # StudyService, SqsProducerService, HealthImagingService
│   │   └── resources/              # application.yml & schema.sql
│   ├── Dockerfile
│   └── build.gradle
├── ai_service/
│   ├── main.py                     # FastAPI server with SQS worker startup
│   ├── predictor.py                # DenseNet121, Deterministic Rule Layer, Grad-CAM
│   ├── sqs_worker.py               # Asynchronous SQS consumer polling loop
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── app/
│   │   ├── components/
│   │   │   ├── CornerstoneViewer.tsx # Interactive 2D chest X-ray canvas (WW/WL, Zoom, CAM)
│   │   │   └── Navbar.tsx            # Navigation & Cognito Auth state
│   │   ├── studies/
│   │   │   ├── page.tsx              # Studies management table & summary metrics
│   │   │   └── [id]/page.tsx         # Detailed viewer, multi-label findings, CAM, audit log
│   │   └── login/page.tsx            # AWS Cognito authentication
│   ├── lib/api/studies.ts            # Client API layer
│   └── Dockerfile
├── docker-compose.yml              # Single-host EC2 deployment
├── .env.example                    # Pre-provisioned AWS & DB environment variables
└── README.md
```

## Environment Variables

All AWS resources must be provisioned manually in AWS Console before starting the application. Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

| Variable | Description | Origin |
|---|---|---|
| `AWS_REGION` | AWS Region (e.g. `us-east-1`) | AWS Console |
| `HEALTHIMAGING_DATASTORE_ID` | HealthImaging Data Store ID | AWS HealthImaging |
| `S3_STAGING_BUCKET_NAME` | Staging Bucket Name | Amazon S3 |
| `COGNITO_USER_POOL_ID` | User Pool ID for Authentication | Amazon Cognito |
| `COGNITO_APP_CLIENT_ID` | App Client ID | Amazon Cognito |
| `SQS_INFERENCE_QUEUE_URL` | Decoupled Inference Queue URL | Amazon SQS |
| `AWS_ACCESS_KEY_ID` | IAM User Access Key | AWS IAM Credentials |
| `AWS_SECRET_ACCESS_KEY` | IAM User Secret Key | AWS IAM Credentials |

## Quick Start

### Option A: Run with Docker Compose (Recommended for EC2)

```bash
docker-compose up --build
```

- **Frontend**: `http://localhost:3000`
- **Backend API**: `http://localhost:8080`
- **AI Service**: `http://localhost:8000`

### Option B: Run Locally for Development

#### 1. Start AI Inference Microservice (FastAPI)
```bash
cd ai_service
source venv/bin/activate
pip install -r requirements.txt
python main.py
```

#### 2. Start Spring Boot Backend
```bash
cd backend
gradle bootRun
```

#### 3. Start Next.js Frontend
```bash
cd frontend
npm run dev
```

## API Endpoints Summary

- `GET /api/studies` - Fetch list of imaging studies
- `GET /api/studies/{id}` - Fetch single study details (logs `VIEW_STUDY` audit event)
- `GET /api/studies/{id}/frame` - Retrieve binary DICOM frame from AWS HealthImaging (logs `VIEW_FRAME` audit event)
- `GET /api/studies/{id}/audit-logs` - Retrieve study audit trail (views, updates, inferences)
- `POST /api/studies` - Create new study metadata (`{ studyUid, modality, bodyPart }`)
- `POST /api/studies/{id}/analyze` - Asynchronously dispatch inference job to AWS SQS queue
- `POST /api/studies/{id}/inference-callback` - AI worker callback endpoint with DenseNet121 findings and Grad-CAM
- `PATCH /api/studies/{id}/status` - Update processing status (`{ status }`)
- `PATCH /api/studies/{id}/priority` - Update triage priority (`{ priority }`)
- `DELETE /api/studies/{id}` - Delete study
