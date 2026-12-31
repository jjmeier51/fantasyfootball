"""league.json -> records.json + meta.json (all derived stats)."""
from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime, timezone

import yaml

from config import ADJUSTMENTS_FILE, DATA_DIR
from stats.careers import build_careers
from stats.common import PLAYOFF_TYPES, team_games
from stats.draft_tendencies import build_draft_tendencies
from stats.facts import build_facts, positive_pool
from stats.h2h import build_h2h
from stats.highlights import build_highlights
from headshots import download_headshots, headshot_key
from stats.rankings import build_goat, build_luck, build_team_seasons
from stats.records import build_records
from stats.trades import build_trades
from stats.weekly import build_weekly
from stats.wrapped import build_wrapped, wrapped_headshot_rows


def build_trophies(seasons: list[dict], owners: list[dict]) -> list[dict]:
    names = {o["key"]: o["name"] for o in owners}
    out = []
    for s in seasons:
        h = s["honors"]

        def side(k):
            if not k:
                return None
            t = next((t for t in s["teams"] if t["ownerKey"] == k), None)
            return {"ownerKey": k, "name": names.get(k, k), "teamName": t["name"] if t else "", "logo": t.get("logo") if t else None,
                    "record": (f"{t['wins']}-{t['losses']}" + (f"-{t['ties']}" if t["ties"] else "")) if t else "",
                    "pointsFor": t["pointsFor"] if t else None, "seed": t.get("seed") if t else None}

        finals = [m for m in s["matchups"] if m["type"] in PLAYOFF_TYPES and m["decided"]]
        title_game = None
        if finals and h.get("champion"):
            last_week = max(m["week"] for m in finals)
            for m in finals:
                if m["week"] == last_week and h["champion"] in (m["home"]["ownerKey"], m["away"]["ownerKey"]):
                    ws = m["home"]["score"] if m["home"]["ownerKey"] == h["champion"] else m["away"]["score"]
                    ls = m["away"]["score"] if m["home"]["ownerKey"] == h["champion"] else m["home"]["score"]
                    title_game = {"matchupId": m["id"], "week": m["week"], "winnerScore": ws, "loserScore": ls}
        run = []
        if h.get("champion"):
            for g in sorted(team_games(s, include_multiweek=True), key=lambda g: g["week"]):
                if g["isPlayoff"] and g["ownerKey"] == h["champion"]:
                    run.append({"week": g["week"], "oppKey": g["oppKey"], "oppName": names.get(g["oppKey"], g["oppKey"]),
                                "score": g["score"], "oppScore": g["oppScore"], "matchupId": g["matchupId"], "won": g["won"]})
        out.append({
            "year": s["year"], "isComplete": s["isComplete"],
            "champion": side(h.get("champion")), "runnerUp": side(h.get("runnerUp")), "third": side(h.get("third")),
            "lastPlace": side(h.get("lastPlace")), "regSeasonChamp": side(h.get("regSeasonChamp")), "topScorer": side(h.get("topScorer")),
            "titleGame": title_game, "playoffRun": run, "roster": s.get("championRoster"), "rosterSource": s.get("championRosterSource"),
            "coverageTier": s["coverage"]["tier"], "teamCount": len(s["teams"]), "note": s.get("honorsNote"),
        })
    return out


def hide_facts(facts: list[dict], owners: list[dict], adjustments: dict) -> list[dict]:
    """Drop facts about hidden owners, by owner key or by whole-word name mention."""
    hidden = set(adjustments.get("hide_facts_for") or [])
    names = [o["name"] for o in owners if o["key"] in hidden]
    pattern = re.compile(r"\b(" + "|".join(re.escape(n) for n in names) + r")\b") if names else None
    return [f for f in facts if f.get("ownerKey") not in hidden and not (pattern and pattern.search(f["text"]))]


def custom_facts(adjustments: dict) -> list[dict]:
    out = []
    for cf in adjustments.get("custom_facts") or []:
        if cf.get("id") and cf.get("text"):
            out.append({"id": cf["id"], "category": cf.get("category", "league"), "text": cf["text"], "tone": cf.get("tone", "positive"),
                        **({"ownerKey": cf["ownerKey"]} if cf.get("ownerKey") else {}),
                        **({"year": cf["year"]} if cf.get("year") else {}),
                        **({"href": cf["href"]} if cf.get("href") else {})})
    return out


def filter_facts(facts: list[dict], owners: list[dict], adjustments: dict) -> list[dict]:
    """Hide facts about hidden owners, then add hand-written ones."""
    return hide_facts(facts, owners, adjustments) + custom_facts(adjustments)


def ensure_positive(facts: list[dict], pool: dict[str, list[dict]], hidden: set, minimum=2) -> list[dict]:
    """Guarantee every owner who has played has at least `minimum` positive facts
    (`minimum` may be an int or a function of the owner key)."""
    have = {f["id"] for f in facts}
    out = list(facts)
    for k, candidates in pool.items():
        if k in hidden:
            continue
        need = minimum(k) if callable(minimum) else minimum
        count = sum(1 for f in out if f.get("ownerKey") == k and f.get("tone") == "positive")
        for cand in candidates:
            if count >= need:
                break
            if cand["id"] in have:
                continue
            out.append(cand)
            have.add(cand["id"])
            count += 1
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-network", action="store_true", help="skip headshot downloads (tests/offline)")
    ap.add_argument("--recompute-predictions", action="store_true", help="rebuild every week's playoff prediction instead of keeping frozen history")
    args = ap.parse_args(argv)
    league = json.loads((DATA_DIR / "league.json").read_text())
    owners = json.loads((DATA_DIR / "owners.json").read_text())["owners"]
    coverage = json.loads((DATA_DIR / "coverage.json").read_text())
    seasons = league["seasons"]

    adjustments = yaml.safe_load(ADJUSTMENTS_FILE.read_text()) if ADJUSTMENTS_FILE.exists() else {}
    adjustments = adjustments or {}

    careers = build_careers(seasons, owners)
    luck_rows = build_luck(seasons)
    records = build_records(seasons, careers, luck_rows)
    h2h = build_h2h(seasons, owners)
    team_seasons = build_team_seasons(seasons)
    goat = build_goat(careers, adjustments.get("goat_overrides"))
    draft = build_draft_tendencies(seasons, owners)
    facts = build_facts(seasons, owners, careers, records, h2h, team_seasons, luck_rows) + draft["facts"]
    facts = hide_facts(facts, owners, adjustments) + custom_facts(adjustments)
    current_year = max(s["year"] for s in seasons)
    current_members = {t["ownerKey"] for s in seasons if s["year"] == current_year for t in s["teams"]}
    pool = {k: hide_facts(v, owners, adjustments) for k, v in positive_pool(seasons, owners, careers, h2h, team_seasons, draft["greatest"]).items()}
    facts = ensure_positive(facts, pool, set(adjustments.get("hide_facts_for") or []),
                            minimum=lambda k: 4 if k in current_members else 2)
    trophies = build_trophies(seasons, owners)
    trades = build_trades(seasons, owners)
    highlights, top_player_seasons, waiver = build_highlights(seasons, team_seasons)
    mvps = [p for h in highlights.values() for p in h["bestPlayers"].values() if p]

    # Current-season weekly recap, standings and playoff predictor. Prior weeks' predictions
    # are persisted in predictions.json so each owner's projected rank is remembered week to week.
    current_season = max(seasons, key=lambda s: s["year"])
    pred_path = DATA_DIR / "predictions.json"
    stored = json.loads(pred_path.read_text()) if pred_path.exists() else {}
    prior_predictions = stored.get(str(current_season["year"]), {}) if isinstance(stored, dict) else {}
    award_overrides = (adjustments.get("award_overrides") or {}).get(current_season["year"]) or {}
    weekly = build_weekly(current_season, owners, careers, prior_predictions, recompute=args.recompute_predictions,
                          award_overrides=award_overrides, h2h=h2h["matrix"])
    stored[str(current_season["year"])] = weekly["predictions"]
    pred_path.write_text(json.dumps(stored, separators=(",", ":")))
    award_rows = [a for wk in weekly["weeks"] for a in wk["awards"].values() if a]
    # Season "Wrapped" stories. Stats are built for everyone; photos only for published owners.
    wrapped = build_wrapped(current_season, seasons, {o["key"]: o["name"] for o in owners})
    wrapped["published"] = [k for k in (adjustments.get("wrapped_owners") or []) if k in wrapped["owners"]]
    wrapped_rows = wrapped_headshot_rows(wrapped, wrapped["published"])
    shot_rows = mvps + top_player_seasons + waiver["byYear"] + waiver["allTime"] + award_rows + wrapped_rows
    shots = download_headshots(shot_rows, enabled=not args.no_network)
    for row in shot_rows:
        key = headshot_key(row)
        row["headshot"] = shots.get(key) if key else None
    names_by_key = {o["key"]: o["name"] for o in owners}

    def waiver_entry(r):
        return {"ownerKey": r["ownerKey"], "value": r["points"], "year": r["year"], "teamName": r["teamName"],
                "player": r["name"], "position": r["position"], "proTeam": r["proTeam"], "headshot": r.get("headshot"),
                "weeks": r.get("weeks"), "totalWeeks": r.get("totalWeeks"), "source": r["source"], "qbRank": r.get("qbRank")}

    records.append({"id": "waiver-all-time", "category": "waiver", "title": "Best Waiver Wire Pickup of All Time", "unit": "pts",
                    "better": "high", "description": "Undrafted players, ranked by fantasy points scored on the roster that picked them up. Quarterbacks only qualify if they finished QB3 or better that season.",
                    "entries": [waiver_entry(r) for r in waiver["allTime"][:10]]})
    records.append({"id": "waiver-by-year", "category": "waiver", "title": "Best Waiver Wire Pickup by Season", "unit": "pts",
                    "better": "high", "description": "The top undrafted pickup from every season, newest first. Quarterbacks only qualify if they finished QB3 or better.",
                    "entries": [waiver_entry(r) for r in waiver["byYear"]], "keepOrder": True})
    del names_by_key

    # titles, then fewer finals losses, then earlier first title
    podium = sorted([{"ownerKey": c["ownerKey"], "titles": c["titles"], "runnerUps": c["runnerUps"], "thirds": c["thirds"], "lastPlaces": c["lastPlaces"]}
                     for c in careers if c["titles"] or c["runnerUps"]],
                    key=lambda p: (-len(p["titles"]), len(p["runnerUps"]), min(p["titles"]) if p["titles"] else 9999))

    records_out = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "trophies": trophies, "podium": podium, "careers": careers, "records": records,
        "h2h": h2h, "teamSeasons": team_seasons, "goat": goat, "luck": luck_rows,
        "draft": draft, "funFacts": facts,
        "ownerHighlights": highlights, "topPlayerSeasons": top_player_seasons, "waiver": waiver, "trades": trades,
    }
    (DATA_DIR / "records.json").write_text(json.dumps(records_out, separators=(",", ":")))
    (DATA_DIR / "weekly.json").write_text(json.dumps(weekly, separators=(",", ":")))
    (DATA_DIR / "wrapped.json").write_text(json.dumps(wrapped, separators=(",", ":")))

    warnings = []
    for s in seasons:
        for w in s.get("warnings", []):
            warnings.append({"year": s["year"], "message": w})
    current = max(seasons, key=lambda s: s["year"])
    meta = {
        "leagueName": league["leagueName"],
        "lastSynced": max((json.loads(p.read_text()).get("fetchedAt", "") for p in (DATA_DIR / "raw").glob("*.json")), default=datetime.now(timezone.utc).isoformat()),
        "generatedAt": records_out["generatedAt"],
        "seasons": [s["year"] for s in seasons],
        "firstSeason": seasons[0]["year"], "currentSeason": current["year"],
        "currentSeasonComplete": current["isComplete"], "currentWeek": current.get("currentWeek"),
        "isSample": all(s.get("source") == "sample" for s in seasons),
        "coverage": {y: c["tier"] for y, c in coverage.items()},
        "screenshotsNeeded": {y: c["screenshotsNeeded"] for y, c in coverage.items() if c["screenshotsNeeded"]},
        "warnings": warnings,
        "counts": {"owners": len(owners), "games": sum(1 for s in seasons for m in s["matchups"] if m["decided"]),
                   "facts": len(facts), "records": len(records)},
    }
    (DATA_DIR / "meta.json").write_text(json.dumps(meta, indent=1))
    print(f"records.json: {len(records)} records, {len(facts)} fun facts, {len(team_seasons)} team-seasons, "
          f"{len(draft['profiles'])} draft profiles, {len(mvps)} best players ({sum(1 for m in mvps if m.get('headshot'))} headshots), {len(trades['all'])} trades; "
          f"weekly.json: {len(weekly['weeks'])} weeks (latest {weekly['latestWeek']}); "
          f"meta.json written (sample={meta['isSample']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
