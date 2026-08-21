package com.yourproject.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.AnonymousCredentialsProvider;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.AwsCredentialsProvider;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.medicalimaging.MedicalImagingClient;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.sqs.SqsClient;

@Configuration
public class AwsConfig {

    private static final Logger log = LoggerFactory.getLogger(AwsConfig.class);

    @Value("${aws.region:us-east-1}")
    private String awsRegion;

    @Value("${aws.credentials.access-key-id:}")
    private String accessKeyId;

    @Value("${aws.credentials.secret-access-key:}")
    private String secretAccessKey;

    @Bean
    public AwsCredentialsProvider awsCredentialsProvider() {
        if (accessKeyId != null && !accessKeyId.trim().isEmpty() && !accessKeyId.contains("EXAMPLE")
                && secretAccessKey != null && !secretAccessKey.trim().isEmpty() && !secretAccessKey.contains("secret")) {
            log.info("Configuring AWS SDK with provided access key credentials.");
            return StaticCredentialsProvider.create(AwsBasicCredentials.create(accessKeyId.trim(), secretAccessKey.trim()));
        }
        log.info("Using DefaultCredentialsProvider chain for AWS SDK.");
        try {
            return DefaultCredentialsProvider.create();
        } catch (Exception e) {
            log.warn("DefaultCredentialsProvider could not find AWS credentials; falling back to AnonymousCredentialsProvider for local/mock mode.");
            return AnonymousCredentialsProvider.create();
        }
    }

    @Bean
    public Region awsRegion() {
        try {
            return Region.of(awsRegion);
        } catch (Exception e) {
            log.warn("Invalid AWS region '{}'; defaulting to us-east-1", awsRegion);
            return Region.US_EAST_1;
        }
    }

    @Bean
    public SqsClient sqsClient(AwsCredentialsProvider credentialsProvider, Region region) {
        try {
            return SqsClient.builder()
                    .region(region)
                    .credentialsProvider(credentialsProvider)
                    .build();
        } catch (Exception e) {
            log.warn("Failed to initialize standard SqsClient (will use mock if unavailable): {}", e.getMessage());
            return null;
        }
    }

    @Bean
    public MedicalImagingClient medicalImagingClient(AwsCredentialsProvider credentialsProvider, Region region) {
        try {
            return MedicalImagingClient.builder()
                    .region(region)
                    .credentialsProvider(credentialsProvider)
                    .build();
        } catch (Exception e) {
            log.warn("Failed to initialize standard MedicalImagingClient: {}", e.getMessage());
            return null;
        }
    }

    @Bean
    public S3Client s3Client(AwsCredentialsProvider credentialsProvider, Region region) {
        try {
            return S3Client.builder()
                    .region(region)
                    .credentialsProvider(credentialsProvider)
                    .build();
        } catch (Exception e) {
            log.warn("Failed to initialize standard S3Client: {}", e.getMessage());
            return null;
        }
    }
}
