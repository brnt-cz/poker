export interface PrizePlace {
  place: number
  percentage: number
  amount: number
}

/** Share of the prize pool for each paid place, by the number of players. */
export function payoutPercentages(playerCount: number): number[] {
  if (playerCount < 2) return []
  if (playerCount === 2) return [100]
  if (playerCount <= 4) return [65, 35]
  if (playerCount <= 6) return [50, 30, 20]
  if (playerCount <= 10) return [50, 25, 15, 10]
  return [45, 25, 15, 10, 5]
}

/** Paid places with their amounts; empty below two players or without a pool. */
export function prizePlaces(pool: number, playerCount: number): PrizePlace[] {
  if (pool <= 0) return []
  return payoutPercentages(playerCount).map((percentage, index) => ({
    place: index + 1,
    percentage,
    amount: Math.round(pool * percentage / 100),
  }))
}
