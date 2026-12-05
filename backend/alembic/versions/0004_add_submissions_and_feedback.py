"""add submissions, images, verification records, and feedback tables

Revision ID: 0004_add_submissions_and_feedback
Revises: 0003_seed_allergen_reference
Create Date: 2026-12-05 23:28:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0004_add_submissions_and_feedback"
down_revision: Union[str, Sequence[str], None] = "0003_seed_allergen_reference"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "product_submissions",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("submitted_by", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("barcode", sa.String(length=32), nullable=False),
        sa.Column("product_name", sa.String(length=255), nullable=True),
        sa.Column("brand", sa.String(length=255), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("submission_status", sa.String(length=32), nullable=False),
        sa.Column(
            "submitted_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("reviewed_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("extracted_ocr_json", sa.JSON(), nullable=True),
        sa.ForeignKeyConstraint(["reviewed_by"], ["users.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["submitted_by"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_product_submissions_barcode"), "product_submissions", ["barcode"], unique=False)
    op.create_index(op.f("ix_product_submissions_reviewed_by"), "product_submissions", ["reviewed_by"], unique=False)
    op.create_index(
        "ix_product_submissions_status_submitted_at",
        "product_submissions",
        ["submission_status", "submitted_at"],
        unique=False,
    )
    op.create_index(
        op.f("ix_product_submissions_submission_status"),
        "product_submissions",
        ["submission_status"],
        unique=False,
    )
    op.create_index(op.f("ix_product_submissions_submitted_by"), "product_submissions", ["submitted_by"], unique=False)

    op.create_table(
        "submission_images",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("submission_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("storage_path", sa.String(length=512), nullable=False),
        sa.Column("image_type", sa.String(length=32), nullable=False),
        sa.Column("content_type", sa.String(length=64), nullable=False),
        sa.Column("size_bytes", sa.Integer(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["submission_id"], ["product_submissions.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("storage_path"),
    )
    op.create_index(op.f("ix_submission_images_submission_id"), "submission_images", ["submission_id"], unique=False)

    op.create_table(
        "verification_records",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("submission_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("reviewer_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("decision", sa.String(length=32), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["reviewer_id"], ["users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["submission_id"], ["product_submissions.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_verification_records_reviewer_id"), "verification_records", ["reviewer_id"], unique=False)
    op.create_index(op.f("ix_verification_records_submission_id"), "verification_records", ["submission_id"], unique=False)

    op.create_table(
        "product_feedback",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("barcode", sa.String(length=32), nullable=False),
        sa.Column("feedback_type", sa.String(length=64), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_product_feedback_barcode"), "product_feedback", ["barcode"], unique=False)
    op.create_index(op.f("ix_product_feedback_user_id"), "product_feedback", ["user_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_product_feedback_user_id"), table_name="product_feedback")
    op.drop_index(op.f("ix_product_feedback_barcode"), table_name="product_feedback")
    op.drop_table("product_feedback")

    op.drop_index(op.f("ix_verification_records_submission_id"), table_name="verification_records")
    op.drop_index(op.f("ix_verification_records_reviewer_id"), table_name="verification_records")
    op.drop_table("verification_records")

    op.drop_index(op.f("ix_submission_images_submission_id"), table_name="submission_images")
    op.drop_table("submission_images")

    op.drop_index(op.f("ix_product_submissions_submitted_by"), table_name="product_submissions")
    op.drop_index(op.f("ix_product_submissions_submission_status"), table_name="product_submissions")
    op.drop_index("ix_product_submissions_status_submitted_at", table_name="product_submissions")
    op.drop_index(op.f("ix_product_submissions_reviewed_by"), table_name="product_submissions")
    op.drop_index(op.f("ix_product_submissions_barcode"), table_name="product_submissions")
    op.drop_table("product_submissions")
