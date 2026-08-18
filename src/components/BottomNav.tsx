import { NavLink } from 'react-router-dom'
import './BottomNav.css'

const navItems = [
  { to: '/', label: 'Home' },
  { to: '/sessions', label: 'Sessions' },
  { to: '/players', label: 'Players' },
  { to: '/statistics', label: 'Stats' },
  { to: '/settings', label: 'Settings' },
]

function BottomNav() {
  return (
    <nav className="bottom-nav">
      <ul className="bottom-nav-list">
        {navItems.map((item) => (
          <li key={item.to} className="bottom-nav-item">
            <NavLink
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                isActive ? 'bottom-nav-link is-active' : 'bottom-nav-link'
              }
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default BottomNav
