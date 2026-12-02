import { useEffect, useState } from 'react'
import {
  AlertCircle,
  BedDouble,
  Building2,
  Check,
  Compass,
  ShieldCheck,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { clearAuthError, fetchRoles, selectUserRole } from '@/features/auth/slices/authSlice'
import type { RoleOption } from '@/features/auth/types/auth.types'
import { UserRole } from '@/types/common.types'

interface RoleSelectionModalProps {
  isOpen: boolean
  email: string
  onComplete: () => void
}

interface RoleMeta {
  title: string
  description: string
  icon: LucideIcon
}

const FALLBACK_ROLES: RoleOption[] = [
  { id: 1, code: UserRole.CUSTOMER, name: 'Customer' },
  { id: 2, code: UserRole.PARTNER_RESTAURANT, name: 'Restaurant Partner' },
  { id: 3, code: UserRole.PARTNER_HOTEL, name: 'Hotel Partner' },
  { id: 4, code: UserRole.PARTNER_HOTEL_RESTAURANT, name: 'Hotel & Restaurant Partner' },
]

const ROLE_META: Record<string, RoleMeta> = {
  [UserRole.CUSTOMER]: {
    title: 'Customer',
    description: 'Discover destinations, book stays, reserve tables, and plan trips with AI.',
    icon: Compass,
  },
  [UserRole.PARTNER_RESTAURANT]: {
    title: 'Restaurant Partner',
    description: 'List your restaurant, manage menus, and accept table reservations.',
    icon: UtensilsCrossed,
  },
  [UserRole.PARTNER_HOTEL]: {
    title: 'Hotel Partner',
    description: 'List properties and resorts, manage room availability, and host guests.',
    icon: BedDouble,
  },
  [UserRole.PARTNER_HOTEL_RESTAURANT]: {
    title: 'Hotel & Restaurant Partner',
    description: 'Manage both hospitality stays and dining experiences from one account.',
    icon: Building2,
  },
}

/** Popup displayed after email verification to pick the user's account role. */
export function RoleSelectionModal({
  isOpen,
  email,
  onComplete,
}: RoleSelectionModalProps) {
  const dispatch = useAppDispatch()
  const { availableRoles, isLoading, error, user } = useAppSelector((state) => state.auth)
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    user?.role && user.role !== UserRole.ADMIN ? user.role : UserRole.CUSTOMER,
  )

  useEffect(() => {
    if (!isOpen) return
    dispatch(clearAuthError())
    if (availableRoles.length === 0) {
      void dispatch(fetchRoles())
    }
  }, [isOpen, availableRoles.length, dispatch])

  if (!isOpen) return null

  const rolesToRender = availableRoles.length > 0 ? availableRoles : FALLBACK_ROLES
  const activeMeta = ROLE_META[selectedRole]

  const handleConfirm = async () => {
    try {
      await dispatch(
        selectUserRole({
          roleCode: selectedRole,
          email,
        }),
      ).unwrap()
      onComplete()
    } catch {
      // Error is captured in authSlice and displayed inside the modal
    }
  }

  return (
    <div className="role-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="role-modal-title">
      <div className="role-modal-card">
        <div className="role-modal-badge">
          <ShieldCheck size={15} />
          <span>Email Verified</span>
        </div>

        <h2 id="role-modal-title" className="role-modal-title">
          Which role are you selecting?
        </h2>
        <p className="role-modal-subtitle">
          Choose how you want to use TripMate AI. You can manage stays, dining, or travel plans based on your role.
        </p>

        {error && (
          <div className="auth-error-banner role-modal-error" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <div className="role-options-list" role="radiogroup" aria-label="Available roles">
          {rolesToRender.map((role) => {
            const meta = ROLE_META[role.code] ?? {
              title: role.name,
              description: `Continue as ${role.name}.`,
              icon: Compass,
            }
            const Icon = meta.icon
            const isSelected = selectedRole === role.code

            return (
              <button
                key={role.code}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`role-option-card ${isSelected ? 'is-selected' : ''}`}
                onClick={() => setSelectedRole(role.code)}
              >
                <div className="role-option-icon">
                  <Icon size={20} />
                </div>
                <div className="role-option-text">
                  <span className="role-option-title">{meta.title}</span>
                  <span className="role-option-desc">{meta.description}</span>
                </div>
                <span className={`role-option-check ${isSelected ? 'is-checked' : ''}`}>
                  {isSelected && <Check size={14} strokeWidth={3} />}
                </span>
              </button>
            )
          })}
        </div>

        <button
          type="button"
          className="auth-btn-primary verify-submit-btn role-modal-confirm-btn"
          disabled={isLoading}
          onClick={handleConfirm}
        >
          {isLoading
            ? 'Saving your role...'
            : `Continue as ${activeMeta?.title ?? 'Selected Role'}`}
        </button>
      </div>
    </div>
  )
}

