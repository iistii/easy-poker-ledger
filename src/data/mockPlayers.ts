import type { Player, PlayerNote } from '../types/player'

/**
 * UNUSED. Kept only as reference sample data.
 *
 * Players and notes now come from Supabase; PlayersProvider does not import
 * this file and nothing here is ever written to the database. Safe to delete.
 *
 * Some of these names look like names used in mock sessions. That resemblance
 * is coincidental — there is no technical link of any kind between the two.
 */
export const mockPlayers: Player[] = [
  {
    id: 'player-1',
    name: 'Max',
    tags: ['Tight', 'Aggressive', 'Bluffy'],
    createdAt: '2026-07-14T18:20:00.000Z',
    updatedAt: '2026-08-09T09:05:00.000Z',
  },
  {
    id: 'player-2',
    name: 'Guy with beard',
    tags: ['Calling Station', 'Recreational'],
    createdAt: '2026-07-28T21:40:00.000Z',
    updatedAt: '2026-07-28T21:40:00.000Z',
  },
  {
    id: 'player-3',
    name: 'Sasha red cap',
    tags: ['Loose', 'Tricky'],
    createdAt: '2026-08-03T20:10:00.000Z',
    updatedAt: '2026-08-03T20:10:00.000Z',
  },
]

export const mockPlayerNotes: PlayerNote[] = [
  {
    id: 'note-1',
    playerId: 'player-1',
    text: 'Three-bets a lot from the button, but folds to a four-bet almost every time.',
    attachments: [],
    createdAt: '2026-07-14T18:25:00.000Z',
    updatedAt: '2026-07-14T18:25:00.000Z',
    sortOrder: 0,
  },
  {
    id: 'note-2',
    playerId: 'player-1',
    text: 'Slows right down with a made hand. Long tank usually means he is strong.',
    attachments: ['river-spot.jpg'],
    createdAt: '2026-08-02T22:15:00.000Z',
    updatedAt: '2026-08-02T22:15:00.000Z',
    sortOrder: 1,
  },
  {
    id: 'note-3',
    playerId: 'player-1',
    text: 'Tilts after losing a big pot. Worth staying in hands with him for the next orbit.',
    attachments: [],
    createdAt: '2026-08-09T09:05:00.000Z',
    updatedAt: '2026-08-09T09:05:00.000Z',
    sortOrder: 2,
  },
  {
    id: 'note-4',
    playerId: 'player-2',
    text: 'Calls any single bet with any pair. Never bluffs, so a raise from him means it.',
    attachments: [],
    createdAt: '2026-07-28T21:45:00.000Z',
    updatedAt: '2026-07-28T21:45:00.000Z',
    sortOrder: 0,
  },
  {
    id: 'note-5',
    playerId: 'player-3',
    text: 'Opens far too many hands early, tightens up once he is losing.',
    attachments: [],
    createdAt: '2026-08-03T20:15:00.000Z',
    updatedAt: '2026-08-03T20:15:00.000Z',
    sortOrder: 0,
  },
  {
    id: 'note-6',
    playerId: 'player-3',
    text: 'Likes small blocking bets on the river. Raising them works more often than not.',
    attachments: [],
    createdAt: '2026-08-03T20:18:00.000Z',
    updatedAt: '2026-08-03T20:18:00.000Z',
    sortOrder: 1,
  },
]
