package com.yourproject.dto;

import java.util.Map;

public class InferenceCallbackRequest {

    private String priority;
    private Double score;
    private Double confidence;
    private Map<String, Double> findings;
    private String gradcamImage;
    private String imageFrameId;

    public InferenceCallbackRequest() {}

    public InferenceCallbackRequest(String priority, Double score, Double confidence, Map<String, Double> findings, String gradcamImage) {
        this.priority = priority;
        this.score = score;
        this.confidence = confidence;
        this.findings = findings;
        this.gradcamImage = gradcamImage;
    }

    public String getPriority() {
        return priority;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }

    public Double getScore() {
        return score;
    }

    public void setScore(Double score) {
        this.score = score;
    }

    public Double getConfidence() {
        return confidence;
    }

    public void setConfidence(Double confidence) {
        this.confidence = confidence;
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
}
