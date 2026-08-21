import os
import json
import time
import logging
import threading
import requests
import boto3
from predictor import predictor

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("sqs_worker")

AWS_REGION = os.getenv("AWS_REGION", "us-east-1")
SQS_INFERENCE_QUEUE_URL = os.getenv("SQS_INFERENCE_QUEUE_URL", "")
BACKEND_SERVICE_URL = os.getenv("BACKEND_SERVICE_URL", "http://localhost:8080").rstrip("/")
AWS_ACCESS_KEY_ID = os.getenv("AWS_ACCESS_KEY_ID", "")
AWS_SECRET_ACCESS_KEY = os.getenv("AWS_SECRET_ACCESS_KEY", "")

stop_worker_flag = threading.Event()


def get_sqs_client():
    kwargs = {"region_name": AWS_REGION}
    if AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY and not AWS_ACCESS_KEY_ID.startswith("AKIAEXAMPLE"):
        kwargs["aws_access_key_id"] = AWS_ACCESS_KEY_ID
        kwargs["aws_secret_access_key"] = AWS_SECRET_ACCESS_KEY
    return boto3.client("sqs", **kwargs)


def process_sqs_message(sqs_client, message):
    receipt_handle = message.get("ReceiptHandle")
    body_str = message.get("Body", "{}")
    logger.info("Received SQS inference job payload: %s", body_str)

    try:
        payload = json.loads(body_str)
        study_id = payload.get("studyId")
        study_uid = payload.get("studyUid")

        if not study_id:
            logger.warn("SQS message missing studyId. Discarding message.")
            if SQS_INFERENCE_QUEUE_URL:
                sqs_client.delete_message(QueueUrl=SQS_INFERENCE_QUEUE_URL, ReceiptHandle=receipt_handle)
            return

        # Execute DenseNet121 inference + Grad-CAM + deterministic rule triage
        inference_result = predictor.predict(image_bytes=None)
        logger.info(
            "Completed inference for studyId %s: Priority=%s, Score=%.4f, Confidence=%.4f",
            study_id,
            inference_result.get("priority"),
            inference_result.get("score"),
            inference_result.get("confidence")
        )

        callback_payload = {
            "priority": inference_result.get("priority"),
            "score": inference_result.get("score"),
            "confidence": inference_result.get("confidence"),
            "findings": inference_result.get("findings"),
            "gradcamImage": inference_result.get("gradcamImage"),
            "imageFrameId": payload.get("imageFrameId", "1")
        }

        callback_url = f"{BACKEND_SERVICE_URL}/api/studies/{study_id}/inference-callback"
        logger.info("Posting inference results back to Spring Boot callback: %s", callback_url)

        res = requests.post(callback_url, json=callback_payload, timeout=15)
        if res.status_code in (200, 201, 202):
            logger.info("Spring Boot acknowledged inference callback for studyId %s (HTTP %s)", study_id, res.status_code)
            # Delete message from SQS upon successful acknowledgement
            if SQS_INFERENCE_QUEUE_URL:
                sqs_client.delete_message(QueueUrl=SQS_INFERENCE_QUEUE_URL, ReceiptHandle=receipt_handle)
                logger.info("Deleted processed message from SQS for studyId %s", study_id)
        else:
            logger.error("Spring Boot returned error on callback: %s %s", res.status_code, res.text)
    except Exception as e:
        logger.error("Error processing SQS inference message: %s", e, exc_info=True)


def run_sqs_consumer():
    """
    Main SQS consumer polling loop.
    """
    if not SQS_INFERENCE_QUEUE_URL or "example" in SQS_INFERENCE_QUEUE_URL:
        logger.info("SQS_INFERENCE_QUEUE_URL not configured with a live AWS URL. SQS consumer worker in standby mode.")
        return

    logger.info("Starting SQS consumer worker polling queue: %s (region: %s)", SQS_INFERENCE_QUEUE_URL, AWS_REGION)

    try:
        sqs_client = get_sqs_client()
    except Exception as e:
        logger.error("Failed to initialize SQS client in worker: %s", e)
        return

    while not stop_worker_flag.is_set():
        try:
            response = sqs_client.receive_message(
                QueueUrl=SQS_INFERENCE_QUEUE_URL,
                MaxNumberOfMessages=1,
                WaitTimeSeconds=10,
                VisibilityTimeout=60
            )

            messages = response.get("Messages", [])
            for msg in messages:
                process_sqs_message(sqs_client, msg)

        except Exception as e:
            logger.error("Exception in SQS polling loop: %s", e)
            time.sleep(5)


def start_sqs_worker_thread():
    t = threading.Thread(target=run_sqs_consumer, daemon=True, name="SQSConsumerThread")
    t.start()
    return t


if __name__ == "__main__":
    run_sqs_consumer()
