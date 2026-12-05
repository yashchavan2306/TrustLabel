"""seed allergen_reference canonical rows

Revision ID: 0003_seed_allergen_reference
Revises: 0002_add_product_assessments
Create Date: 2026-12-05 23:15:00.000000

"""
import json
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0003_seed_allergen_reference"
down_revision: Union[str, Sequence[str], None] = "0002_add_product_assessments"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

CANONICAL_ALLERGENS = [
    ("milk", "Milk", ["dairy", "lactose", "whey", "casein"], "Major dairy allergen"),
    ("gluten", "Gluten", ["wheat", "barley", "rye", "malt"], "Cereals containing gluten"),
    ("peanuts", "Peanuts", ["peanut", "groundnut"], "Legume allergen"),
    ("nuts", "Tree Nuts", ["hazelnuts", "almonds", "cashews", "walnuts"], "Tree nuts group"),
    ("soybeans", "Soybeans", ["soy", "soya"], "Soybean allergen"),
    ("eggs", "Eggs", ["egg", "albumin"], "Egg allergen"),
    ("fish", "Fish", ["cod", "salmon", "tuna"], "Fish allergen"),
    ("crustaceans", "Crustaceans", ["shellfish", "shrimp", "prawns", "crab"], "Crustacean shellfish"),
    ("sesame", "Sesame", ["sesame-seeds", "tahini"], "Sesame seeds"),
    ("mustard", "Mustard", ["mustard-seeds"], "Mustard allergen"),
    ("celery", "Celery", ["celeriac"], "Celery allergen"),
    ("sulphites", "Sulphites", ["sulfites", "sulphur-dioxide"], "Sulphur dioxide and sulphites"),
]


def upgrade() -> None:
    insert_stmt = sa.text(
        "INSERT INTO allergen_reference (id, canonical_name, aliases, reference_notes) "
        "VALUES (:id, :canonical_name, CAST(:aliases AS JSON), :reference_notes) "
        "ON CONFLICT (id) DO NOTHING"
    )
    for aid, name, aliases, notes in CANONICAL_ALLERGENS:
        op.execute(
            insert_stmt.bindparams(
                id=aid,
                canonical_name=name,
                aliases=json.dumps(aliases),
                reference_notes=notes,
            )
        )


def downgrade() -> None:
    id_list = ", ".join(f"'{aid}'" for aid, _, _, _ in CANONICAL_ALLERGENS)
    op.execute(sa.text(f"DELETE FROM allergen_reference WHERE id IN ({id_list})"))
