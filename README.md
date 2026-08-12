# DICOM Early Disease Triage Platform

An enterprise medical imaging platform for managing DICOM study metadata, tracking study processing status, and triaging imaging studies.

## Project Structure

```
DICOM Early Disease Triage/
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/yourproject/   # Controllers, Entities, Services, DTOs
│   │   │   └── resources/              # application.yml & schema.sql
│   │   └── test/
│   ├── build.gradle
│   └── settings.gradle
├── frontend/
│   ├── app/                            # Next.js App Router (/studies, /studies/[id])
│   ├── lib/                            # API client helper layer (lib/api/studies.ts)
│   ├── public/
│   └── package.json
├── .gitignore
└── README.md
```

## Prerequisites

- **Java 21**
- **Gradle**
- **Node.js** (v18+)
- **PostgreSQL** database running on `localhost:5432` with database `imaging_platform`

---

## Quick Start

### 1. Run Backend (Spring Boot)

```bash
cd backend
gradle bootRun
```

The Spring Boot backend will start on **http://localhost:8080**.

### 2. Run Frontend (Next.js)

```bash
cd frontend
npm run dev
```

The Next.js frontend will start on **http://localhost:3000**.

---

## API Endpoints Summary

- `GET /api/studies` - Fetch list of imaging studies
- `GET /api/studies/{id}` - Fetch single study details
- `POST /api/studies` - Create new study metadata (`{ studyUid, modality, bodyPart }`)
- `PATCH /api/studies/{id}/status` - Update processing status (`{ status }`)
- `DELETE /api/studies/{id}` - Delete study
