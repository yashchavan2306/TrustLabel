"""Pydantic schemas for missing product submissions, image uploads, OCR, and admin review."""

import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

SubmissionStatus = Literal[
    "pending_review",
    "approved",
    "rejected",
    "correction_requested",
]
SubmissionImageType = Literal["front", "ingredients", "nutrition", "packaging"]
AdminDecisionType = Literal["approved", "rejected", "correction_requested"]


class CreateSubmissionRequest(BaseModel):
    barcode: str
    product_name: str | None = Field(default=None, max_length=255)
    brand: str | None = Field(default=None, max_length=255)
    notes: str | None = Field(default=None, max_length=2000)


class SubmissionImageResponse(BaseModel):
    id: uuid.UUID
    submission_id: uuid.UUID
    storage_path: str
    image_type: SubmissionImageType
    created_at: datetime


class SubmissionImageSummary(BaseModel):
    id: uuid.UUID
    image_type: SubmissionImageType
    storage_path: str


class SubmissionResponse(BaseModel):
    id: uuid.UUID
    barcode: str
    product_name: str | None = None
    brand: str | None = None
    status: SubmissionStatus
    verification_status: Literal["unverified", "verified"] = "unverified"
    submitted_at: datetime
    reviewed_at: datetime | None = None
    images: list[SubmissionImageSummary] = Field(default_factory=list)


class SubmissionListResponse(BaseModel):
    items: list[SubmissionResponse] = Field(default_factory=list)
    page: int
    page_size: int
    total: int


class RunOCRRequest(BaseModel):
    image_id: uuid.UUID


class SubmissionOCRResponse(BaseModel):
    submission_id: uuid.UUID
    extracted_text: str
    confidence: float
    field_confidences: dict[str, float] = Field(default_factory=dict)
    parsed_fields: dict[str, Any] = Field(default_factory=dict)
    is_suggestion: bool = True


class AdminSubmissionItem(BaseModel):
    id: uuid.UUID
    submitted_by: uuid.UUID
    barcode: str
    product_name: str | None = None
    brand: str | None = None
    status: SubmissionStatus
    submitted_at: datetime
    reviewed_by: uuid.UUID | None = None
    reviewed_at: datetime | None = None
    images: list[SubmissionImageSummary] = Field(default_factory=list)


class AdminSubmissionListResponse(BaseModel):
    items: list[AdminSubmissionItem] = Field(default_factory=list)
    page: int
    page_size: int
    total: int


class AdminDecisionRequest(BaseModel):
    decision: AdminDecisionType
    notes: str | None = Field(default=None, max_length=2000)
    normalized_product_data: dict[str, Any] | None = None


class AdminDecisionResponse(BaseModel):
    id: uuid.UUID
    status: SubmissionStatus
    reviewed_by: uuid.UUID
    reviewed_at: datetime
    notes: str | None = None
