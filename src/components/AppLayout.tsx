import { Outlet } from 'react-router-dom'
import BottomNav from './BottomNav'
import './AppLayout.css'

function AppLayout() {
  return (
    <div className="app-shell">
      <main className="app-content">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}

export default AppLayout
