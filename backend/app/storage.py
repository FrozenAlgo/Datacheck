
import os

import boto3
from botocore.config import Config
from dotenv import load_dotenv

load_dotenv()


def get_r2_client():
    required_settings = [
        "R2_ACCOUNT_ID",
        "R2_ACCESS_KEY_ID",
        "R2_SECRET_ACCESS_KEY",
        "R2_BUCKET_NAME",
        "R2_ENDPOINT_URL",
    ]

    missing = [
        setting for setting in required_settings
        if not os.getenv(setting)
    ]

    if missing:
        raise RuntimeError(
            f"Missing R2 settings: {', '.join(missing)}"
        )

    return boto3.client(
        "s3",
        endpoint_url=os.getenv("R2_ENDPOINT_URL"),
        aws_access_key_id=os.getenv("R2_ACCESS_KEY_ID"),
        aws_secret_access_key=os.getenv("R2_SECRET_ACCESS_KEY"),
        region_name=os.getenv("R2_REGION", "auto"),
        config=Config(signature_version="s3v4"),
    )


def get_r2_bucket_name():
    bucket = os.getenv("R2_BUCKET_NAME")

    if not bucket:
        raise RuntimeError("R2_BUCKET_NAME is not configured.")

    return bucket


def upload_file(contents, storage_key, content_type):
    client = get_r2_client()

    client.put_object(
        Bucket=get_r2_bucket_name(),
        Key=storage_key,
        Body=contents,
        ContentType=content_type,
    )


def delete_file(storage_key):
    client = get_r2_client()

    client.delete_object(
        Bucket=get_r2_bucket_name(),
        Key=storage_key,
    )



def download_file(storage_key):
    client = get_r2_client()

    response = client.get_object(
        Bucket=get_r2_bucket_name(),
        Key=storage_key,
    )

    return response["Body"], response.get("ContentType")
