from pathlib import Path

import pytest
from alembic.config import Config
from alembic.script import ScriptDirectory
from sqlalchemy import create_engine, event
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import (
    AllergenReference,
    Base,
    DietaryPreference,
    ScanHistory,
    User,
    UserAllergy,
    UserProfile,
)


def _sqlite_memory_engine():
    engine = create_engine("sqlite:///:memory:")

    @event.listens_for(engine, "connect")
    def set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(engine)
    return engine


def test_expected_tables_registered_in_metadata():
    expected = {
        "users",
        "user_profiles",
        "allergen_reference",
        "user_allergies",
        "dietary_preferences",
        "scan_history",
        "product_assessments",
        "product_submissions",
        "submission_images",
        "verification_records",
        "product_feedback",
    }
    assert expected.issubset(set(Base.metadata.tables.keys()))


def test_models_enforce_unique_and_foreign_key_constraints():
    engine = _sqlite_memory_engine()
    with Session(engine) as session:
        allergen = AllergenReference(
            id="peanuts",
            canonical_name="Peanuts",
            aliases=["peanut", "groundnut"],
            reference_notes="Major allergen",
        )
        user = User(auth_user_id="auth-sub-1", email="alex@example.com")
        session.add_all([allergen, user])
        session.flush()

        profile = UserProfile(user_id=user.id, display_name="Alex", dietary_goal="lower_sugar")
        allergy = UserAllergy(user_id=user.id, allergen_id="peanuts")
        pref = DietaryPreference(
            user_id=user.id,
            preference_type="diet",
            preference_value="vegetarian",
        )
        scan = ScanHistory(
            user_id=user.id,
            barcode="8901234567890",
            product_name_snapshot="Example Cereal",
        )
        session.add_all([profile, allergy, pref, scan])
        session.commit()

        # Duplicate auth_user_id must fail
        session.add(User(auth_user_id="auth-sub-1"))
        with pytest.raises(IntegrityError):
            session.commit()
        session.rollback()

        # Duplicate (user_id, allergen_id) must fail
        session.add(UserAllergy(user_id=user.id, allergen_id="peanuts"))
        with pytest.raises(IntegrityError):
            session.commit()
        session.rollback()

        # Unknown allergen FK must fail
        session.add(UserAllergy(user_id=user.id, allergen_id="nonexistent_allergen"))
        with pytest.raises(IntegrityError):
            session.commit()
        session.rollback()


def test_alembic_has_single_head_revision():
    backend_dir = Path(__file__).resolve().parents[2]
    alembic_cfg = Config(str(backend_dir / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(backend_dir / "alembic"))
    script = ScriptDirectory.from_config(alembic_cfg)

    heads = script.get_heads()
    assert heads == ["0004_add_submissions_and_feedback"]
