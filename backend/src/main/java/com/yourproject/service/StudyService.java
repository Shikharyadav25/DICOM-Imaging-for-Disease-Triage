package com.yourproject.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.yourproject.dto.*;
import com.yourproject.entity.AuditLog;
import com.yourproject.entity.Study;
import com.yourproject.repository.AuditLogRepository;
import com.yourproject.repository.StudyRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class StudyService {

    private static final Logger log = LoggerFactory.getLogger(StudyService.class);
    private final ObjectMapper objectMapper = new ObjectMapper();

    private final StudyRepository studyRepository;
    private final AuditLogRepository auditLogRepository;
    private final SqsProducerService sqsProducerService;
    private final HealthImagingService healthImagingService;
    private final AiServiceClient aiServiceClient;

    private static final List<String> VALID_STATUSES = Arrays.asList(
            "UPLOADED", "PROCESSING", "ANALYZED", "FAILED"
    );

    public StudyService(
            StudyRepository studyRepository,
            AuditLogRepository auditLogRepository,
            SqsProducerService sqsProducerService,
            HealthImagingService healthImagingService,
            AiServiceClient aiServiceClient) {
        this.studyRepository = studyRepository;
        this.auditLogRepository = auditLogRepository;
        this.sqsProducerService = sqsProducerService;
        this.healthImagingService = healthImagingService;
        this.aiServiceClient = aiServiceClient;
    }

    @Transactional
    public StudySummaryDto createStudy(CreateStudyRequest request) {
        if (request.getStudyUid() == null || request.getStudyUid().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "studyUid is required");
        }
        if (request.getModality() == null || request.getModality().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "modality is required");
        }

        Study study = new Study(request.getStudyUid(), request.getModality(), request.getBodyPart());
        study.setStatus(request.getStatus() != null && !request.getStatus().trim().isEmpty() ? request.getStatus().toUpperCase() : "UPLOADED");
        study.setPriority(request.getPriority() != null && !request.getPriority().trim().isEmpty() ? request.getPriority().toUpperCase() : "PENDING");
        if (request.getAiScore() != null) {
            study.setAiScore(request.getAiScore());
        }

        Study savedStudy = studyRepository.save(study);

        // Audit Log entry creation for write action
        auditLogRepository.save(new AuditLog(null, savedStudy.getId(), "CREATE_STUDY", "STUDY", "127.0.0.1"));

        return new StudySummaryDto(savedStudy);
    }

    @Transactional(readOnly = true)
    public List<StudySummaryDto> getAllStudies() {
        return studyRepository.findAll().stream()
                .map(StudySummaryDto::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public StudyDetailDto getStudyById(Long id) {
        Study study = studyRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Study not found with id: " + id));

        // Audit Log entry creation for study VIEW action
        auditLogRepository.save(new AuditLog(null, study.getId(), "VIEW_STUDY", "STUDY", "127.0.0.1"));

        return new StudyDetailDto(study);
    }

    @Transactional
    public StudySummaryDto updateStudyStatus(Long id, UpdateStatusRequest request) {
        if (request.getStatus() == null || !VALID_STATUSES.contains(request.getStatus().toUpperCase())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, 
                    "Invalid status. Allowed values: " + String.join(", ", VALID_STATUSES));
        }

        Study study = studyRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Study not found with id: " + id));

        study.setStatus(request.getStatus().toUpperCase());
        Study updatedStudy = studyRepository.save(study);

        // Audit Log entry creation
        auditLogRepository.save(new AuditLog(null, updatedStudy.getId(), "UPDATE_STATUS", "STUDY", "127.0.0.1"));

        return new StudySummaryDto(updatedStudy);
    }

    @Transactional
    public StudyDetailDto updateStudyPriority(Long id, UpdatePriorityRequest request) {
        if (request.getPriority() == null || request.getPriority().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Priority is required");
        }

        Study study = studyRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Study not found with id: " + id));

        study.setPriority(request.getPriority().toUpperCase());
        Study updatedStudy = studyRepository.save(study);

        // Audit Log entry creation
        auditLogRepository.save(new AuditLog(null, updatedStudy.getId(), "UPDATE_PRIORITY", "STUDY", "127.0.0.1"));

        return new StudyDetailDto(updatedStudy);
    }

    /**
     * Decoupled asynchronous analysis trigger via SQS.
     * Sets study status to PROCESSING and priority to PENDING, then enqueues job to SQS.
     */
    @Transactional
    public StudyDetailDto analyzeStudy(Long id) {
        Study study = studyRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Study not found with id: " + id));

        study.setStatus("PROCESSING");
        study.setPriority("PENDING");
        Study savedStudy = studyRepository.save(study);

        // Enqueue to AWS SQS queue
        boolean enqueued = sqsProducerService.enqueueInferenceJob(savedStudy);
        if (!enqueued) {
            log.warn("SQS enqueue failed for study {}. Attempting fallback direct prediction.", id);
            try {
                PredictionResponseDto fallback = aiServiceClient.predict(savedStudy.getStudyUid());
                if (fallback.getPriority() != null) savedStudy.setPriority(fallback.getPriority().toUpperCase());
                if (fallback.getScore() != null) savedStudy.setAiScore(fallback.getScore());
                if (fallback.getConfidence() != null) savedStudy.setAiConfidence(fallback.getConfidence());
                savedStudy.setStatus("ANALYZED");
                savedStudy = studyRepository.save(savedStudy);
            } catch (Exception e) {
                log.error("Fallback inference failed: {}", e.getMessage());
            }
        }

        // Audit Log entry creation
        auditLogRepository.save(new AuditLog(null, savedStudy.getId(), "QUEUE_INFERENCE", "INFERENCE_JOB", "127.0.0.1"));

        return new StudyDetailDto(savedStudy);
    }

    /**
     * Callback handler receiving asynchronous results from FastAPI SQS inference worker.
     */
    @Transactional
    public StudyDetailDto handleInferenceCallback(Long id, InferenceCallbackRequest request) {
        Study study = studyRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Study not found with id: " + id));

        if (request.getPriority() != null) {
            study.setPriority(request.getPriority().toUpperCase());
        }
        if (request.getScore() != null) {
            study.setAiScore(request.getScore());
        }
        if (request.getConfidence() != null) {
            study.setAiConfidence(request.getConfidence());
        }
        if (request.getGradcamImage() != null) {
            study.setGradcamImage(request.getGradcamImage());
        }
        if (request.getImageFrameId() != null) {
            study.setImageFrameId(request.getImageFrameId());
        }
        if (request.getFindings() != null) {
            try {
                study.setFindingsJson(objectMapper.writeValueAsString(request.getFindings()));
            } catch (Exception e) {
                log.error("Failed to serialize findings: {}", e.getMessage());
            }
        }

        study.setStatus("ANALYZED");
        Study updatedStudy = studyRepository.save(study);

        // Audit Log entry creation
        auditLogRepository.save(new AuditLog(null, updatedStudy.getId(), "COMPLETE_INFERENCE", "INFERENCE_JOB", "127.0.0.1"));

        return new StudyDetailDto(updatedStudy);
    }

    /**
     * Retrieves binary image frame from HealthImaging and logs frame view audit trail.
     */
    @Transactional
    public byte[] getStudyFrame(Long id) {
        Study study = studyRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Study not found with id: " + id));

        byte[] frameBytes = healthImagingService.getImageFrame(
                study.getDatastoreId(),
                study.getStudyUid(),
                study.getImageFrameId() != null ? study.getImageFrameId() : "1"
        );

        // Audit Log entry creation for image frame VIEW action
        auditLogRepository.save(new AuditLog(null, study.getId(), "VIEW_FRAME", "IMAGE_FRAME", "127.0.0.1"));

        return frameBytes;
    }

    @Transactional(readOnly = true)
    public List<AuditLog> getStudyAuditLogs(Long id) {
        return auditLogRepository.findByStudyIdOrderByTimestampDesc(id);
    }

    @Transactional
    public DeleteResponse deleteStudy(Long id) {
        Study study = studyRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Study not found with id: " + id));

        studyRepository.delete(study);

        // Audit Log entry creation
        auditLogRepository.save(new AuditLog(null, id, "DELETE_STUDY", "STUDY", "127.0.0.1"));

        return new DeleteResponse("Study deleted successfully");
    }
}

