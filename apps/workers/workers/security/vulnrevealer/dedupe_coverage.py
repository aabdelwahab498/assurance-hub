"""Fingerprint-based finding deduplication and coverage ledger helpers."""

from __future__ import annotations

from collections.abc import Iterable

from .models import CoverageEntry, CoverageSummary, RawFinding


def deduplicate_findings(findings: Iterable[RawFinding]) -> tuple[RawFinding, ...]:
    """Deduplicate findings by deterministic SHA-256 fingerprint while preserving order."""
    seen: dict[str, RawFinding] = {}
    for item in findings:
        stamped = item.with_fingerprint()
        if stamped.fingerprint not in seen:
            seen[stamped.fingerprint] = stamped
    return tuple(seen.values())


def build_coverage_summary(entries: Iterable[CoverageEntry], expected_checks: Iterable[str]) -> CoverageSummary:
    entry_list = tuple(entries)
    executed = sum(1 for e in entry_list if e.outcome != "skipped")
    skipped = sum(1 for e in entry_list if e.outcome == "skipped")
    observed_ids = {e.check_id for e in entry_list if e.outcome != "skipped"}
    gaps = tuple(sorted(cid for cid in expected_checks if cid not in observed_ids))
    total = max(len(entry_list), len(set(expected_checks)))
    complete = len(gaps) == 0 and skipped == 0
    return CoverageSummary(
        complete=complete,
        total_checks=total,
        executed_checks=executed,
        skipped_checks=skipped,
        gaps=gaps,
        entries=entry_list,
    )
