package com.yourproject.service;

import com.yourproject.dto.PredictionResponseDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AiServiceClient {

    private static final Logger log = LoggerFactory.getLogger(AiServiceClient.class);

    private final RestTemplate restTemplate;
    private final String aiServiceUrl;

    public AiServiceClient(@Value("${ai.service.url:http://localhost:8000}") String aiServiceUrl) {
        this.restTemplate = new RestTemplate();
        this.aiServiceUrl = aiServiceUrl.endsWith("/") ? aiServiceUrl.substring(0, aiServiceUrl.length() - 1) : aiServiceUrl;
    }

    /**
     * Calls FastAPI /predict endpoint to obtain AI triage priority, score, and confidence.
     * 
     * @param studyUid The DICOM study UID or ID
     * @return PredictionResponseDto containing priority, score, confidence
     */
    public PredictionResponseDto predict(String studyUid) {
        String url = aiServiceUrl + "/predict";
        log.info("Sending prediction request for studyUid {} to AI service at {}", studyUid, url);

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            // Send sample DICOM payload / image bytes to FastAPI multipart predict endpoint
            byte[] dummyImageData = ("DICOM_STUDY_DATA_" + studyUid).getBytes();
            ByteArrayResource fileResource = new ByteArrayResource(dummyImageData) {
                @Override
                public String getFilename() {
                    return studyUid + ".dcm";
                }
            };

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("file", fileResource);

            HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

            ResponseEntity<PredictionResponseDto> response = restTemplate.exchange(
                    url,
                    HttpMethod.POST,
                    requestEntity,
                    PredictionResponseDto.class
            );

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                log.info("Received prediction from AI service for studyUid {}: priority={}, score={}, confidence={}",
                        studyUid, response.getBody().getPriority(), response.getBody().getScore(), response.getBody().getConfidence());
                return response.getBody();
            } else {
                log.error("AI service returned non-OK status: {}", response.getStatusCode());
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "AI service failed with status: " + response.getStatusCode());
            }
        } catch (ResponseStatusException rse) {
            throw rse;
        } catch (Exception e) {
            log.error("Error communicating with AI prediction service at {}: {}", url, e.getMessage(), e);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Unable to reach AI prediction service at " + url + ": " + e.getMessage());
        }
    }
}
