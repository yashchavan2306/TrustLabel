"""Starter ingredient and additive knowledge base loader."""

import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

KB_FILE = Path(__file__).resolve().parent / "ingredients_kb.json"
KB_EVIDENCE_SOURCE = "internal_starter_kb_v1"


@dataclass(frozen=True)
class KnowledgeBaseEntry:
    canonical_name: str
    aliases: tuple[str, ...]
    ins_code: str | None
    function: str | None
    allergen_links: tuple[str, ...]
    evidence_source: str = KB_EVIDENCE_SOURCE


@lru_cache
def load_starter_knowledge_base() -> tuple[KnowledgeBaseEntry, ...]:
    raw_items = json.loads(KB_FILE.read_text(encoding="utf-8"))
    return tuple(
        KnowledgeBaseEntry(
            canonical_name=item["canonical_name"],
            aliases=tuple(item.get("aliases") or ()),
            ins_code=item.get("ins_code"),
            function=item.get("function"),
            allergen_links=tuple(item.get("allergen_links") or ()),
        )
        for item in raw_items
    )
