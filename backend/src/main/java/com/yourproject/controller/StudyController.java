package com.yourproject.controller;

import com.yourproject.dto.*;
import com.yourproject.entity.AuditLog;
import com.yourproject.service.StudyService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/studies")
@CrossOrigin(origins = "*")
public class StudyController {

    private final StudyService studyService;

    public StudyController(StudyService studyService) {
        this.studyService = studyService;
    }

    @PostMapping
    public ResponseEntity<StudySummaryDto> createStudy(@RequestBody CreateStudyRequest request) {
        StudySummaryDto created = studyService.createStudy(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public ResponseEntity<List<StudySummaryDto>> getAllStudies() {
        List<StudySummaryDto> studies = studyService.getAllStudies();
        return ResponseEntity.ok(studies);
    }

    @GetMapping("/{id}")
    public ResponseEntity<StudyDetailDto> getStudyById(@PathVariable Long id) {
        StudyDetailDto study = studyService.getStudyById(id);
        return ResponseEntity.ok(study);
    }

    @PatchMapping("/{id}/priority")
    public ResponseEntity<StudyDetailDto> updateStudyPriority(
            @PathVariable Long id,
            @RequestBody UpdatePriorityRequest request) {
        StudyDetailDto updated = studyService.updateStudyPriority(id, request);
        return ResponseEntity.ok(updated);
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<StudySummaryDto> updateStudyStatus(
            @PathVariable Long id,
            @RequestBody UpdateStatusRequest request) {
        StudySummaryDto updated = studyService.updateStudyStatus(id, request);
        return ResponseEntity.ok(updated);
    }

    /**
     * Decoupled asynchronous analysis trigger. Returns 202 Accepted with study in PROCESSING state.
     */
    @PostMapping("/{id}/analyze")
    public ResponseEntity<StudyDetailDto> analyzeStudy(@PathVariable Long id) {
        StudyDetailDto analyzed = studyService.analyzeStudy(id);
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(analyzed);
    }

    /**
     * Internal callback endpoint called by FastAPI SQS worker once inference completes.
     */
    @PostMapping("/{id}/inference-callback")
    public ResponseEntity<StudyDetailDto> handleInferenceCallback(
            @PathVariable Long id,
            @RequestBody InferenceCallbackRequest request) {
        StudyDetailDto updated = studyService.handleInferenceCallback(id, request);
        return ResponseEntity.ok(updated);
    }

    /**
     * Retrieves binary image frame from AWS HealthImaging for Cornerstone.js viewer.
     */
    @GetMapping("/{id}/frame")
    public ResponseEntity<byte[]> getStudyFrame(@PathVariable Long id) {
        byte[] frameData = studyService.getStudyFrame(id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"study-" + id + "-frame.dcm\"")
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .body(frameData);
    }

    /**
     * Retrieves full audit trail for the study (including VIEW and WRITE events).
     */
    @GetMapping("/{id}/audit-logs")
    public ResponseEntity<List<AuditLog>> getStudyAuditLogs(@PathVariable Long id) {
        List<AuditLog> auditLogs = studyService.getStudyAuditLogs(id);
        return ResponseEntity.ok(auditLogs);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<DeleteResponse> deleteStudy(@PathVariable Long id) {
        DeleteResponse response = studyService.deleteStudy(id);
        return ResponseEntity.ok(response);
    }
}

