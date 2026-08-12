package com.yourproject.dto;

public class UpdatePriorityRequest {

    private String priority;

    public UpdatePriorityRequest() {}

    public UpdatePriorityRequest(String priority) {
        this.priority = priority;
    }

    public String getPriority() {
        return priority;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }
}
