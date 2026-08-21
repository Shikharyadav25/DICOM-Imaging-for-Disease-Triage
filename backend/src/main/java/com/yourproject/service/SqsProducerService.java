package com.yourproject.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.yourproject.entity.Study;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.services.sqs.SqsClient;
import software.amazon.awssdk.services.sqs.model.SendMessageRequest;
import software.amazon.awssdk.services.sqs.model.SendMessageResponse;

import java.util.HashMap;
import java.util.Map;

@Service
public class SqsProducerService {

    private static final Logger log = LoggerFactory.getLogger(SqsProducerService.class);
    private final ObjectMapper objectMapper = new ObjectMapper();

    private final SqsClient sqsClient;

    @Value("${aws.sqs.inference-queue-url:}")
    private String queueUrl;

    @Value("${aws.healthimaging.datastore-id:}")
    private String datastoreId;

    @Value("${aws.s3.staging-bucket:}")
    private String stagingBucket;

    public SqsProducerService(@Autowired(required = false) SqsClient sqsClient) {
        this.sqsClient = sqsClient;
    }

    /**
     * Enqueues a study inference job to SQS_INFERENCE_QUEUE_URL for asynchronous processing.
     *
     * @param study The study entity to be analyzed
     * @return true if enqueued successfully or queued in simulation mode
     */
    public boolean enqueueInferenceJob(Study study) {
        try {
            Map<String, Object> payload = new HashMap<>();
            payload.put("studyId", study.getId());
            payload.put("studyUid", study.getStudyUid());
            payload.put("modality", study.getModality());
            payload.put("bodyPart", study.getBodyPart());
            payload.put("datastoreId", study.getDatastoreId() != null ? study.getDatastoreId() : datastoreId);
            payload.put("imageFrameId", study.getImageFrameId());
            payload.put("stagingBucket", stagingBucket);
            payload.put("timestamp", System.currentTimeMillis());

            String messageBody = objectMapper.writeValueAsString(payload);

            if (sqsClient != null && queueUrl != null && !queueUrl.trim().isEmpty() && !queueUrl.contains("example")) {
                SendMessageRequest sendMsgRequest = SendMessageRequest.builder()
                        .queueUrl(queueUrl)
                        .messageBody(messageBody)
                        .build();

                SendMessageResponse response = sqsClient.sendMessage(sendMsgRequest);
                log.info("Successfully enqueued inference job for studyId {} to SQS. MessageId: {}", study.getId(), response.messageId());
                return true;
            } else {
                log.info("SQS queueUrl not configured or running in local mode. Simulated enqueue for studyId {}: {}", study.getId(), messageBody);
                return true;
            }
        } catch (Exception e) {
            log.error("Failed to enqueue inference job for studyId {}: {}", study.getId(), e.getMessage(), e);
            return false;
        }
    }
}
