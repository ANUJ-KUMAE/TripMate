import { Outlet } from 'react-router-dom'
import { DashboardSidebar } from './DashboardSidebar'
import { DashboardHeader } from './DashboardHeader'

export function DashboardLayout() {
  return (
    <div className="dashboard-shell">
      {/* Sidebar */}
      <DashboardSidebar />

      {/* Main Content Viewport */}
      <div className="dashboard-container">
        {/* Top Header */}
        <DashboardHeader />

        {/* Dynamic Page Content */}
        <main className="dashboard-content-viewport">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

