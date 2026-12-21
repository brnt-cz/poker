import type { Deal } from '@/types/poker'

export type DealMethod = Deal['method']

/**
 * Expected prize of each player by the Independent Chip Model
 * (Malmuth-Harville): the chance to finish first is the share of the chips,
 * and the places below are filled the same way among those left.
 *
 * `prizes[k]` is the prize for place k + 1 among these players. Only the paid
 * places are walked, so a big field with few prizes stays cheap. (PKR-23)
 */
export function icmEquity(stacks: readonly number[], prizes: readonly number[]): number[] {
  const n = stacks.length
  const paidPlaces = Math.min(n, prizes.length)
  const memo = new Map<number, number[]>()

  const solve = (mask: number, place: number): number[] => {
    const result = new Array<number>(n).fill(0)
    if (place >= paidPlaces) return result
    const cached = memo.get(mask)
    if (cached) return cached

    let total = 0
    for (let i = 0; i < n; i++) if (mask & (1 << i)) total += stacks[i]!
    for (let i = 0; i < n; i++) {
      if (!(mask & (1 << i))) continue
      const chance = stacks[i]! / total
      result[i]! += chance * prizes[place]!
      const rest = solve(mask & ~(1 << i), place + 1)
      for (let j = 0; j < n; j++) result[j]! += chance * rest[j]!
    }
    memo.set(mask, result)
    return result
  }

  return solve((1 << n) - 1, 0)
}

/**
 * Chip chop: everyone is guaranteed the smallest prize still in play and the
 * rest is split by the share of the chips.
 */
export function chipChopEquity(stacks: readonly number[], prizes: readonly number[]): number[] {
  const n = stacks.length
  const inPlay = prizes.slice(0, n)
  const floor = inPlay.length === n ? Math.min(...inPlay) : 0
  const rest = inPlay.reduce((sum, prize) => sum + prize, 0) - floor * n
  const totalChips = stacks.reduce((sum, stack) => sum + stack, 0)
  return stacks.map(stack => floor + rest * stack / totalChips)
}

/**
 * Whole amounts that add up to the prizes in play: each share is rounded and
 * whatever rounding leaves over goes to the chip leader.
 */
export function calculateDeal(
  stacks: readonly number[],
  prizes: readonly number[],
  method: DealMethod,
): number[] {
  if (stacks.length === 0) return []
  const equity = method === 'icm' ? icmEquity(stacks, prizes) : chipChopEquity(stacks, prizes)
  const total = prizes.slice(0, stacks.length).reduce((sum, prize) => sum + prize, 0)
  const amounts = equity.map(value => Math.round(value))
  const leader = stacks.indexOf(Math.max(...stacks))
  amounts[leader]! += total - amounts.reduce((sum, amount) => sum + amount, 0)
  return amounts
}
