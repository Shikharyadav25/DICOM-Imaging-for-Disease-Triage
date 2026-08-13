package com.yourproject.controller;

import com.yourproject.dto.*;
import com.yourproject.service.StudyService;
import org.springframework.http.HttpStatus;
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

    @PostMapping("/{id}/analyze")
    public ResponseEntity<StudyDetailDto> analyzeStudy(@PathVariable Long id) {
        StudyDetailDto analyzed = studyService.analyzeStudy(id);
        return ResponseEntity.ok(analyzed);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<DeleteResponse> deleteStudy(@PathVariable Long id) {
        DeleteResponse response = studyService.deleteStudy(id);
        return ResponseEntity.ok(response);
    }
}
