"""Secure object storage integration and strict image upload validation."""

import logging
import struct
import uuid
from typing import Protocol

import httpx

from app.core.config import Settings
from app.core.exceptions import AppException

logger = logging.getLogger(__name__)

ALLOWED_IMAGE_CONTENT_TYPES: dict[str, str] = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
}

_PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


def validate_and_inspect_image(
    data: bytes,
    claimed_content_type: str | None,
    max_bytes: int,
) -> tuple[str, str]:
    """Validate image size, allow-listed MIME type, and actual binary header structure.

    Returns (canonical_content_type, file_extension).
    Never trusts file extensions or client Content-Type alone.
    """
    if not data:
        raise AppException(
            code="validation_error",
            message="Uploaded image file is empty.",
            status_code=422,
        )

    if len(data) > max_bytes:
        raise AppException(
            code="validation_error",
            message=f"Uploaded image exceeds maximum allowed size of {max_bytes} bytes.",
            status_code=422,
        )

    normalized_ct = (claimed_content_type or "").split(";", 1)[0].strip().lower()
    if normalized_ct not in ALLOWED_IMAGE_CONTENT_TYPES:
        raise AppException(
            code="validation_error",
            message="Unsupported image type. Allowed types: JPEG, PNG, WebP.",
            status_code=422,
        )

    detected_type = _detect_image_magic(data)
    canonical_claimed = "image/jpeg" if normalized_ct == "image/jpg" else normalized_ct
    if detected_type is None or detected_type != canonical_claimed:
        raise AppException(
            code="validation_error",
            message="Uploaded file content is not a valid image matching its declared type.",
            status_code=422,
        )

    return canonical_claimed, ALLOWED_IMAGE_CONTENT_TYPES[canonical_claimed]


def _detect_image_magic(data: bytes) -> str | None:
    # JPEG: starts with FF D8 FF and contains valid marker structure
    if (
        len(data) >= 4
        and data[:3] == b"\xff\xd8\xff"
        and (b"\xff\xd9" in data[3:] or data[3] in (0xE0, 0xE1, 0xE2, 0xDB, 0xC0, 0xC2))
    ):
        return "image/jpeg"

    # PNG: 8-byte signature followed by IHDR chunk of length 13 with non-zero dimensions
    if len(data) >= 24 and data[:8] == _PNG_SIGNATURE and data[12:16] == b"IHDR":
        width, height = struct.unpack(">II", data[16:24])
        if width > 0 and height > 0:
            return "image/png"

    # WebP: RIFF <size> WEBP followed by VP8/VP8L/VP8X chunk
    if (
        len(data) >= 16
        and data[:4] == b"RIFF"
        and data[8:12] == b"WEBP"
        and data[12:16] in (b"VP8 ", b"VP8L", b"VP8X")
    ):
        return "image/webp"

    return None


def build_randomized_storage_path(submission_id: uuid.UUID, extension: str) -> str:
    """Generate a non-guessable object storage path ignoring user-supplied filenames."""
    return f"submissions/{submission_id}/{uuid.uuid4().hex}.{extension}"


class ObjectStorageBackend(Protocol):
    async def upload(self, storage_path: str, data: bytes, content_type: str) -> None: ...

    async def download(self, storage_path: str) -> bytes: ...


class SupabaseStorageBackend:
    """Async Supabase Storage object client using REST API."""

    def __init__(
        self,
        settings: Settings,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        self._settings = settings
        self._external_client = http_client

    def _object_url(self, storage_path: str) -> str:
        base = (self._settings.SUPABASE_URL or "").strip().rstrip("/")
        bucket = self._settings.SUPABASE_STORAGE_BUCKET.strip()
        if not base or not self._settings.SUPABASE_SERVICE_ROLE_KEY:
            raise AppException(
                code="source_unavailable",
                message="Object storage is not configured.",
                status_code=502,
            )
        return f"{base}/storage/v1/object/{bucket}/{storage_path.lstrip('/')}"

    def _headers(self, content_type: str | None = None) -> dict[str, str]:
        key = self._settings.SUPABASE_SERVICE_ROLE_KEY or ""
        headers = {
            "Authorization": f"Bearer {key}",
            "apikey": key,
        }
        if content_type:
            headers["Content-Type"] = content_type
        return headers

    async def upload(self, storage_path: str, data: bytes, content_type: str) -> None:
        url = self._object_url(storage_path)
        owns_client = self._external_client is None
        client = self._external_client or httpx.AsyncClient(timeout=httpx.Timeout(10.0))
        try:
            res = await client.post(url, content=data, headers=self._headers(content_type))
            if res.status_code >= 400:
                logger.warning("Supabase Storage upload failed with status %d", res.status_code)
                raise AppException(
                    code="source_unavailable",
                    message="Failed to upload image to object storage.",
                    status_code=502,
                )
        except AppException:
            raise
        except (httpx.HTTPError, OSError) as exc:
            logger.warning("Supabase Storage upload error: %s", type(exc).__name__)
            raise AppException(
                code="source_unavailable",
                message="Object storage is temporarily unavailable.",
                status_code=502,
            ) from exc
        finally:
            if owns_client:
                await client.aclose()

    async def download(self, storage_path: str) -> bytes:
        url = self._object_url(storage_path)
        owns_client = self._external_client is None
        client = self._external_client or httpx.AsyncClient(timeout=httpx.Timeout(10.0))
        try:
            res = await client.get(url, headers=self._headers())
            if res.status_code == 404:
                raise AppException(
                    code="not_found",
                    message="Stored submission image was not found.",
                    status_code=404,
                )
            if res.status_code >= 400:
                raise AppException(
                    code="source_unavailable",
                    message="Failed to retrieve image from object storage.",
                    status_code=502,
                )
            return res.content
        except AppException:
            raise
        except (httpx.HTTPError, OSError) as exc:
            logger.warning("Supabase Storage download error: %s", type(exc).__name__)
            raise AppException(
                code="source_unavailable",
                message="Object storage is temporarily unavailable.",
                status_code=502,
            ) from exc
        finally:
            if owns_client:
                await client.aclose()
