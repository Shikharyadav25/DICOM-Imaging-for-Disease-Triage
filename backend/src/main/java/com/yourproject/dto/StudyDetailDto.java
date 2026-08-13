package com.yourproject.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.yourproject.entity.Study;
import java.time.LocalDateTime;

public class StudyDetailDto {

    private Long id;
    private String studyUid;
    private String modality;
    private String bodyPart;
    private String status;
    private String priority;
    private Double aiScore;
    private Double aiConfidence;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;

    public StudyDetailDto() {}

    public StudyDetailDto(Study study) {
        this.id = study.getId();
        this.studyUid = study.getStudyUid();
        this.modality = study.getModality();
        this.bodyPart = study.getBodyPart();
        this.status = study.getStatus();
        this.priority = study.getPriority();
        this.aiScore = study.getAiScore();
        this.aiConfidence = study.getAiConfidence();
        this.createdAt = study.getCreatedAt();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getStudyUid() {
        return studyUid;
    }

    public void setStudyUid(String studyUid) {
        this.studyUid = studyUid;
    }

    public String getModality() {
        return modality;
    }

    public void setModality(String modality) {
        this.modality = modality;
    }

    public String getBodyPart() {
        return bodyPart;
    }

    public void setBodyPart(String bodyPart) {
        this.bodyPart = bodyPart;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getPriority() {
        return priority;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }

    public Double getAiScore() {
        return aiScore;
    }

    public void setAiScore(Double aiScore) {
        this.aiScore = aiScore;
    }

    public Double getAiConfidence() {
        return aiConfidence;
    }

    public void setAiConfidence(Double aiConfidence) {
        this.aiConfidence = aiConfidence;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
