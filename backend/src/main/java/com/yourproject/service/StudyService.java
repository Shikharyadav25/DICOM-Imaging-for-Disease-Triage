package com.yourproject.service;

import com.yourproject.dto.*;
import com.yourproject.entity.AuditLog;
import com.yourproject.entity.Study;
import com.yourproject.repository.AuditLogRepository;
import com.yourproject.repository.StudyRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class StudyService {

    private final StudyRepository studyRepository;
    private final AuditLogRepository auditLogRepository;
    private final AiServiceClient aiServiceClient;

    private static final List<String> VALID_STATUSES = Arrays.asList(
            "UPLOADED", "PROCESSING", "ANALYZED", "FAILED"
    );

    public StudyService(StudyRepository studyRepository, AuditLogRepository auditLogRepository, AiServiceClient aiServiceClient) {
        this.studyRepository = studyRepository;
        this.auditLogRepository = auditLogRepository;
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
        study.setPriority(request.getPriority() != null && !request.getPriority().trim().isEmpty() ? request.getPriority().toUpperCase() : "ROUTINE");
        if (request.getAiScore() != null) {
            study.setAiScore(request.getAiScore());
        }

        Study savedStudy = studyRepository.save(study);

        // Audit Log entry creation
        auditLogRepository.save(new AuditLog(null, savedStudy.getId(), "CREATE_STUDY", "127.0.0.1"));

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

        // Audit Log entry creation
        auditLogRepository.save(new AuditLog(null, study.getId(), "GET_STUDY", "127.0.0.1"));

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
        auditLogRepository.save(new AuditLog(null, updatedStudy.getId(), "UPDATE_STATUS", "127.0.0.1"));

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
        auditLogRepository.save(new AuditLog(null, updatedStudy.getId(), "UPDATE_PRIORITY", "127.0.0.1"));

        return new StudyDetailDto(updatedStudy);
    }

    @Transactional
    public StudyDetailDto analyzeStudy(Long id) {
        Study study = studyRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Study not found with id: " + id));

        // Send study image data to AI service
        PredictionResponseDto prediction = aiServiceClient.predict(study.getStudyUid());

        // Update score, confidence, priority, and status
        if (prediction.getPriority() != null) {
            study.setPriority(prediction.getPriority().toUpperCase());
        }
        if (prediction.getScore() != null) {
            study.setAiScore(prediction.getScore());
        }
        if (prediction.getConfidence() != null) {
            study.setAiConfidence(prediction.getConfidence());
        }
        study.setStatus("ANALYZED");

        Study updatedStudy = studyRepository.save(study);

        // Audit Log entry creation
        auditLogRepository.save(new AuditLog(null, updatedStudy.getId(), "ANALYZE_STUDY", "127.0.0.1"));

        return new StudyDetailDto(updatedStudy);
    }

    @Transactional
    public DeleteResponse deleteStudy(Long id) {
        Study study = studyRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Study not found with id: " + id));

        studyRepository.delete(study);

        // Audit Log entry creation
        auditLogRepository.save(new AuditLog(null, id, "DELETE_STUDY", "127.0.0.1"));

        return new DeleteResponse("Study deleted successfully");
    }
}
