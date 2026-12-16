// PD for climbing from `from` (undefined: not owned yet) to `to`, paying for every rank on the way.
export const upgradeCost = <Rank extends string>(
  ranks: readonly Rank[],
  costs: Record<Rank, number>,
  from: Rank | undefined,
  to: Rank,
): number =>
  ranks
    .slice(from === undefined ? 0 : ranks.indexOf(from) + 1, ranks.indexOf(to) + 1)
    .reduce((sum, rank) => sum + costs[rank], 0)
