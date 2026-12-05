"""add product_assessments table

Revision ID: 0002_add_product_assessments
Revises: 0001_initial_user_tables
Create Date: 2026-12-05 23:05:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0002_add_product_assessments"
down_revision: Union[str, Sequence[str], None] = "0001_initial_user_tables"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "product_assessments",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("barcode", sa.String(length=32), nullable=False),
        sa.Column("assessment_json", sa.JSON(), nullable=False),
        sa.Column("rule_version", sa.String(length=64), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_product_assessments_barcode"), "product_assessments", ["barcode"], unique=False)
    op.create_index(
        "ix_product_assessments_barcode_created_at",
        "product_assessments",
        ["barcode", "created_at"],
        unique=False,
    )
    op.create_index(op.f("ix_product_assessments_user_id"), "product_assessments", ["user_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_product_assessments_user_id"), table_name="product_assessments")
    op.drop_index("ix_product_assessments_barcode_created_at", table_name="product_assessments")
    op.drop_index(op.f("ix_product_assessments_barcode"), table_name="product_assessments")
    op.drop_table("product_assessments")
