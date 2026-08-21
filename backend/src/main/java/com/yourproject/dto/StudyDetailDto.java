package com.yourproject.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.yourproject.entity.Study;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Map;

public class StudyDetailDto {

    private static final ObjectMapper objectMapper = new ObjectMapper();

    private Long id;
    private String studyUid;
    private String modality;
    private String bodyPart;
    private String status;
    private String priority;
    private Double aiScore;
    private Double aiConfidence;
    private Map<String, Double> findings;
    private String gradcamImage;
    private String imageFrameId;
    private String datastoreId;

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
        this.gradcamImage = study.getGradcamImage();
        this.imageFrameId = study.getImageFrameId();
        this.datastoreId = study.getDatastoreId();
        this.createdAt = study.getCreatedAt();

        if (study.getFindingsJson() != null && !study.getFindingsJson().trim().isEmpty()) {
            try {
                this.findings = objectMapper.readValue(study.getFindingsJson(), new TypeReference<Map<String, Double>>() {});
            } catch (Exception e) {
                this.findings = Collections.emptyMap();
            }
        } else {
            this.findings = Collections.emptyMap();
        }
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

    public Map<String, Double> getFindings() {
        return findings;
    }

    public void setFindings(Map<String, Double> findings) {
        this.findings = findings;
    }

    public String getGradcamImage() {
        return gradcamImage;
    }

    public void setGradcamImage(String gradcamImage) {
        this.gradcamImage = gradcamImage;
    }

    public String getImageFrameId() {
        return imageFrameId;
    }

    public void setImageFrameId(String imageFrameId) {
        this.imageFrameId = imageFrameId;
    }

    public String getDatastoreId() {
        return datastoreId;
    }

    public void setDatastoreId(String datastoreId) {
        this.datastoreId = datastoreId;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
