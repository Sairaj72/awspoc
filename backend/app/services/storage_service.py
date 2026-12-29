from abc import ABC, abstractmethod
from datetime import datetime, timezone
import uuid

from flask import current_app


def build_object_key(ticket_id: str, sanitized_filename: str) -> str:
    now = datetime.now(timezone.utc)
    unique_id = uuid.uuid4().hex
    return f"tickets/{ticket_id}/{now:%Y}/{now:%m}/{unique_id}_{sanitized_filename}"


class StorageService(ABC):
    @abstractmethod
    def generate_presigned_upload(
        self, object_key: str, content_type: str, expires_in: int
    ) -> dict[str, object]:
        raise NotImplementedError

    @abstractmethod
    def generate_presigned_download(
        self, object_key: str, filename: str, expires_in: int
    ) -> str:
        raise NotImplementedError

    @abstractmethod
    def verify_uploaded_object(self, object_key: str) -> dict[str, object]:
        raise NotImplementedError

    @abstractmethod
    def delete_object(self, object_key: str) -> None:
        raise NotImplementedError


class LocalStubStorageService(StorageService):
    """Non-network storage adapter for local development and automated testing."""

    def __init__(self, base_url: str = "http://localhost:5000") -> None:
        self.base_url = base_url.rstrip("/")

    def generate_presigned_upload(
        self, object_key: str, content_type: str, expires_in: int
    ) -> dict[str, object]:
        return {
            "upload_url": f"{self.base_url}/api/v1/storage-stub/upload/{object_key}",
            "method": "PUT",
            "headers": {"Content-Type": content_type},
            "expires_in": expires_in,
            "mode": "local_stub",
        }

    def generate_presigned_download(
        self, object_key: str, filename: str, expires_in: int
    ) -> str:
        from urllib.parse import quote

        return f"{self.base_url}/api/v1/storage-stub/download/{object_key}?filename={quote(filename)}"

    def verify_uploaded_object(self, object_key: str) -> dict[str, object]:
        return {"exists": True, "object_key": object_key, "mode": "local_stub"}

    def delete_object(self, object_key: str) -> None:
        return None


class S3StorageService(StorageService):
    """AWS S3 storage adapter issuing short-lived presigned PUT/GET URLs via boto3."""

    def __init__(self, bucket: str, region: str) -> None:
        import boto3  # Imported lazily so local/testing envs work without calling AWS

        self.bucket = bucket
        self.client = boto3.client("s3", region_name=region)

    def generate_presigned_upload(
        self, object_key: str, content_type: str, expires_in: int
    ) -> dict[str, object]:
        url = self.client.generate_presigned_url(
            ClientMethod="put_object",
            Params={
                "Bucket": self.bucket,
                "Key": object_key,
                "ContentType": content_type,
            },
            ExpiresIn=expires_in,
        )
        return {
            "upload_url": url,
            "method": "PUT",
            "headers": {"Content-Type": content_type},
            "expires_in": expires_in,
            "mode": "s3",
        }

    def generate_presigned_download(
        self, object_key: str, filename: str, expires_in: int
    ) -> str:
        return self.client.generate_presigned_url(
            ClientMethod="get_object",
            Params={
                "Bucket": self.bucket,
                "Key": object_key,
                "ResponseContentDisposition": f'attachment; filename="{filename}"',
            },
            ExpiresIn=expires_in,
        )

    def verify_uploaded_object(self, object_key: str) -> dict[str, object]:
        head = self.client.head_object(Bucket=self.bucket, Key=object_key)
        return {
            "exists": True,
            "object_key": object_key,
            "content_length": head.get("ContentLength"),
            "content_type": head.get("ContentType"),
            "mode": "s3",
        }

    def delete_object(self, object_key: str) -> None:
        self.client.delete_object(Bucket=self.bucket, Key=object_key)


def get_storage_service() -> StorageService:
    backend = str(current_app.config.get("STORAGE_BACKEND", "local_stub")).lower()
    if backend == "s3":
        bucket = str(current_app.config.get("S3_ATTACHMENTS_BUCKET", "")).strip()
        if not bucket:
            raise RuntimeError("S3_ATTACHMENTS_BUCKET must be configured when STORAGE_BACKEND=s3")
        region = str(current_app.config.get("AWS_REGION", "us-east-1"))
        return S3StorageService(bucket=bucket, region=region)
    return LocalStubStorageService()
