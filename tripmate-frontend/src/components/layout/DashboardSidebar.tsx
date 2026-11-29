import { Link, useLocation } from 'react-router-dom'
import {
  Home,
  Compass,
  Calendar,
  Briefcase,
  Heart,
  Bell,
  User,
  Settings,
  HelpCircle,
  Bot,
  ArrowRight,
  X,
} from 'lucide-react'
import { ROUTES } from '@/constants/routes'
import { TripMateLogo } from '@/components/common/TripMateLogo'

interface DashboardSidebarProps {
  isOpen?: boolean
  onClose?: () => void
  onOpenAiPlanner?: () => void
}

export function DashboardSidebar({ isOpen = false, onClose, onOpenAiPlanner }: DashboardSidebarProps) {
  const location = useLocation()

  const navItems = [
    { label: 'Home', icon: Home, path: ROUTES.HOME },
    { label: 'Explore', icon: Compass, path: ROUTES.PROPERTIES },
    { label: 'Bookings', icon: Calendar, path: ROUTES.MY_TRIPS },
    { label: 'My Trips', icon: Briefcase, path: ROUTES.MY_TRIPS },
    { label: 'Favorites', icon: Heart, path: '#favorites' },
    { label: 'Notifications', icon: Bell, path: '#notifications', badge: 3 },
    { label: 'Profile', icon: User, path: ROUTES.PROFILE },
    { label: 'Settings', icon: Settings, path: '#settings' },
    { label: 'Help & Support', icon: HelpCircle, path: '#help' },
  ]

  const handleAiPlannerClick = () => {
    if (onClose) onClose()
    if (onOpenAiPlanner) {
      onOpenAiPlanner()
    } else {
      window.dispatchEvent(new CustomEvent('tripmate:open-ai-planner'))
    }
  }

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && <div className="sidebar-mobile-overlay" onClick={onClose} />}

      <aside className={`dashboard-sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        {/* Sidebar Header with Brand */}
        <div className="sidebar-header">
          <Link to={ROUTES.HOME} className="sidebar-brand" onClick={onClose}>
            <TripMateLogo variant="white" size="sm" />
          </Link>
          {onClose && (
            <button
              type="button"
              className="sidebar-close-btn mobile-only"
              onClick={onClose}
              aria-label="Close sidebar"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path

            return (
              <Link
                key={item.label}
                to={item.path}
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                onClick={onClose}
              >
                <Icon size={19} className="nav-item-icon" />
                <span className="nav-item-label">{item.label}</span>
                {item.badge && <span className="nav-item-badge">{item.badge}</span>}
              </Link>
            )
          })}
        </nav>

        {/* Bottom AI Trip Planner Card */}
        <div className="sidebar-footer-card">
          <div className="ai-card-content">
            <div className="ai-icon-bubble">
              <Bot size={22} className="ai-card-bot-icon" />
            </div>
            <h4 className="ai-card-title">Plan Your Next Trip with AI</h4>
            <p className="ai-card-subtitle-text">
              Get personalized itineraries, hotel & restaurant suggestions, and more.
            </p>
            <button
              type="button"
              className="ai-planner-btn"
              onClick={handleAiPlannerClick}
            >
              <span>Try AI Trip Planner</span>
              <ArrowRight size={14} className="arrow" />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}

