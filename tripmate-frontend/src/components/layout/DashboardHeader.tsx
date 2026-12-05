import { useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, Bell, ChevronDown, LogOut, User as UserIcon, Briefcase } from 'lucide-react'
import { ROUTES } from '@/constants/routes'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { logoutUser } from '@/features/auth/slices/authSlice'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { useClickOutside } from '@/hooks/useClickOutside'
import { getUserInitials } from '@/utils/userDisplay'

export function DashboardHeader() {
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const menuRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const dispatch = useAppDispatch()

  const { profile } = useAppSelector((state) => state.user)
  const { isAuthenticated, user } = useAppSelector((state) => state.auth)

  const useProfileFallback = Boolean(profile && (!user || user.id === profile.id))
  const displayName =
    (useProfileFallback ? profile?.fullName : user?.fullName) ||
    user?.fullName ||
    user?.email ||
    'Account'
  const displayEmail =
    (useProfileFallback ? profile?.email : user?.email) || user?.email || ''
  const displayAvatar = profile?.avatarUrl || user?.avatarUrl || ''
  const initials = getUserInitials(displayName, displayEmail)

  useClickOutside(menuRef, () => setDropdownOpen(false))

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`${ROUTES.PROPERTIES}?search=${encodeURIComponent(searchQuery)}`)
    }
  }

  const handleLogout = async () => {
    await dispatch(logoutUser())
    navigate(ROUTES.LOGIN)
  }

  return (
    <header className="dashboard-header">
      {/* Global Search Bar */}
      <form onSubmit={handleSearchSubmit} className="dashboard-search-form">
        <Search size={18} className="search-form-icon" />
        <input
          type="text"
          placeholder="Search hotels, restaurants, or destinations..."
          className="search-form-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </form>

      {/* Right Header Actions */}
      <div className="dashboard-header-actions">
        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Notifications */}
        <button
          type="button"
          className="dashboard-icon-btn notification-btn"
          title="Notifications"
          aria-label="Notifications"
        >
          <Bell size={20} />
          <span className="notification-dot" />
        </button>

        {/* User Profile Dropdown or Auth Actions */}
        {isAuthenticated ? (
          <div className="dashboard-user-wrapper" ref={menuRef}>
            <button
              type="button"
              className="dashboard-user-btn"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              aria-expanded={dropdownOpen}
            >
              {displayAvatar ? (
                <img
                  src={displayAvatar}
                  alt={displayName}
                  className="dashboard-user-avatar"
                />
              ) : (
                <span className="dashboard-user-avatar dashboard-user-avatar-fallback" aria-hidden="true">
                  {initials}
                </span>
              )}
              <span className="dashboard-user-name desktop-only">{displayName}</span>
              <ChevronDown size={16} className={`chevron-icon ${dropdownOpen ? 'rotate' : ''}`} />
            </button>

            {dropdownOpen && (
              <div className="dashboard-dropdown-menu">
                <div className="dropdown-user-header">
                  <p className="dropdown-name">{displayName}</p>
                  <p className="dropdown-email">{displayEmail}</p>
                </div>

                <div className="dropdown-divider" />

                <Link
                  to={ROUTES.PROFILE}
                  className="dropdown-item"
                  onClick={() => setDropdownOpen(false)}
                >
                  <UserIcon size={16} />
                  <span>My Profile</span>
                </Link>

                <Link
                  to={ROUTES.MY_TRIPS}
                  className="dropdown-item"
                  onClick={() => setDropdownOpen(false)}
                >
                  <Briefcase size={16} />
                  <span>My Bookings</span>
                </Link>

                <div className="dropdown-divider" />

                <button
                  type="button"
                  className="dropdown-item text-danger"
                  onClick={() => {
                    setDropdownOpen(false)
                    handleLogout()
                  }}
                >
                  <LogOut size={16} />
                  <span>Log Out</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="auth-buttons">
            <Link to={ROUTES.LOGIN} className="btn btn-ghost btn-sm">
              Log In
            </Link>
            <Link to={ROUTES.REGISTER} className="btn btn-primary btn-sm">
              Sign Up
            </Link>
          </div>
        )}
      </div>
    </header>
  )
}

