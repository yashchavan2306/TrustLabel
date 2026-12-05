"""initial user tables

Revision ID: 0001_initial_user_tables
Revises:
Create Date: 2026-12-05 22:25:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0001_initial_user_tables"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("auth_user_id", sa.String(length=255), nullable=False),
        sa.Column("email", sa.String(length=320), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_users_auth_user_id"), "users", ["auth_user_id"], unique=True)

    op.create_table(
        "allergen_reference",
        sa.Column("id", sa.String(length=64), nullable=False),
        sa.Column("canonical_name", sa.String(length=120), nullable=False),
        sa.Column("aliases", sa.JSON(), nullable=False),
        sa.Column("reference_notes", sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("canonical_name"),
    )

    op.create_table(
        "user_profiles",
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("display_name", sa.String(length=120), nullable=True),
        sa.Column("dietary_goal", sa.String(length=120), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("user_id"),
    )

    op.create_table(
        "user_allergies",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("allergen_id", sa.String(length=64), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["allergen_id"], ["allergen_reference.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "allergen_id", name="uq_user_allergies_user_allergen"),
    )
    op.create_index(op.f("ix_user_allergies_allergen_id"), "user_allergies", ["allergen_id"], unique=False)
    op.create_index(op.f("ix_user_allergies_user_id"), "user_allergies", ["user_id"], unique=False)

    op.create_table(
        "dietary_preferences",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("preference_type", sa.String(length=64), nullable=False),
        sa.Column("preference_value", sa.String(length=128), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "user_id",
            "preference_type",
            "preference_value",
            name="uq_dietary_preferences_user_type_value",
        ),
    )
    op.create_index(op.f("ix_dietary_preferences_user_id"), "dietary_preferences", ["user_id"], unique=False)

    op.create_table(
        "scan_history",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("barcode", sa.String(length=32), nullable=False),
        sa.Column(
            "scanned_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("product_name_snapshot", sa.String(length=255), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_scan_history_barcode"), "scan_history", ["barcode"], unique=False)
    op.create_index("ix_scan_history_user_scanned_at", "scan_history", ["user_id", "scanned_at"], unique=False)
    op.create_index(op.f("ix_scan_history_user_id"), "scan_history", ["user_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_scan_history_user_id"), table_name="scan_history")
    op.drop_index("ix_scan_history_user_scanned_at", table_name="scan_history")
    op.drop_index(op.f("ix_scan_history_barcode"), table_name="scan_history")
    op.drop_table("scan_history")

    op.drop_index(op.f("ix_dietary_preferences_user_id"), table_name="dietary_preferences")
    op.drop_table("dietary_preferences")

    op.drop_index(op.f("ix_user_allergies_user_id"), table_name="user_allergies")
    op.drop_index(op.f("ix_user_allergies_allergen_id"), table_name="user_allergies")
    op.drop_table("user_allergies")

    op.drop_table("user_profiles")
    op.drop_table("allergen_reference")

    op.drop_index(op.f("ix_users_auth_user_id"), table_name="users")
    op.drop_table("users")
