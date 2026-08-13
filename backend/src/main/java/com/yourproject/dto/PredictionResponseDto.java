package com.yourproject.dto;

public class PredictionResponseDto {

    private String priority;
    private Double score;
    private Double confidence;

    public PredictionResponseDto() {}

    public PredictionResponseDto(String priority, Double score, Double confidence) {
        this.priority = priority;
        this.score = score;
        this.confidence = confidence;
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
}
