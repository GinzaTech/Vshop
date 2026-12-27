import { getMockMatchDetail, mockMatchDetail, mockMatchHistory } from "~/mocks/match-ui";

describe("history demo navigation", () => {
  it.each(mockMatchHistory)("opens the detail belonging to $MatchID", record => {
    const stats = record.stats!;
    const detail = getMockMatchDetail(record.MatchID);
    const { match, players, currentPlayerId, playerRefs, playerPerformance, rounds, economy } = detail;
    const me = players.find(player => player.isCurrentUser)!;
    const result = stats.won ? "win" : "loss";
    expect(match).toMatchObject({
      id: record.MatchID, mode: stats.gameMode, mapName: stats.mapName, result,
      teamAScore: stats.roundsWon, teamBScore: stats.roundsLost,
      winningTeam: stats.won ? "A" : "B",
    });
    expect(Date.parse(match.startedAt)).toBe(record.GameStartTime);
    expect(rounds).toHaveLength(stats.roundsPlayed);
    expect(rounds.filter(round => round.winningTeam === "A")).toHaveLength(match.teamAScore);
    expect(rounds.at(-1)?.winningTeam).toBe(match.winningTeam);
    expect(economy).toHaveLength(rounds.length);
    rounds.forEach(({ roundNumber, winningTeam, outcome }, index) => {
      expect(economy[index]).toMatchObject({ roundNumber, winningTeam, outcome });
    });

    const { kills, deaths, assists, kd, adr, acs, headshotPercent } = stats;
    expect(me).toMatchObject({
      playerId: currentPlayerId, team: "A", kills, deaths, assists, kd, adr, acs,
      headshotPercent, plusMinus: kills - deaths, rank: { name: stats.rankName },
      agent: { name: stats.agentName, iconUrl: stats.agentIcon },
    });
    expect(players.filter(player => player.acs > acs)).toHaveLength(stats.placement - 1);
    expect(playerRefs.find(player => player.isCurrentUser)?.agentName).toBe(stats.agentName);
    const performance = playerPerformance[currentPlayerId];
    expect(performance.summary).toMatchObject({
      agentName: stats.agentName, agentFullImageUrl: stats.agentPortrait,
      kills, deaths, assists, kd, adr, averageScore: acs,
    });
    const { attack, defense } = performance.sideStats;
    expect(attack.kills + defense.kills).toBe(kills);
    expect(attack.deaths + defense.deaths).toBe(deaths);
    expect(attack.assists + defense.assists).toBe(assists);
    expect(performance.weapons.reduce((sum, weapon) => sum + weapon.kills, 0)).toBe(kills);
    const events = rounds.flatMap(round => round.events).filter(event => event.type === "kill");
    expect(events.filter(event => event.actorPlayerId === currentPlayerId)).toHaveLength(kills);
    expect(events.filter(event => event.targetPlayerId === currentPlayerId)).toHaveLength(deaths);
    expect(events.filter(event => event.assistantPlayerIds?.includes(currentPlayerId))).toHaveLength(assists);
    expect(events.every(event => event.actorPlayerId !== event.targetPlayerId)).toBe(true);
  });

  it("preserves the original standalone demo when the ID is not a history entry", () => {
    expect(getMockMatchDetail("unrelated")).toBe(mockMatchDetail);
    expect(mockMatchDetail.rounds).toHaveLength(25);
    expect(mockMatchDetail.match.teamAScore).toBe(14);
  });
});
