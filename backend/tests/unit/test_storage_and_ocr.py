import struct
import uuid

import pytest

from app.core.exceptions import AppException
from app.services.ocr_service import DefaultStubOCRProvider, parse_ocr_text_fields
from app.services.storage_service import (
    build_randomized_storage_path,
    validate_and_inspect_image,
)

VALID_PNG = (
    b"\x89PNG\r\n\x1a\n"
    + struct.pack(">I", 13)
    + b"IHDR"
    + struct.pack(">IIBBBBB", 10, 10, 8, 2, 0, 0, 0)
    + b"\x00\x00\x00\x00"
)
VALID_JPEG = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9"
VALID_WEBP = b"RIFF\x24\x00\x00\x00WEBPVP8 \x18\x00\x00\x00\x00\x00\x00\x00"


def test_validate_and_inspect_image_accepts_real_jpeg_png_webp():
    ct_png, ext_png = validate_and_inspect_image(VALID_PNG, "image/png", 1024 * 1024)
    assert ct_png == "image/png"
    assert ext_png == "png"

    ct_jpg, ext_jpg = validate_and_inspect_image(VALID_JPEG, "image/jpeg", 1024 * 1024)
    assert ct_jpg == "image/jpeg"
    assert ext_jpg == "jpg"

    ct_webp, ext_webp = validate_and_inspect_image(VALID_WEBP, "image/webp", 1024 * 1024)
    assert ct_webp == "image/webp"
    assert ext_webp == "webp"


@pytest.mark.parametrize(
    "data,content_type,max_bytes",
    [
        (b"", "image/jpeg", 1024),
        (VALID_JPEG, "image/jpeg", 5),  # exceeds size limit
        (b"<svg></svg>", "image/svg+xml", 1024),  # disallowed MIME
        (b"<html>not an image</html>", "image/jpeg", 1024),  # spoofed MIME
        (VALID_PNG, "image/jpeg", 1024),  # mismatched magic bytes vs declared MIME
    ],
)
def test_validate_and_inspect_image_rejects_invalid_or_spoofed_uploads(data, content_type, max_bytes):
    with pytest.raises(AppException) as exc_info:
        validate_and_inspect_image(data, content_type, max_bytes)
    assert exc_info.value.code == "validation_error"
    assert exc_info.value.status_code == 422


def test_randomized_storage_path_ignores_user_filename():
    sub_id = uuid.uuid4()
    p1 = build_randomized_storage_path(sub_id, "jpg")
    p2 = build_randomized_storage_path(sub_id, "jpg")
    assert p1.startswith(f"submissions/{sub_id}/")
    assert p1.endswith(".jpg")
    assert p1 != p2


@pytest.mark.asyncio
async def test_ocr_helper_and_stub_provider():
    parsed, conf = parse_ocr_text_fields("INGREDIENTS: Oats, Sugar, Salt.\nNUTRITION: ...")
    assert parsed["ingredients_text"] == "Oats, Sugar, Salt."
    assert conf["ingredients_text"] > 0

    stub = DefaultStubOCRProvider()
    res = await stub.extract_text(VALID_PNG, "image/png")
    assert res.extracted_text == ""
    assert res.confidence == 0.0
