"""Playoff bracket, seed profiles and championship odds for the current season.

The bracket follows ESPN's fixed format: seeds are the final regular-season order (wins, then
points for), top seeds get byes when the field is not a power of two, and later rounds pair the
winners of fixed slots (for six teams: 1 vs winner of 4/5, 2 vs winner of 3/6). Actual ESPN
results fill in each slot as games are decided.
"""
from __future__ import annotations

import math
import random
import statistics

from .common import CONSOLATION_TYPES, PLAYOFF_TYPES


def bracket_order(size: int) -> list[int]:
    """Standard seeding order, e.g. 8 -> [1, 8, 4, 5, 2, 7, 3, 6]."""
    order = [1, 2]
    while len(order) < size:
        n = len(order) * 2
        order = [x for s in order for x in (s, n + 1 - s)]
    return order[:size] if size > 1 else [1]


def round_names(rounds: int) -> list[str]:
    names = []
    for i in range(rounds):
        from_end = rounds - 1 - i
        names.append({0: "Championship", 1: "Semifinals", 2: "Quarterfinals"}.get(from_end, f"Round {i + 1}"))
    return names


def _team_scores(season: dict, owner: str, through_week: int | None = None) -> list[tuple[int, float]]:
    out = []
    for m in season["matchups"]:
        if not m["decided"] or (through_week is not None and m["week"] > through_week):
            continue
        for side in ("home", "away"):
            if m[side]["ownerKey"] == owner:
                out.append((m["week"], m[side]["score"]))
    return sorted(out)


def score_model(season: dict, owner: str, through_week: int | None = None) -> tuple[float, float]:
    """Expected weekly score and spread: season average blended with the last four weeks."""
    scores = [s for _, s in _team_scores(season, owner, through_week)]
    if not scores:
        return 100.0, 22.0
    season_avg = sum(scores) / len(scores)
    recent = scores[-4:]
    mu = 0.6 * season_avg + 0.4 * (sum(recent) / len(recent))
    sd = statistics.pstdev(scores) if len(scores) > 1 else 22.0
    return round(mu, 2), round(max(sd, 15.0), 2)


def win_prob(a: tuple[float, float], b: tuple[float, float]) -> float:
    z = (a[0] - b[0]) / math.sqrt(a[1] ** 2 + b[1] ** 2)
    return 0.5 * (1 + math.erf(z / math.sqrt(2)))


def _seed_profile(season: dict, owner: str, standings: list[dict], playoff_keys: set, careers: dict, h2h: dict, names: dict) -> dict:
    reg = season["regSeasonWeeks"]
    games = []
    for m in sorted(season["matchups"], key=lambda m: m["week"]):
        if m["type"] != "NONE" or not m["decided"] or m["week"] > reg:
            continue
        for me, opp in (("home", "away"), ("away", "home")):
            if m[me]["ownerKey"] == owner:
                res = "T" if m["winnerKey"] is None else ("W" if m["winnerKey"] == owner else "L")
                games.append({"week": m["week"], "opp": m[opp]["ownerKey"], "score": m[me]["score"], "oppScore": m[opp]["score"], "result": res})
    results = "".join(g["result"] for g in games)
    longest = cur = 0
    for r in results:
        cur = cur + 1 if r == "W" else 0
        longest = max(longest, cur)
    streak_type = results[-1] if results else ""
    streak_len = len(results) - len(results.rstrip(streak_type)) if results else 0
    pf_rank = sorted(standings, key=lambda r: -r["pointsFor"]).index(next(r for r in standings if r["ownerKey"] == owner)) + 1
    vs_po = [g for g in games if g["opp"] in playoff_keys and g["opp"] != owner]
    best = max(games, key=lambda g: g["score"], default=None)
    worst = min(games, key=lambda g: g["score"], default=None)
    c = careers.get(owner, {})
    first_half = results[: len(results) // 2]
    return {
        "results": results,
        "firstHalf": f"{first_half.count('W')}-{first_half.count('L')}",
        "secondHalf": f"{results[len(results)//2:].count('W')}-{results[len(results)//2:].count('L')}",
        "last5": f"{results[-5:].count('W')}-{results[-5:].count('L')}",
        "longestWinStreak": longest,
        "streak": f"{streak_type}{streak_len}" if streak_type else "",
        "pfRank": pf_rank,
        "ppg": round(sum(g["score"] for g in games) / len(games), 2) if games else 0,
        "vsPlayoffTeams": f"{sum(g['result']=='W' for g in vs_po)}-{sum(g['result']=='L' for g in vs_po)}",
        "high": {"score": best["score"], "week": best["week"]} if best else None,
        "low": {"score": worst["score"], "week": worst["week"]} if worst else None,
        "titles": c.get("titles", []),
        "finals": c.get("finalsApps", []),
        "careerPlayoffRecord": f"{c.get('playoffWins', 0)}-{c.get('playoffLosses', 0)}",
        "playoffApps": len([y for y in c.get("playoffApps", []) if y != season["year"]]),
    }


def _h2h(h2h: dict, a: str, b: str, season: dict, through_week: int | None = None) -> dict:
    """Career series between a and b as of `through_week` (later games this season are backed out)."""
    cell = (h2h or {}).get(a, {}).get(b) or {}
    wins, losses = cell.get("wins", 0), cell.get("losses", 0)
    po_wins, po_losses = cell.get("playoffWins", 0), cell.get("playoffLosses", 0)
    this_year = []
    for m in season["matchups"]:
        if m["decided"] and {m["home"]["ownerKey"], m["away"]["ownerKey"]} == {a, b}:
            sa = m["home"]["score"] if m["home"]["ownerKey"] == a else m["away"]["score"]
            sb = m["away"]["score"] if m["home"]["ownerKey"] == a else m["home"]["score"]
            if through_week is not None and m["week"] > through_week:
                won, lost = m["winnerKey"] == a, m["winnerKey"] == b
                if m.get("type") not in ("LOSERS_CONSOLATION_LADDER", "WINNERS_CONSOLATION_LADDER"):
                    wins, losses = wins - won, losses - lost
                if m.get("type") in PLAYOFF_TYPES:
                    po_wins, po_losses = po_wins - won, po_losses - lost
                continue
            this_year.append({"week": m["week"], "winnerKey": m["winnerKey"], "aScore": sa, "bScore": sb})
    return {"wins": wins, "losses": losses, "playoffWins": po_wins, "playoffLosses": po_losses, "thisSeason": this_year}


def _short(label: str) -> str:
    """'(4) Kevin' -> 'Kevin'; nested 'Winner of A / B' labels are kept as-is."""
    return label.split(" ", 1)[1] if label.startswith("(") else label


def build_bracket(season: dict, names: dict, teams: dict, standings: list[dict], careers: dict, h2h: dict,
                  through_week: int | None = None, sims: int = 20000, seed: int = 11) -> dict | None:
    """Bracket state after `through_week` (default: everything decided), with odds for what's left."""
    n = season.get("playoffTeamCount") or 0
    reg = season["regSeasonWeeks"]
    if n < 2 or len(standings) < n:
        return None
    rounds = math.ceil(math.log2(n))
    size = 2 ** rounds
    seeds = [r["ownerKey"] for r in standings[:n]]
    seed_of = {k: i + 1 for i, k in enumerate(seeds)}
    limit = through_week if through_week is not None else 10 ** 6
    playoff_games = {}
    for m in season["matchups"]:
        if m["type"] in PLAYOFF_TYPES and m["week"] > reg:
            playoff_games[(m["week"], frozenset((m["home"]["ownerKey"], m["away"]["ownerKey"])))] = m

    def team(k):
        t = teams.get(k, {})
        return {"ownerKey": k, "seed": seed_of.get(k), "name": names.get(k, k), "teamName": t.get("name", ""), "logo": t.get("logo")}

    order = bracket_order(size)
    slots = [seeds[s - 1] if s <= n else None for s in order]  # None = bye
    out_rounds = []
    labels = [f"({s}) {names.get(seeds[s-1], seeds[s-1])}" if s <= n else "Bye" for s in order]
    rnames = round_names(rounds)
    losers_semis = []
    for r in range(rounds):
        week = reg + 1 + r
        games, nxt, nxt_labels = [], [], []
        for i in range(0, len(slots), 2):
            a, b = slots[i], slots[i + 1]
            la, lb = labels[i], labels[i + 1]
            if r == 0 and (a is None or b is None):  # bye (only possible in the first round)
                adv = a or b
                nxt.append(adv)
                nxt_labels.append(la if a else lb)
                if adv:
                    games.append({"round": r, "week": week, "bye": True, "top": team(adv), "bottom": None})
                continue
            m = playoff_games.get((week, frozenset((a, b)))) if a and b else None
            decided = bool(m and m["decided"] and m["week"] <= limit)
            g = {"round": r, "week": week, "bye": False, "matchupId": m["id"] if m else None,
                 "top": team(a) if a else {"placeholder": la}, "bottom": team(b) if b else {"placeholder": lb},
                 "decided": decided, "winnerKey": m["winnerKey"] if decided else None}
            if decided:
                g["top"]["score"] = m["home"]["score"] if m["home"]["ownerKey"] == a else m["away"]["score"]
                g["bottom"]["score"] = m["away"]["score"] if m["home"]["ownerKey"] == a else m["home"]["score"]
            games.append(g)
            winner = g["winnerKey"] if decided else None
            nxt.append(winner or "")  # "" = not decided yet (distinct from a first-round bye)
            if winner and r == rounds - 2:
                losers_semis.append(b if winner == a else a)
            if winner:
                nxt_labels.append(f"({seed_of[winner]}) {names.get(winner, winner)}")
            elif la.startswith("(") and lb.startswith("("):
                nxt_labels.append(f"Winner of {_short(la)} / {_short(lb)}")
            else:
                nxt_labels.append(f"{rnames[r].rstrip('s')} {len([x for x in games if not x.get('bye')])} winner")
        out_rounds.append({"index": r, "name": rnames[r], "week": week, "games": [g for g in games if not g.get("bye")],
                           "byes": [g["top"] for g in games if g.get("bye")]})
        slots, labels = nxt, nxt_labels
    champion = slots[0] or None if slots else None

    third = None
    if rounds >= 2:
        week = reg + rounds
        m = next((x for x in season["matchups"] if x["week"] == week and x["type"] in CONSOLATION_TYPES and len(losers_semis) == 2
                  and {x["home"]["ownerKey"], x["away"]["ownerKey"]} == set(losers_semis)), None)
        decided = bool(m and m["decided"] and m["week"] <= limit)
        third = {"week": week, "teams": [team(k) for k in losers_semis], "decided": decided,
                 "winnerKey": m["winnerKey"] if decided else None, "matchupId": m["id"] if m else None}

    # Monte Carlo over whatever is still undecided
    model = {k: score_model(season, k, through_week) for k in seeds}
    rng = random.Random(seed)
    reach = {k: [0] * (rounds + 1) for k in seeds}  # reach[k][r] = times alive entering round r; [rounds] = champion
    start = [seeds[s - 1] if s <= n else None for s in order]
    for _ in range(sims):
        alive = start[:]
        for r in range(rounds):
            for k in alive:
                if k:
                    reach[k][r] += 1
            week = reg + 1 + r
            nxt = []
            for i in range(0, len(alive), 2):
                a, b = alive[i], alive[i + 1]
                if a is None or b is None:
                    nxt.append(a or b)
                    continue
                m = playoff_games.get((week, frozenset((a, b))))
                if m and m["decided"] and m["week"] <= limit:
                    nxt.append(m["winnerKey"])
                    continue
                sa = rng.gauss(*model[a])
                sb = rng.gauss(*model[b])
                nxt.append(a if sa >= sb else b)
            alive = nxt
        if alive[0]:
            reach[alive[0]][rounds] += 1
    odds = []
    for k in seeds:
        row = {**team(k), "projected": model[k][0], "spread": model[k][1]}
        for r in range(1, rounds + 1):
            label = "title" if r == rounds else ("final" if r == rounds - 1 else ("semis" if r == rounds - 2 else f"round{r+1}"))
            row[label] = round(100 * reach[k][r] / sims, 1)
        odds.append(row)
    odds.sort(key=lambda r: (-r["title"], r["seed"]))

    matchups = []
    for rd in out_rounds:
        for g in rd["games"]:
            if g["top"].get("ownerKey") and g["bottom"].get("ownerKey"):
                a, b = g["top"]["ownerKey"], g["bottom"]["ownerKey"]
                matchups.append({"week": rd["week"], "round": rd["name"], "a": a, "b": b, "decided": g["decided"],
                                 "aProjected": model[a][0], "bProjected": model[b][0], "aWinProb": round(100 * win_prob(model[a], model[b]), 1),
                                 "h2h": _h2h(h2h, a, b, season, through_week)})
    playoff_keys = set(seeds)
    return {
        "year": season["year"], "teamCount": n, "rounds": out_rounds, "thirdPlace": third,
        "champion": team(champion) if champion else None,
        "seeds": [{**team(k), "wins": next(r["wins"] for r in standings if r["ownerKey"] == k),
                   "losses": next(r["losses"] for r in standings if r["ownerKey"] == k),
                   "pointsFor": next(r["pointsFor"] for r in standings if r["ownerKey"] == k),
                   "profile": _seed_profile(season, k, standings, playoff_keys, careers, h2h, names)} for k in seeds],
        "odds": odds, "matchups": matchups, "throughWeek": through_week,
        "method": f"{sims:,} simulated brackets. Each team's weekly score is drawn from a normal distribution centered on its season average blended with its last four weeks (60/40), with its own season-long spread; decided games use the actual result.",
    }
