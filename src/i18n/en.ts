export default {
  common: {
    confirm: 'Confirm',
    cancel: 'Cancel',
    reset: 'Reset',
    save: 'Save',
    add: 'Add',
    remove: 'Remove',
    restore: 'Restore'
  },
  timer: {
    level: 'Level',
    break: 'BREAK'
  },
  blinds: {
    title: 'Blinds',
    nextLevel: 'Next level',
    next: 'Next',
    ante: 'Ante',
    sb: 'SB',
    bb: 'BB',
    breaks: 'Breaks',
    addLevel: '+ Level',
    addBreak: '+ Break'
  },
  players: {
    title: 'Players',
    namePlaceholder: 'Player name',
    noPlayers: 'No players',
    chips: 'chips',
    bust: 'Bust',
    rebuy: 'Rebuy',
    buyinCount: '{count}x buyin',
    removeTitle: 'Remove player',
    removeConfirm: 'Are you sure you want to remove player "{name}"?',
    editName: 'Edit name',
    reorder: 'Drag to change the seating order'
  },
  payouts: {
    title: 'Payouts',
    minPlayers: 'Min. 2 players to calculate'
  },
  deal: {
    button: 'Deal',
    title: 'Deal',
    intro: '{amount} is split among {count} players. Enter their current chip counts.',
    stack: 'Chips',
    chipsInPlay: '{chips} chips in play',
    under: '{chips} fewer entered',
    over: '{chips} more entered',
    mismatchHint: 'Fine if chips were changed up meanwhile – the deal goes by the share of the entered stacks.',
    icm: 'ICM',
    chip: 'Chip chop',
    icmHint: "By each player's chance to finish in each paid place, estimated from the chip counts. Fairer to short stacks.",
    chipHint: 'Everyone gets the lowest prize still in play and the rest is split by the share of the chips. Favours the chip leader.',
    pickColumn: 'Tap a column to pick its method.',
    confirmWith: 'Close the deal ({method})',
    label: 'Deal ({method})',
    cancel: 'Cancel deal',
    cancelConfirm: 'The tournament goes on and the payouts follow the places again.'
  },
  settings: {
    title: 'Settings',
    tournament: 'Tournament',
    buyin: 'Buy-in',
    bounty: 'Bounty',
    startingStack: 'Starting stack',
    levelDuration: 'Level duration (min)',
    breakDuration: 'Break duration (min)',
    ante: 'Ante',
    rebuy: 'Rebuy',
    maxRebuys: 'Max rebuys',
    rebuyMinutes: 'Rebuy time (min)',
    chipBreakdown: 'Chip breakdown',
    total: 'Total',
    language: 'Language',
    currency: 'Currency',
    perPlayers: 'for {count} players',
    applyCalculatedStack: 'Use as stack',
    applyCalculatedStackHint: 'Set starting stack based on chip distribution',
    stackNotComposable: 'The chip set cannot make a stack of {stack} for {count} players. The closest lower total is {total}.'
  },
  chips: {
    title: 'Chips',
    addChip: 'Add chip',
    restoreDefault: 'Restore default',
    removeTitle: 'Remove chip',
    removeConfirm: 'Are you sure you want to remove chip "{label}"?',
    restoreTitle: 'Restore default chips',
    restoreConfirm: 'Are you sure you want to restore default chip settings?',
    remember: 'Remember',
    remembered: 'Remembered',
    rememberTitle: 'Saves this chip set. Reset and a new tournament go back to it.',
    restorePreset: 'Restore the remembered set',
    restorePresetConfirm: 'Are you sure you want to restore the remembered chip set?',
    value: 'Value',
    count: 'Count'
  },
  colors: {
    white: 'White',
    red: 'Red',
    blue: 'Blue',
    green: 'Green',
    black: 'Black',
    purple: 'Purple',
    yellow: 'Yellow',
    orange: 'Orange',
    pink: 'Pink',
    gray: 'Gray',
    turquoise: 'Turquoise',
    brown: 'Brown'
  },
  structure: {
    title: 'Blinds',
    resetTitle: 'Restore default structure',
    resetConfirm: 'Are you sure you want to restore default blind structure? All changes will be lost.',
    removeLevel: 'Remove level',
    removeBreak: 'break'
  },
  resetAll: {
    title: 'Reset all',
    confirm: 'Are you sure you want to reset the entire tournament? All players, settings and structure will be deleted.'
  },
  stats: {
    players: 'Players',
    avgStack: 'Avg Stack',
    chips: 'Chips',
    prize: 'Prize'
  },
  wakeLock: {
    enabled: 'Screen will stay on',
    disabled: 'Allow screen lock'
  },
  controls: {
    prevLevel: 'Previous level',
    nextLevel: 'Next level',
    start: 'Start',
    pause: 'Pause'
  },
  debug: {
    title: 'Debug sounds'
  },
  help: {
    title: 'Poker Hand Rankings',
    hands: {
      royalFlush: { name: 'Royal Flush', desc: 'A, K, Q, J, 10 of the same suit' },
      straightFlush: { name: 'Straight Flush', desc: '5 cards in sequence, same suit' },
      fourOfAKind: { name: 'Four of a Kind', desc: '4 cards of the same rank' },
      fullHouse: { name: 'Full House', desc: 'Three of a kind + a pair' },
      flush: { name: 'Flush', desc: '5 cards of the same suit' },
      straight: { name: 'Straight', desc: '5 cards in sequence' },
      threeOfAKind: { name: 'Three of a Kind', desc: '3 cards of the same rank' },
      twoPair: { name: 'Two Pair', desc: '2 different pairs' },
      onePair: { name: 'One Pair', desc: '2 cards of the same rank' },
      highCard: { name: 'High Card', desc: 'No combination' }
    }
  }
}
