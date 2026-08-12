package com.yourproject.dto;

public class CreateStudyRequest {

    private String studyUid;
    private String modality;
    private String bodyPart;
    private String status;
    private String priority;
    private Double aiScore;

    public CreateStudyRequest() {}

    public CreateStudyRequest(String studyUid, String modality, String bodyPart) {
        this.studyUid = studyUid;
        this.modality = modality;
        this.bodyPart = bodyPart;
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
