import { useState } from 'react'
import { Link } from 'react-router-dom'
import LoadError from '../components/LoadError'
import { usePlayers } from '../data/playersContext'
import type { Player } from '../types/player'
import './Players.css'

function PlayersPage() {
  const { players, countNotes, loading, error, refresh } = usePlayers()
  const [search, setSearch] = useState('')

  const query = search.trim().toLowerCase()
  const visible = players
    .filter((player) => player.name.toLowerCase().includes(query))
    .sort(byName)

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Players</h1>
        <Link className="btn btn-primary" to="/players/new">
          + Add Player
        </Link>
      </div>

      <div className="field search-field">
        <label className="visually-hidden" htmlFor="player-search">
          Search players
        </label>
        <input
          id="player-search"
          type="search"
          placeholder="Search by name or identifier"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {loading ? (
        <div className="page-panel">
          <p className="page-placeholder">Loading…</p>
        </div>
      ) : error ? (
        <LoadError message={error} onRetry={() => void refresh()} />
      ) : visible.length === 0 ? (
        <div className="page-panel">
          <p className="page-placeholder">
            {players.length === 0
              ? 'No players yet.'
              : 'No players match this search.'}
          </p>
        </div>
      ) : (
        <ul className="card-list">
          {visible.map((player) => (
            <li key={player.id}>
              <PlayerCard player={player} noteCount={countNotes(player.id)} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function PlayerCard({
  player,
  noteCount,
}: {
  player: Player
  noteCount: number
}) {
  return (
    <Link className="player-card" to={`/players/${player.id}`}>
      <span className="player-card-name">
        {player.name || 'Unnamed player'}
      </span>
      {player.tags.length > 0 && (
        <span className="tag-options">
          {player.tags.map((tag) => (
            <span className="tag" key={tag}>
              {tag}
            </span>
          ))}
        </span>
      )}
      {noteCount > 0 && (
        <span className="player-card-meta">
          {noteCount} {noteCount === 1 ? 'note' : 'notes'}
        </span>
      )}
    </Link>
  )
}

/** Alphabetical, case-insensitive. Unnamed players go last. */
function byName(a: Player, b: Player): number {
  if (!a.name && !b.name) return 0
  if (!a.name) return 1
  if (!b.name) return -1
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
}

export default PlayersPage
