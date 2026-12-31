"""Season "Wrapped": one owner's year in a handful of story-sized stats.

Everything here comes from the current season's matchups, weekly box scores and draft, plus
career context from earlier seasons. The page turns each block into one swipeable slide.
"""
from __future__ import annotations

from collections import defaultdict

from .common import CONSOLATION_TYPES

INJURED = {"OUT", "INJURY_RESERVE", "DOUBTFUL", "SUSPENSION"}
BENCH = {"BE", "IR"}
FLEX_ELIGIBLE = {"RB/WR": {"RB", "WR"}, "RB/WR/TE": {"RB", "WR", "TE"}, "WR/TE": {"WR", "TE"}, "OP": {"QB", "RB", "WR", "TE"}}


def _rank(values: dict[str, float], key: str, high_is_first: bool = True) -> int:
    """1-based rank of `key`; ties share the better rank."""
    mine = values[key]
    return 1 + sum(1 for v in values.values() if (v > mine if high_is_first else v < mine))


def _owner_games(season: dict, owner: str) -> list[dict]:
    out = []
    for m in sorted(season["matchups"], key=lambda m: m["week"]):
        if not m["decided"] or owner not in (m["home"]["ownerKey"], m["away"]["ownerKey"]):
            continue
        me, opp = (m["home"], m["away"]) if m["home"]["ownerKey"] == owner else (m["away"], m["home"])
        out.append({"week": m["week"], "score": me["score"], "oppKey": opp["ownerKey"], "oppScore": opp["score"],
                    "won": m["winnerKey"] == owner, "margin": round(me["score"] - opp["score"], 2),
                    "type": m["type"], "regular": m["type"] == "NONE", "consolation": m["type"] in CONSOLATION_TYPES,
                    "matchupId": m["id"]})
    return out


def _week_scores(season: dict) -> dict[int, dict[str, float]]:
    out: dict[int, dict[str, float]] = defaultdict(dict)
    for m in season["matchups"]:
        if m["decided"]:
            out[m["week"]][m["home"]["ownerKey"]] = m["home"]["score"]
            out[m["week"]][m["away"]["ownerKey"]] = m["away"]["score"]
    return out


def _streaks(results: list[bool]) -> dict:
    best_w = best_l = cur = 0
    last = None
    for r in results:
        cur = cur + 1 if r == last else 1
        last = r
        if r:
            best_w = max(best_w, cur)
        else:
            best_l = max(best_l, cur)
    start = 0
    for r in results:
        if r == results[0]:
            start += 1
        else:
            break
    return {"longestWin": best_w, "longestLoss": best_l, "openedWith": {"won": results[0], "length": start} if results else None}


def _optimal(players: list[dict]) -> float:
    """Best possible lineup total for one week, using the slots the owner actually filled."""
    slots = [p["slot"] for p in players if p["slot"] not in BENCH]
    pool = sorted((p for p in players if p["slot"] != "IR"), key=lambda p: -p["points"])
    used: set[int] = set()
    total = 0.0
    # Fixed positions first, flex last, so a flex never takes a player a fixed slot needs.
    for slot in sorted(slots, key=lambda s: s in FLEX_ELIGIBLE):
        eligible = FLEX_ELIGIBLE.get(slot, {slot})
        for i, p in enumerate(pool):
            if i not in used and p["position"] in eligible:
                used.add(i)
                total += p["points"]
                break
    return total


def _box_by_owner(season: dict) -> dict[str, dict[int, list[dict]]]:
    tid = {t["teamId"]: t["ownerKey"] for t in season["teams"]}
    out: dict[str, dict[int, list[dict]]] = defaultdict(dict)
    for wk, teams in (season.get("boxscores") or {}).items():
        for t in teams:
            if t["teamId"] in tid:
                out[tid[t["teamId"]]][int(wk)] = t["players"]
    return out


def _player_rows(weeks: dict[int, list[dict]], played_weeks: set[int]) -> dict[int, dict]:
    rows: dict[int, dict] = {}
    for wk in sorted(weeks):
        for p in weeks[wk]:
            r = rows.setdefault(p["playerId"], {
                "playerId": p["playerId"], "name": p["name"], "position": p["position"], "proTeam": p["proTeam"],
                "starts": 0, "points": 0.0, "benchPoints": 0.0, "rosterWeeks": 0, "injuredWeeks": 0,
                "best": None, "firstStart": None})
            r["proTeam"] = p["proTeam"]
            r["rosterWeeks"] += 1
            if p.get("injuryStatus") in INJURED:
                r["injuredWeeks"] += 1
            if wk not in played_weeks:
                continue
            if p["slot"] in BENCH:
                r["benchPoints"] += p["points"]
            else:
                r["starts"] += 1
                r["points"] += p["points"]
                if r["firstStart"] is None:
                    r["firstStart"] = wk
                if r["best"] is None or p["points"] > r["best"]["points"]:
                    r["best"] = {"points": p["points"], "week": wk}
    for r in rows.values():
        r["points"] = round(r["points"], 2)
        r["benchPoints"] = round(r["benchPoints"], 2)
        r["avg"] = round(r["points"] / r["starts"], 2) if r["starts"] else 0
    return rows


def _lite(r: dict, **extra) -> dict:
    base = {k: r[k] for k in ("playerId", "name", "position", "proTeam", "starts", "points", "avg", "best", "injuredWeeks", "rosterWeeks")}
    base.update(extra)
    return base


def _persona(o: dict, n: int) -> dict:
    """One archetype per team, picked from whichever of its numbers stands out most in the league."""
    inj, qb = o["injuries"], o["quarterbacks"]
    cands = [
        (n + 1 - inj["rank"] + (2 if inj["rank"] == 1 else 0), "The Walking Wounded",
         f"{inj['rosterWeeks']} roster-weeks lost to injury, {'the most' if inj['rank'] == 1 else 'among the most'} in the league."),
        (n + 1 - o["pfRank"] + (2 if o["pfRank"] == 1 else 0), "The Juggernaut", f"No. {o['pfRank']} in scoring at {o['ppg']} a game."),
        (n + 1 - o["luck"]["unluckyRank"] + 1, "The Heartbreak Kid", f"{o['luck']['allPlayWinPct']}% all-play win rate, but only {o['wins']} wins to show for it."),
        (n + 1 - o["luck"]["luckyRank"] + 1, "The Escape Artist", f"{o['wins']} wins on a {o['luck']['allPlayWinPct']}% all-play win rate."),
        (n + 1 - qb["rank"] + (1 if len(qb["list"]) >= 5 else -2), "The QB Carousel", f"{len(qb['list'])} different starting quarterbacks."),
        (n + 1 - o["bench"]["wastedRank"], "The Bench Warmer", f"{o['bench']['leftOnBench']} points left on the bench."),
    ]
    cands.sort(key=lambda c: -c[0])
    return {"name": cands[0][1], "why": cands[0][2], "runnerUp": cands[1][1]}


def build_wrapped(season: dict, seasons: list[dict], names: dict[str, str]) -> dict:
    year = season["year"]
    reg_weeks = season["regSeasonWeeks"]
    week_scores = _week_scores(season)
    boxes = _box_by_owner(season)
    teams = {t["ownerKey"]: t for t in season["teams"]}
    n = len(teams)
    standing = sorted(teams, key=lambda k: (-teams[k]["wins"], -teams[k]["pointsFor"]))
    draft_all = season.get("draft") or []
    # Expected production by draft slot: the average of the picks around it, league-wide.
    by_overall = {d["overall"]: d.get("seasonPoints") or 0 for d in draft_all}

    def expected(overall: int) -> float:
        window = [v for o, v in by_overall.items() if abs(o - overall) <= 6]
        return sum(window) / len(window) if window else 0

    owners: dict[str, dict] = {}
    for key, team in teams.items():
        games = _owner_games(season, key)
        if not games:
            continue
        for g in games:
            ws = sorted(week_scores[g["week"]].values(), reverse=True)
            g["leagueRank"] = ws.index(g["score"]) + 1
            g["leagueSize"] = len(ws)
            g["oppName"] = names.get(g["oppKey"], g["oppKey"])
        reg = [g for g in games if g["regular"]]
        played_weeks = {g["week"] for g in games}
        rows = _player_rows(boxes.get(key, {}), played_weeks)
        starters = [r for r in rows.values() if r["starts"]]
        skill = sorted((r for r in starters if r["position"] not in ("K", "D/ST")), key=lambda r: -r["points"])
        qbs = sorted((r for r in starters if r["position"] == "QB"), key=lambda r: r["firstStart"])

        # Lineup efficiency: actual vs. the best lineup available each week.
        left_weeks = []
        for g in games:
            ps = boxes.get(key, {}).get(g["week"])
            if not ps:
                continue
            left = round(_optimal(ps) - g["score"], 2)
            bench_star = max((p for p in ps if p["slot"] == "BE"), key=lambda p: p["points"], default=None)
            left_weeks.append({"week": g["week"], "left": max(left, 0.0), "wouldHaveWon": (not g["won"]) and g["score"] + left > g["oppScore"],
                               "star": {"name": bench_star["name"], "points": bench_star["points"]} if bench_star else None})
        left_total = round(sum(w["left"] for w in left_weeks), 2)
        actual_total = round(sum(g["score"] for g in games), 2)

        # All-play: this team's score against every other score, every regular-season week.
        ap_w = ap_l = 0
        for g in reg:
            for k2, sc in week_scores[g["week"]].items():
                if k2 != key:
                    ap_w += g["score"] > sc
                    ap_l += g["score"] < sc
        ap_pct = ap_w / (ap_w + ap_l) if ap_w + ap_l else 0

        drafted = [d for d in draft_all if d["ownerKey"] == key]
        drafted_ids = {d["playerId"] for d in drafted}
        picks = [{"round": d["round"], "overall": d["overall"], "playerId": d["playerId"], "name": d["playerName"], "position": d["position"],
                  "proTeam": d["proTeam"], "seasonPoints": d.get("seasonPoints") or 0,
                  "value": round((d.get("seasonPoints") or 0) - expected(d["overall"]), 1)} for d in drafted]
        skill_picks = [p for p in picks if p["position"] not in ("K", "D/ST")]
        steal = max(skill_picks, key=lambda p: p["value"], default=None)
        bust = min((p for p in skill_picks if p["round"] <= 8), key=lambda p: p["value"], default=None)
        pickups = sorted((r for r in starters if r["playerId"] not in drafted_ids), key=lambda r: -r["points"])

        wins_over = sorted((g for g in games if g["won"]), key=lambda g: standing.index(g["oppKey"]))
        signature = wins_over[0] if wins_over else None
        if signature:
            opp_scores = [x["score"] for x in _owner_games(season, signature["oppKey"])]
            signature = {**signature, "oppSeed": standing.index(signature["oppKey"]) + 1,
                         "oppSeasonLow": signature["oppScore"] == min(opp_scores), "oppPpg": round(sum(opp_scores) / len(opp_scores), 1)}
        losses = [g for g in games if not g["won"]]
        close_losses = sorted((g for g in losses if abs(g["margin"]) <= 5), key=lambda g: abs(g["margin"]))

        vs = defaultdict(lambda: {"wins": 0, "losses": 0, "pointsFor": 0.0, "pointsAgainst": 0.0})
        for g in games:
            c = vs[g["oppKey"]]
            c["wins" if g["won"] else "losses"] += 1
            c["pointsFor"] += g["score"]
            c["pointsAgainst"] += g["oppScore"]
        nemesis_key = max(vs, key=lambda k: (vs[k]["losses"] - vs[k]["wins"], vs[k]["pointsAgainst"] - vs[k]["pointsFor"]))
        nem = vs[nemesis_key]

        history = []
        for s in seasons:
            t = next((t for t in s["teams"] if t["ownerKey"] == key), None)
            if t and (t["wins"] + t["losses"]):
                history.append({"year": s["year"], "wins": t["wins"], "losses": t["losses"], "pointsFor": t["pointsFor"],
                                "champion": (s.get("honors") or {}).get("champion") == key})
        past = [h for h in history if h["year"] != year]
        pct = lambda h: h["wins"] / (h["wins"] + h["losses"])  # noqa: E731
        this = next((h for h in history if h["year"] == year), None)

        high = max(games, key=lambda g: g["score"])
        low = min(games, key=lambda g: g["score"])
        owners[key] = {
            "ownerKey": key, "name": names.get(key, key), "teamName": team["name"], "logo": team.get("logo"),
            "wins": team["wins"], "losses": team["losses"], "seed": standing.index(key) + 1, "teams": n,
            "pointsFor": team["pointsFor"], "pointsAgainst": team["pointsAgainst"],
            "totalPoints": actual_total, "gamesPlayed": len(games), "ppg": round(actual_total / len(games), 1),
            "games": games, "results": "".join("W" if g["won"] else "L" for g in games),
            "high": high, "low": low,
            "weeklyFirsts": sum(g["leagueRank"] == 1 for g in games), "weeklyLasts": sum(g["leagueRank"] == g["leagueSize"] for g in games),
            "topHalfWeeks": sum(g["leagueRank"] <= g["leagueSize"] / 2 for g in games),
            "streaks": _streaks([g["won"] for g in reg]),
            "luck": {"allPlayWins": ap_w, "allPlayLosses": ap_l, "allPlayWinPct": round(ap_pct * 100, 1),
                     "expectedWins": round(ap_pct * len(reg), 1), "winsVsExpected": round(team["wins"] - ap_pct * len(reg), 1)},
            "closeLosses": close_losses, "closeWins": [g for g in games if g["won"] and g["margin"] <= 5],
            "signatureWin": signature, "worstLoss": min(losses, key=lambda g: g["margin"]) if losses else None,
            "biggestWin": max((g for g in games if g["won"]), key=lambda g: g["margin"], default=None),
            "nemesis": {"ownerKey": nemesis_key, "name": names.get(nemesis_key, nemesis_key), "wins": nem["wins"], "losses": nem["losses"],
                        "pointsFor": round(nem["pointsFor"], 2), "pointsAgainst": round(nem["pointsAgainst"], 2)} if nem["losses"] else None,
            "topPlayers": [_lite(r) for r in skill[:5]],
            "mvp": _lite(skill[0]) if skill else None,
            "rosterCount": len(rows), "starterCount": len(starters),
            "quarterbacks": {"list": [_lite(r, firstStart=r["firstStart"]) for r in qbs]},
            "kickers": len([r for r in starters if r["position"] == "K"]), "defenses": len([r for r in starters if r["position"] == "D/ST"]),
            "injuries": {"rosterWeeks": sum(r["injuredWeeks"] for r in rows.values()), "players": sum(1 for r in rows.values() if r["injuredWeeks"]),
                         "worst": [_lite(r) for r in sorted(rows.values(), key=lambda r: -r["injuredWeeks"])[:5] if r["injuredWeeks"]]},
            "bench": {"leftOnBench": left_total, "efficiency": round(100 * actual_total / (actual_total + left_total), 1) if actual_total else 0,
                      "worstWeek": max(left_weeks, key=lambda w: w["left"], default=None),
                      "costWins": sum(1 for w in left_weeks if w["wouldHaveWon"])},
            "draft": {"picks": picks, "steal": steal, "bust": bust},
            "pickups": {"count": len(pickups), "best": _lite(pickups[0]) if pickups else None},
            "career": {"seasons": len(history), "titles": [h["year"] for h in history if h["champion"]],
                       "rankAmongOwnSeasons": 1 + sum(1 for h in past if pct(h) > pct(this)) if this else None,
                       "worstEver": bool(this and past and all(pct(h) > pct(this) for h in past)),
                       "bestEver": bool(this and past and all(pct(h) < pct(this) for h in past)),
                       "lastYear": next(({"wins": h["wins"], "losses": h["losses"], "champion": h["champion"]} for h in past if h["year"] == year - 1), None)},
        }

    # League ranks need every team first.
    for field, getter, high_first in (
        ("pfRank", lambda o: o["pointsFor"], True), ("paRank", lambda o: o["pointsAgainst"], True),
    ):
        vals = {k: getter(o) for k, o in owners.items()}
        for k, o in owners.items():
            o[field] = _rank(vals, k, high_first)
    inj = {k: o["injuries"]["rosterWeeks"] for k, o in owners.items()}
    qbn = {k: len(o["quarterbacks"]["list"]) for k, o in owners.items()}
    rost = {k: o["rosterCount"] for k, o in owners.items()}
    wasted = {k: o["bench"]["leftOnBench"] for k, o in owners.items()}
    luck = {k: o["luck"]["winsVsExpected"] for k, o in owners.items()}
    for k, o in owners.items():
        o["injuries"]["rank"] = _rank(inj, k)
        o["injuries"]["leagueAvg"] = round(sum(inj.values()) / len(inj), 1)
        o["quarterbacks"]["rank"] = _rank(qbn, k)
        o["rosterCountRank"] = _rank(rost, k)
        o["bench"]["wastedRank"] = _rank(wasted, k)
        o["luck"]["luckyRank"] = _rank(luck, k)
        o["luck"]["unluckyRank"] = _rank(luck, k, high_is_first=False)
        o["persona"] = _persona(o, len(owners))
    return {"year": year, "throughWeek": max((g["week"] for o in owners.values() for g in o["games"]), default=0),
            "regSeasonWeeks": reg_weeks, "owners": owners}


def wrapped_headshot_rows(wrapped: dict, owner_keys: list[str]) -> list[dict]:
    """Every player whose photo a Wrapped story shows, for the owners that have one published."""
    rows: list[dict] = []
    for k in owner_keys:
        o = wrapped["owners"].get(k)
        if not o:
            continue
        rows += o["topPlayers"] + o["quarterbacks"]["list"] + o["injuries"]["worst"]
        rows += [p for p in (o["draft"]["steal"], o["draft"]["bust"], o["pickups"]["best"], o["mvp"]) if p]
    return rows
