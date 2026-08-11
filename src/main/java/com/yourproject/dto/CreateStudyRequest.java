package com.yourproject.dto;

public class CreateStudyRequest {

    private String studyUid;
    private String modality;
    private String bodyPart;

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
}
