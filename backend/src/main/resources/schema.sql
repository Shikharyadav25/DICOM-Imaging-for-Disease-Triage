CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    cognito_sub VARCHAR(255) UNIQUE,
    role VARCHAR(30) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS studies (
    id BIGSERIAL PRIMARY KEY,
    study_uid VARCHAR(255) UNIQUE NOT NULL,
    modality VARCHAR(30) NOT NULL,
    body_part VARCHAR(100),
    status VARCHAR(30) NOT NULL,
    priority VARCHAR(30) NOT NULL,
    ai_score DOUBLE PRECISION,
    ai_confidence DOUBLE PRECISION,
    findings_json TEXT,
    gradcam_image TEXT,
    image_frame_id VARCHAR(255),
    datastore_id VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    study_id BIGINT REFERENCES studies(id) ON DELETE SET NULL,
    action VARCHAR(50) NOT NULL,
    resource_type VARCHAR(50) NOT NULL DEFAULT 'STUDY',
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ip_address VARCHAR(45)
);
