package com.yourproject.dto;

import com.yourproject.entity.Study;

public class StudySummaryDto {

    private Long id;
    private String studyUid;
    private String modality;
    private String bodyPart;
    private String status;
    private String priority;
    private Double aiScore;

    public StudySummaryDto() {}

    public StudySummaryDto(Study study) {
        this.id = study.getId();
        this.studyUid = study.getStudyUid();
        this.modality = study.getModality();
        this.bodyPart = study.getBodyPart();
        this.status = study.getStatus();
        this.priority = study.getPriority();
        this.aiScore = study.getAiScore();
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
}
