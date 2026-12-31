"""Season Wrapped: per-owner story stats on a tiny hand-built season."""
from stats.wrapped import _optimal, build_wrapped, wrapped_headshot_rows


def player(pid, name, pos, slot, pts, status="ACTIVE"):
    return {"playerId": pid, "name": name, "position": pos, "proTeam": "NYG", "slot": slot, "points": pts, "injuryStatus": status}


def game(week, home, away, hs, as_, kind="NONE"):
    return {"id": f"w{week}-{home}", "week": week, "decided": True, "type": kind,
            "home": {"ownerKey": home, "score": hs}, "away": {"ownerKey": away, "score": as_},
            "winnerKey": home if hs > as_ else away}


def season():
    teams = [{"teamId": i, "ownerKey": k, "name": f"Team {k}", "logo": None, "wins": w, "losses": l, "pointsFor": pf, "pointsAgainst": pa}
             for i, (k, w, l, pf, pa) in enumerate([("a", 0, 2, 150, 230), ("b", 2, 0, 230, 150), ("c", 1, 1, 190, 185), ("d", 1, 1, 185, 190)], start=1)]
    a_w1 = [player(1, "Hurt Qb", "QB", "QB", 20), player(2, "Star Wr", "WR", "WR", 30), player(3, "Flex Rb", "RB", "RB/WR/TE", 20),
            player(4, "Bench Wr", "WR", "BE", 25), player(5, "Bust Wr", "WR", "BE", 0, "OUT")]
    a_w2 = [player(6, "Backup Qb", "QB", "QB", 10), player(2, "Star Wr", "WR", "WR", 40), player(3, "Flex Rb", "RB", "RB/WR/TE", 30),
            player(1, "Hurt Qb", "QB", "IR", 0, "INJURY_RESERVE"), player(5, "Bust Wr", "WR", "BE", 0, "OUT")]
    other = [player(9, "Other Qb", "QB", "QB", 50)]
    return {
        "year": 2026, "regSeasonWeeks": 2, "teams": teams,
        "matchups": [game(1, "a", "b", 70, 110), game(1, "c", "d", 100, 85), game(2, "b", "a", 120, 80), game(2, "d", "c", 100, 90)],
        "boxscores": {"1": [{"teamId": 1, "players": a_w1}, {"teamId": 2, "players": other}],
                      "2": [{"teamId": 1, "players": a_w2}, {"teamId": 2, "players": other}]},
        "draft": [{"ownerKey": "a", "round": 1, "overall": 1, "playerId": 5, "playerName": "Bust Wr", "position": "WR", "proTeam": "NYG", "seasonPoints": 0},
                  {"ownerKey": "b", "round": 1, "overall": 2, "playerId": 9, "playerName": "Other Qb", "position": "QB", "proTeam": "NYG", "seasonPoints": 100},
                  {"ownerKey": "a", "round": 2, "overall": 8, "playerId": 2, "playerName": "Star Wr", "position": "WR", "proTeam": "NYG", "seasonPoints": 70}],
    }


def test_optimal_lineup_fills_fixed_slots_before_flex():
    week1 = season()["boxscores"]["1"][0]["players"]
    # QB 20 + best WR 30 + flex takes the 25-point bench WR over the 20-point RB.
    assert _optimal(week1) == 75


def test_wrapped_story_stats():
    s = season()
    w = build_wrapped(s, [s], {"a": "Al", "b": "Bo", "c": "Cy", "d": "Di"})
    assert w["year"] == 2026 and w["throughWeek"] == 2
    a = w["owners"]["a"]
    assert (a["wins"], a["losses"], a["seed"], a["results"]) == (0, 2, 4, "LL")
    assert a["totalPoints"] == 150 and a["ppg"] == 75
    assert a["low"]["week"] == 1 and a["low"]["leagueRank"] == 4 and a["weeklyLasts"] == 2
    assert a["mvp"]["name"] == "Star Wr" and a["mvp"]["points"] == 70 and a["mvp"]["best"] == {"points": 40, "week": 2}
    assert [q["name"] for q in a["quarterbacks"]["list"]] == ["Hurt Qb", "Backup Qb"]
    assert a["quarterbacks"]["rank"] == 1
    # Bust Wr was out both weeks, Hurt Qb on IR in week 2.
    assert a["injuries"]["rosterWeeks"] == 3 and a["injuries"]["rank"] == 1 and a["injuries"]["worst"][0]["name"] == "Bust Wr"
    assert a["bench"]["leftOnBench"] == 5 and a["bench"]["worstWeek"]["star"]["name"] == "Bench Wr"
    assert a["draft"]["steal"]["name"] == "Star Wr" and a["draft"]["bust"]["name"] == "Bust Wr"
    assert a["pickups"]["best"]["name"] == "Flex Rb"
    assert a["signatureWin"] is None and a["nemesis"]["ownerKey"] == "b" and a["nemesis"]["losses"] == 2
    assert a["luck"]["allPlayWins"] == 0 and a["streaks"]["openedWith"] == {"won": False, "length": 2}
    assert a["persona"]["name"]
    b = w["owners"]["b"]
    assert b["signatureWin"]["oppKey"] == "a" and b["pfRank"] == 1 and b["closeLosses"] == []
    rows = wrapped_headshot_rows(w, ["a", "nobody"])
    assert {r["name"] for r in rows} >= {"Star Wr", "Hurt Qb", "Bust Wr"}
