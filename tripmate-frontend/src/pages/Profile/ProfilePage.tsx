import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Edit2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Plane,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import {
  changeUserPassword,
  fetchCurrentUser,
  updateAuthProfile,
} from '@/features/auth/slices/authSlice'
import { ProfileVerificationModal } from '@/features/user/components/ProfileVerificationModal'
import { hydrateUserProfile, updateUserProfile } from '@/features/user/slices/userSlice'
import type { SavedAddress, SavedPaymentMethod } from '@/features/user/types/user.types'
import { formatRoleLabel, getUserInitials } from '@/utils/userDisplay'

type TabType = 'personal' | 'preferences' | 'addresses' | 'payments' | 'security'

const INTEREST_OPTIONS = [
  'Mountain Hiking',
  'Luxury Villas',
  'Local Food Dining',
  'Lake Retreats',
  'Beachfront',
  'Cultural Tours',
  'Adventure Sports',
  'Wellness & Spa',
  'City Breaks',
  'Eco Travel',
]

function splitFullName(fullName?: string): { firstName: string; lastName: string } {
  const trimmed = fullName?.trim() ?? ''
  if (!trimmed) return { firstName: '', lastName: '' }
  const [first, ...rest] = trimmed.split(/\s+/)
  return { firstName: first ?? '', lastName: rest.join(' ') }
}

function detectCardBrand(digits: string): string {
  if (/^4/.test(digits)) return 'Visa'
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard'
  if (/^3[47]/.test(digits)) return 'American Express'
  if (/^(60|65|81|82)/.test(digits)) return 'RuPay'
  return 'Card'
}

export function ProfilePage() {
  const dispatch = useAppDispatch()
  const { profile } = useAppSelector((state) => state.user)
  const { user } = useAppSelector((state) => state.auth)

  const [activeTab, setActiveTab] = useState<TabType>('personal')
  const [isEditing, setIsEditing] = useState(false)
  const [verifyModalMode, setVerifyModalMode] = useState<'email' | 'phone' | null>(null)
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [isSavingPersonal, setIsSavingPersonal] = useState(false)

  // Hydrate saved profile extensions & refresh backend user on load
  useEffect(() => {
    if (user?.id) {
      dispatch(hydrateUserProfile(user.id))
    }
    void dispatch(fetchCurrentUser())
  }, [dispatch, user?.id])

  const nameParts = splitFullName(user?.fullName)
  const resolvedFirstName = user?.firstName ?? profile?.firstName ?? nameParts.firstName
  const resolvedLastName = user?.lastName ?? profile?.lastName ?? nameParts.lastName
  const resolvedFullName =
    [resolvedFirstName, resolvedLastName].filter(Boolean).join(' ') ||
    user?.fullName ||
    ''
  const resolvedEmail = user?.email ?? profile?.email ?? ''
  const resolvedPhone = user?.phone ?? profile?.phoneNumber ?? ''
  const resolvedDob = user?.dateOfBirth ?? profile?.dateOfBirth ?? ''
  const resolvedGender = user?.gender ?? profile?.gender ?? ''
  const resolvedAddresses = profile?.addresses ?? []
  const resolvedPayments = profile?.paymentMethods ?? []
  const resolvedAddressText =
    resolvedAddresses.find((a) => a.isDefault)?.street ||
    resolvedAddresses[0]?.street ||
    profile?.address ||
    ''
  const isEmailVerified = Boolean(user?.isEmailVerified ?? profile?.isEmailVerified)
  const isPhoneVerified = Boolean(user?.isPhoneVerified ?? profile?.isPhoneVerified)
  const roleLabel = formatRoleLabel(user?.role ?? profile?.role)

  // Personal info edit form
  const [formData, setFormData] = useState({
    firstName: resolvedFirstName,
    lastName: resolvedLastName,
    email: resolvedEmail,
    phoneNumber: resolvedPhone,
    dateOfBirth: resolvedDob,
    gender: resolvedGender,
  })

  // Travel preferences draft overrides (falls back to persisted Redux profile)
  const [draftPrefs, setDraftPrefs] = useState<string[] | null>(null)
  const [customPrefInput, setCustomPrefInput] = useState('')
  const [draftCurrency, setDraftCurrency] = useState<string | null>(null)
  const [draftLanguage, setDraftLanguage] = useState<string | null>(null)

  const selectedPrefs = draftPrefs ?? profile?.travelPreferences ?? []
  const preferredCurrency = draftCurrency ?? profile?.preferredCurrency ?? 'INR (₹)'
  const preferredLanguage = draftLanguage ?? profile?.preferredLanguage ?? 'English (US)'

  // Address form state
  const [showAddressForm, setShowAddressForm] = useState(false)
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null)
  const [addressForm, setAddressForm] = useState({
    label: 'Home',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: '',
    isDefault: true,
  })

  // Payment method form state
  const [showPaymentForm, setShowPaymentForm] = useState(false)
  const [paymentForm, setPaymentForm] = useState({
    cardholderName: '',
    cardNumber: '',
    expiryMonth: '',
    expiryYear: '',
    isDefault: true,
  })

  // Change password form state
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  const coverInputRef = useRef<HTMLInputElement>(null)
  const avatarInputRef = useRef<HTMLInputElement>(null)

  const showSuccess = (text: string) => {
    setStatusBanner({ type: 'success', text })
  }

  const showError = (text: string) => {
    setStatusBanner({ type: 'error', text })
  }

  const startEditingPersonal = () => {
    setFormData({
      firstName: resolvedFirstName,
      lastName: resolvedLastName,
      email: resolvedEmail,
      phoneNumber: resolvedPhone,
      dateOfBirth: resolvedDob,
      gender: resolvedGender,
    })
    setStatusBanner(null)
    setIsEditing(true)
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatusBanner(null)
    setIsSavingPersonal(true)

    const nextFirst = formData.firstName.trim()
    const nextLast = formData.lastName.trim()
    const nextEmail = formData.email.trim()
    const nextPhone = formData.phoneNumber.trim()
    const nextDob = formData.dateOfBirth.trim()
    const nextGender = formData.gender.trim()

    try {
      const updatedUser = await dispatch(
        updateAuthProfile({
          firstName: nextFirst,
          lastName: nextLast,
          email: nextEmail,
          phone: nextPhone || null,
          dateOfBirth: nextDob || null,
          gender: nextGender || null,
        }),
      ).unwrap()

      dispatch(
        updateUserProfile({
          id: updatedUser.id,
          firstName: updatedUser.firstName ?? nextFirst,
          lastName: updatedUser.lastName ?? nextLast,
          fullName: updatedUser.fullName,
          email: updatedUser.email,
          phoneNumber: updatedUser.phone ?? '',
          isEmailVerified: updatedUser.isEmailVerified,
          isPhoneVerified: updatedUser.isPhoneVerified,
          dateOfBirth: updatedUser.dateOfBirth ?? nextDob,
          gender: updatedUser.gender ?? nextGender,
        }),
      )
      setIsEditing(false)
      showSuccess('Personal information updated successfully.')
    } catch (err: unknown) {
      showError(typeof err === 'string' ? err : 'Failed to update personal information.')
    } finally {
      setIsSavingPersonal(false)
    }
  }

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && user?.id) {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          dispatch(updateUserProfile({ id: user.id, avatarUrl: reader.result }))
          showSuccess('Profile photo updated.')
        }
      }
      reader.readAsDataURL(file)
    }
  }

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && user?.id) {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          dispatch(updateUserProfile({ id: user.id, coverUrl: reader.result }))
          showSuccess('Cover photo updated.')
        }
      }
      reader.readAsDataURL(file)
    }
  }

  // Travel preferences handlers
  const toggleInterest = (interest: string) => {
    const next = selectedPrefs.includes(interest)
      ? selectedPrefs.filter((item) => item !== interest)
      : [...selectedPrefs, interest]
    setDraftPrefs(next)
  }

  const handleAddCustomPref = () => {
    const trimmed = customPrefInput.trim()
    if (!trimmed) return
    if (!selectedPrefs.includes(trimmed)) {
      setDraftPrefs([...selectedPrefs, trimmed])
    }
    setCustomPrefInput('')
  }

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault()
    dispatch(
      updateUserProfile({
        id: user?.id,
        travelPreferences: selectedPrefs,
        preferredCurrency,
        preferredLanguage,
      }),
    )
    setDraftPrefs(null)
    setDraftCurrency(null)
    setDraftLanguage(null)
    showSuccess('Travel preferences saved.')
  }

  // Address handlers
  const startAddingAddress = () => {
    setEditingAddressId(null)
    setAddressForm({
      label: 'Home',
      street: '',
      city: '',
      state: '',
      postalCode: '',
      country: '',
      isDefault: resolvedAddresses.length === 0,
    })
    setShowAddressForm(true)
  }

  const resetAddressForm = () => {
    setAddressForm({
      label: 'Home',
      street: '',
      city: '',
      state: '',
      postalCode: '',
      country: '',
      isDefault: resolvedAddresses.length === 0,
    })
    setEditingAddressId(null)
    setShowAddressForm(false)
  }

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault()
    if (!addressForm.street.trim() || !addressForm.city.trim() || !addressForm.country.trim()) {
      showError('Please fill in street, city, and country.')
      return
    }

    const nextEntry: SavedAddress = {
      id: editingAddressId ?? `addr-${Date.now()}`,
      label: addressForm.label.trim() || 'Home',
      street: addressForm.street.trim(),
      city: addressForm.city.trim(),
      state: addressForm.state.trim(),
      postalCode: addressForm.postalCode.trim(),
      country: addressForm.country.trim(),
      isDefault: addressForm.isDefault || resolvedAddresses.length === 0,
    }

    const baseList = editingAddressId
      ? resolvedAddresses.map((addr) => (addr.id === editingAddressId ? nextEntry : addr))
      : [...resolvedAddresses, nextEntry]

    const normalized = nextEntry.isDefault
      ? baseList.map((addr) => ({ ...addr, isDefault: addr.id === nextEntry.id }))
      : baseList

    const primary = normalized.find((a) => a.isDefault) ?? normalized[0]
    dispatch(
      updateUserProfile({
        id: user?.id,
        addresses: normalized,
        address: primary ? `${primary.street}, ${primary.city}, ${primary.country}` : '',
      }),
    )
    resetAddressForm()
    showSuccess(editingAddressId ? 'Address updated.' : 'Address saved.')
  }

  const handleSetDefaultAddress = (id: string) => {
    const normalized = resolvedAddresses.map((addr) => ({
      ...addr,
      isDefault: addr.id === id,
    }))
    const primary = normalized.find((a) => a.isDefault) ?? normalized[0]
    dispatch(
      updateUserProfile({
        id: user?.id,
        addresses: normalized,
        address: primary ? `${primary.street}, ${primary.city}, ${primary.country}` : '',
      }),
    )
    showSuccess('Default address updated.')
  }

  const handleDeleteAddress = (id: string) => {
    const remaining = resolvedAddresses.filter((addr) => addr.id !== id)
    if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true }
    }
    const primary = remaining.find((a) => a.isDefault) ?? remaining[0]
    dispatch(
      updateUserProfile({
        id: user?.id,
        addresses: remaining,
        address: primary ? `${primary.street}, ${primary.city}, ${primary.country}` : '',
      }),
    )
    showSuccess('Address removed.')
  }

  // Payment methods handlers
  const handleSavePaymentMethod = (e: React.FormEvent) => {
    e.preventDefault()
    const digits = paymentForm.cardNumber.replace(/\D/g, '')
    if (digits.length < 13 || digits.length > 19) {
      showError('Please enter a valid 13 to 19 digit card number.')
      return
    }
    if (!/^(0[1-9]|1[0-2])$/.test(paymentForm.expiryMonth.trim())) {
      showError('Please enter a valid expiry month (01-12).')
      return
    }
    if (!/^\d{2,4}$/.test(paymentForm.expiryYear.trim())) {
      showError('Please enter a valid expiry year.')
      return
    }

    const nextCard: SavedPaymentMethod = {
      id: `pm-${Date.now()}`,
      brand: detectCardBrand(digits),
      last4: digits.slice(-4),
      expiryMonth: paymentForm.expiryMonth.trim(),
      expiryYear: paymentForm.expiryYear.trim().slice(-2),
      cardholderName: paymentForm.cardholderName.trim() || resolvedFullName || 'Cardholder',
      isDefault: paymentForm.isDefault || resolvedPayments.length === 0,
    }

    const updated = nextCard.isDefault
      ? [...resolvedPayments.map((p) => ({ ...p, isDefault: false })), nextCard]
      : [...resolvedPayments, nextCard]

    dispatch(updateUserProfile({ id: user?.id, paymentMethods: updated }))
    setPaymentForm({
      cardholderName: '',
      cardNumber: '',
      expiryMonth: '',
      expiryYear: '',
      isDefault: false,
    })
    setShowPaymentForm(false)
    showSuccess('Payment method added.')
  }

  const handleSetDefaultPayment = (id: string) => {
    const updated = resolvedPayments.map((p) => ({ ...p, isDefault: p.id === id }))
    dispatch(updateUserProfile({ id: user?.id, paymentMethods: updated }))
    showSuccess('Default payment method updated.')
  }

  const handleRemovePayment = (id: string) => {
    const remaining = resolvedPayments.filter((p) => p.id !== id)
    if (remaining.length > 0 && !remaining.some((p) => p.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true }
    }
    dispatch(updateUserProfile({ id: user?.id, paymentMethods: remaining }))
    showSuccess('Payment method removed.')
  }

  // Password change handler
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (passwordForm.newPassword.length < 6) {
      showError('New password must be at least 6 characters.')
      return
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showError("New passwords don't match.")
      return
    }

    try {
      setIsChangingPassword(true)
      setStatusBanner(null)
      await dispatch(
        changeUserPassword({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      ).unwrap()
      dispatch(
        updateUserProfile({
          id: user?.id,
          passwordUpdatedAt: new Date().toISOString(),
        }),
      )
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setShowPasswordForm(false)
      showSuccess('Password updated successfully.')
    } catch (err: unknown) {
      showError(typeof err === 'string' ? err : 'Failed to change password.')
    } finally {
      setIsChangingPassword(false)
    }
  }

  const currentCover = profile?.coverUrl || ''
  const currentAvatar = profile?.avatarUrl || user?.avatarUrl || ''
  const initials = getUserInitials(resolvedFullName, resolvedEmail)

  const checklist = [
    {
      label: 'Basic Information',
      description: 'Name, email, date of birth, gender',
      done: Boolean(resolvedFirstName && resolvedEmail),
      onClick: () => {
        setActiveTab('personal')
        startEditingPersonal()
      },
    },
    {
      label: 'Email Verification',
      description: 'Verify your email address',
      done: isEmailVerified,
      onClick: () => {
        if (!isEmailVerified) setVerifyModalMode('email')
        else setActiveTab('personal')
      },
    },
    {
      label: 'Phone Verification',
      description: 'Verify your phone number',
      done: Boolean(resolvedPhone && isPhoneVerified),
      onClick: () => {
        setVerifyModalMode('phone')
      },
    },
    {
      label: 'Personal Details',
      description: 'Add additional personal information',
      done: Boolean(resolvedDob && resolvedGender),
      onClick: () => {
        setActiveTab('personal')
        startEditingPersonal()
      },
    },
    {
      label: 'Saved Address',
      description: 'Add your home, work or other addresses',
      done: Boolean(resolvedAddressText),
      onClick: () => {
        setActiveTab('addresses')
        setShowAddressForm(true)
      },
    },
  ]

  const completedCount = checklist.filter((item) => item.done).length
  const completionPct = Math.round((completedCount / checklist.length) * 100)
  const ringCircumference = 2 * Math.PI * 29

  return (
    <div className="profile-page-view">
      <h1 className="profile-main-heading">My Profile</h1>

      {/* Hidden File Inputs for Cover & Avatar */}
      <input
        type="file"
        ref={coverInputRef}
        onChange={handleCoverChange}
        accept="image/*"
        style={{ display: 'none' }}
      />
      <input
        type="file"
        ref={avatarInputRef}
        onChange={handleAvatarChange}
        accept="image/*"
        style={{ display: 'none' }}
      />

      {/* Hero Banner */}
      <div className="profile-banner-card">
        <div className="profile-cover-wrap">
          {currentCover ? (
            <img src={currentCover} alt="Profile Cover" className="profile-cover-img" />
          ) : (
            <div className="profile-cover-placeholder" />
          )}
          <button
            type="button"
            className="change-cover-btn"
            onClick={() => coverInputRef.current?.click()}
          >
            <Camera size={16} />
            <span>{currentCover ? 'Change Cover' : 'Add Cover'}</span>
          </button>
        </div>

        {/* User Intro Bar */}
        <div className="profile-intro-bar">
          <div className="avatar-container">
            {currentAvatar ? (
              <img src={currentAvatar} alt={resolvedFullName || 'User avatar'} className="avatar-img" />
            ) : (
              <div className="avatar-img avatar-initials-placeholder" aria-label={resolvedFullName || 'User avatar'}>
                {initials}
              </div>
            )}
            <button
              type="button"
              className="avatar-edit-badge"
              onClick={() => avatarInputRef.current?.click()}
              title="Change profile picture"
              aria-label="Change profile picture"
            >
              <Camera size={15} />
            </button>
          </div>

          <div className="intro-info-container">
            <div className="intro-title-row">
              <h2 className="user-display-name">
                {resolvedFullName || resolvedEmail || 'User Profile'}
              </h2>
              <span className="user-role-badge">
                <User size={14} />
                <span>{roleLabel}</span>
              </span>
            </div>

            <div className="intro-contacts-row">
              {resolvedEmail && (
                <div className="contact-chip">
                  <Mail size={15} />
                  <span>{resolvedEmail}</span>
                  {!isEmailVerified && (
                    <button
                      type="button"
                      className="inline-action-pill warn"
                      onClick={() => setVerifyModalMode('email')}
                    >
                      Verify Email
                    </button>
                  )}
                </div>
              )}
              {resolvedPhone ? (
                <div className="contact-chip">
                  <Phone size={15} />
                  <span>{resolvedPhone}</span>
                  {!isPhoneVerified && (
                    <button
                      type="button"
                      className="inline-action-pill warn"
                      onClick={() => setVerifyModalMode('phone')}
                    >
                      Verify Phone
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  className="inline-action-pill"
                  onClick={() => setVerifyModalMode('phone')}
                >
                  <Plus size={13} />
                  <span>Add Phone Number</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {statusBanner && (
        <div
          className={`profile-status-banner ${statusBanner.type}`}
          role={statusBanner.type === 'error' ? 'alert' : 'status'}
        >
          {statusBanner.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{statusBanner.text}</span>
          <button
            type="button"
            className="status-banner-close"
            onClick={() => setStatusBanner(null)}
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Navigation Tabs Bar */}
      <div className="profile-tabs-bar">
        <button
          type="button"
          className={`profile-tab-item ${activeTab === 'personal' ? 'active' : ''}`}
          onClick={() => setActiveTab('personal')}
        >
          <User size={17} />
          <span>Personal Information</span>
        </button>

        <button
          type="button"
          className={`profile-tab-item ${activeTab === 'preferences' ? 'active' : ''}`}
          onClick={() => setActiveTab('preferences')}
        >
          <Plane size={17} />
          <span>Travel Preferences</span>
        </button>

        <button
          type="button"
          className={`profile-tab-item ${activeTab === 'addresses' ? 'active' : ''}`}
          onClick={() => setActiveTab('addresses')}
        >
          <MapPin size={17} />
          <span>Saved Addresses</span>
        </button>

        <button
          type="button"
          className={`profile-tab-item ${activeTab === 'payments' ? 'active' : ''}`}
          onClick={() => setActiveTab('payments')}
        >
          <CreditCard size={17} />
          <span>Payment Methods</span>
        </button>

        <button
          type="button"
          className={`profile-tab-item ${activeTab === 'security' ? 'active' : ''}`}
          onClick={() => setActiveTab('security')}
        >
          <ShieldCheck size={17} />
          <span>Account & Security</span>
        </button>
      </div>

      {/* Tab 1: Personal Information */}
      {activeTab === 'personal' && (
        <div className="profile-content-grid">
          <div className="profile-details-card">
            <div className="card-top-header">
              <div>
                <h3 className="card-section-title">Personal Information</h3>
                <p className="card-section-desc">Manage your basic details and contact information</p>
              </div>

              {!isEditing ? (
                <button
                  type="button"
                  className="edit-section-btn"
                  onClick={startEditingPersonal}
                >
                  <Edit2 size={15} />
                  <span>Edit</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="cancel-section-btn"
                  onClick={() => setIsEditing(false)}
                >
                  <X size={15} />
                  <span>Cancel</span>
                </button>
              )}
            </div>

            {!isEditing ? (
              <div className="info-fields-grid">
                <div className="info-field-item">
                  <div className="field-icon-wrap">
                    <User size={18} />
                  </div>
                  <div className="field-data-wrap">
                    <span className="field-label">First Name</span>
                    <span className="field-value">{resolvedFirstName || 'Not provided'}</span>
                  </div>
                </div>

                <div className="info-field-item">
                  <div className="field-icon-wrap">
                    <User size={18} />
                  </div>
                  <div className="field-data-wrap">
                    <span className="field-label">Last Name</span>
                    <span className="field-value">{resolvedLastName || 'Not provided'}</span>
                  </div>
                </div>

                <div className="info-field-item">
                  <div className="field-icon-wrap">
                    <Mail size={18} />
                  </div>
                  <div className="field-data-wrap">
                    <span className="field-label">Email Address</span>
                    <div className="field-val-with-badge">
                      <span className="field-value">{resolvedEmail || 'Not provided'}</span>
                      {resolvedEmail && (
                        isEmailVerified ? (
                          <span className="verified-badge">
                            <Check size={12} strokeWidth={3} />
                            <span>Verified</span>
                          </span>
                        ) : (
                          <>
                            <span className="unverified-badge">
                              <ShieldAlert size={12} />
                              <span>Not verified</span>
                            </span>
                            <button
                              type="button"
                              className="field-inline-action"
                              onClick={() => setVerifyModalMode('email')}
                            >
                              Verify now
                            </button>
                          </>
                        )
                      )}
                    </div>
                  </div>
                </div>

                <div className="info-field-item">
                  <div className="field-icon-wrap">
                    <Phone size={18} />
                  </div>
                  <div className="field-data-wrap">
                    <span className="field-label">Phone Number</span>
                    <div className="field-val-with-badge">
                      {resolvedPhone ? (
                        <>
                          <span className="field-value">{resolvedPhone}</span>
                          {isPhoneVerified ? (
                            <span className="verified-badge">
                              <Check size={12} strokeWidth={3} />
                              <span>Verified</span>
                            </span>
                          ) : (
                            <>
                              <span className="unverified-badge">
                                <ShieldAlert size={12} />
                                <span>Not verified</span>
                              </span>
                              <button
                                type="button"
                                className="field-inline-action"
                                onClick={() => setVerifyModalMode('phone')}
                              >
                                Verify now
                              </button>
                            </>
                          )}
                        </>
                      ) : (
                        <>
                          <span className="field-value field-muted">Not provided</span>
                          <button
                            type="button"
                            className="field-inline-action"
                            onClick={() => setVerifyModalMode('phone')}
                          >
                            + Add & Verify
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="info-field-item">
                  <div className="field-icon-wrap">
                    <Calendar size={18} />
                  </div>
                  <div className="field-data-wrap">
                    <span className="field-label">Date of Birth</span>
                    <div className="field-val-with-badge">
                      {resolvedDob ? (
                        <span className="field-value">{resolvedDob}</span>
                      ) : (
                        <>
                          <span className="field-value field-muted">Not provided</span>
                          <button
                            type="button"
                            className="field-inline-action"
                            onClick={startEditingPersonal}
                          >
                            + Add
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="info-field-item">
                  <div className="field-icon-wrap">
                    <User size={18} />
                  </div>
                  <div className="field-data-wrap">
                    <span className="field-label">Gender</span>
                    <div className="field-val-with-badge">
                      {resolvedGender ? (
                        <span className="field-value">{resolvedGender}</span>
                      ) : (
                        <>
                          <span className="field-value field-muted">Not provided</span>
                          <button
                            type="button"
                            className="field-inline-action"
                            onClick={startEditingPersonal}
                          >
                            + Select
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} className="info-edit-form">
                <div className="edit-form-grid">
                  <div className="edit-field-group">
                    <label>First Name</label>
                    <input
                      type="text"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      required
                    />
                  </div>

                  <div className="edit-field-group">
                    <label>Last Name</label>
                    <input
                      type="text"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    />
                  </div>

                  <div className="edit-field-group">
                    <label>Email Address</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                    />
                  </div>

                  <div className="edit-field-group">
                    <label>Phone Number</label>
                    <input
                      type="tel"
                      value={formData.phoneNumber}
                      placeholder="+91 98765 43210"
                      onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                    />
                  </div>

                  <div className="edit-field-group">
                    <label>Date of Birth</label>
                    <input
                      type="date"
                      value={formData.dateOfBirth}
                      onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    />
                  </div>

                  <div className="edit-field-group">
                    <label>Gender</label>
                    <select
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    >
                      <option value="">Select gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Non-binary">Non-binary</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>
                </div>

                <div className="edit-form-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setIsEditing(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={isSavingPersonal}
                  >
                    {isSavingPersonal ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Right Column: Profile Completion Card */}
          <div className="profile-completion-card">
            <div className="completion-top-section">
              <div className="completion-header-text">
                <h4 className="completion-title">Profile Completion</h4>
                <p className="completion-subtitle">
                  Complete your profile to get a personalized travel experience.
                </p>
              </div>

              <div className="progress-ring-wrap">
                <svg className="progress-ring-svg" viewBox="0 0 72 72">
                  <circle
                    className="progress-ring-bg"
                    strokeWidth="6"
                    stroke="currentColor"
                    fill="transparent"
                    r="29"
                    cx="36"
                    cy="36"
                  />
                  <circle
                    className="progress-ring-fill"
                    strokeWidth="6"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringCircumference * (1 - completionPct / 100)}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                    r="29"
                    cx="36"
                    cy="36"
                  />
                </svg>
                <span className="progress-val-text">{completionPct}%</span>
              </div>
            </div>

            <div className="completion-checklist">
              {checklist.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className={`checklist-item checklist-btn ${item.done ? 'done' : 'pending'}`}
                  onClick={item.onClick}
                >
                  <div className="item-left">
                    {item.done ? (
                      <span className="check-circle-done" aria-hidden="true">
                        <Check size={13} strokeWidth={3} />
                      </span>
                    ) : (
                      <span className="empty-circle-icon" aria-hidden="true" />
                    )}
                    <div className="item-text-group">
                      <span className="item-name">{item.label}</span>
                      <span className="item-desc">{item.description}</span>
                    </div>
                  </div>
                  {item.done ? (
                    <span className="completed-pill-badge">Completed</span>
                  ) : (
                    <ChevronRight size={16} className="chevron-arrow" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Travel Preferences */}
      {activeTab === 'preferences' && (
        <div className="profile-tab-content-card">
          <div className="card-top-header">
            <div>
              <h3 className="card-section-title">Travel Preferences</h3>
              <p className="card-section-desc">Select your interests, currency, and language</p>
            </div>
          </div>

          <form onSubmit={handleSavePreferences} className="pref-section-wrap">
            <h4 className="pref-heading">Travel Interests & Styles</h4>
            <div className="pref-chips-list">
              {Array.from(new Set([...INTEREST_OPTIONS, ...selectedPrefs])).map((pref) => {
                const isActive = selectedPrefs.includes(pref)
                return (
                  <button
                    key={pref}
                    type="button"
                    className={`pref-chip pref-chip-btn ${isActive ? 'active' : ''}`}
                    onClick={() => toggleInterest(pref)}
                  >
                    {isActive ? <Check size={14} /> : <Plus size={14} />}
                    <span>{pref}</span>
                  </button>
                )
              })}
            </div>

            <div className="pref-custom-row">
              <input
                type="text"
                placeholder="Add custom interest (e.g. Wildlife Safari)"
                value={customPrefInput}
                onChange={(e) => setCustomPrefInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddCustomPref()
                  }
                }}
                className="pref-custom-input"
              />
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleAddCustomPref}
              >
                <Plus size={14} />
                <span>Add</span>
              </button>
            </div>

            <div className="edit-form-grid">
              <div className="edit-field-group">
                <label>Preferred Currency</label>
                <select
                  value={preferredCurrency}
                  onChange={(e) => setDraftCurrency(e.target.value)}
                >
                  <option value="INR (₹)">INR (₹) - Indian Rupee</option>
                  <option value="USD ($)">USD ($) - US Dollar</option>
                  <option value="EUR (€)">EUR (€) - Euro</option>
                  <option value="GBP (£)">GBP (£) - British Pound</option>
                </select>
              </div>

              <div className="edit-field-group">
                <label>Preferred Language</label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setDraftLanguage(e.target.value)}
                >
                  <option value="English (US)">English (US)</option>
                  <option value="English (UK)">English (UK)</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Spanish">Spanish</option>
                  <option value="French">French</option>
                </select>
              </div>
            </div>

            <div className="edit-form-actions">
              <button type="submit" className="btn btn-primary btn-sm">
                Save Preferences
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 3: Saved Addresses */}
      {activeTab === 'addresses' && (
        <div className="profile-tab-content-card">
          <div className="card-top-header">
            <div>
              <h3 className="card-section-title">Saved Addresses</h3>
              <p className="card-section-desc">Manage primary addresses for bookings and billing</p>
            </div>
            {!showAddressForm ? (
              <button
                type="button"
                className="edit-section-btn"
                onClick={startAddingAddress}
              >
                <Plus size={15} />
                <span>Add Address</span>
              </button>
            ) : (
              <button
                type="button"
                className="cancel-section-btn"
                onClick={resetAddressForm}
              >
                <X size={15} />
                <span>Cancel</span>
              </button>
            )}
          </div>

          {showAddressForm && (
            <form onSubmit={handleSaveAddress} className="info-edit-form">
              <div className="edit-form-grid">
                <div className="edit-field-group">
                  <label>Address Label</label>
                  <select
                    value={addressForm.label}
                    onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                  >
                    <option value="Home">Home</option>
                    <option value="Work">Work</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="edit-field-group">
                  <label>Street Address</label>
                  <input
                    type="text"
                    placeholder="House / Street / Area"
                    value={addressForm.street}
                    onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })}
                    required
                  />
                </div>

                <div className="edit-field-group">
                  <label>City</label>
                  <input
                    type="text"
                    placeholder="City"
                    value={addressForm.city}
                    onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                    required
                  />
                </div>

                <div className="edit-field-group">
                  <label>State / Province</label>
                  <input
                    type="text"
                    placeholder="State"
                    value={addressForm.state}
                    onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                  />
                </div>

                <div className="edit-field-group">
                  <label>Postal Code</label>
                  <input
                    type="text"
                    placeholder="PIN / ZIP Code"
                    value={addressForm.postalCode}
                    onChange={(e) => setAddressForm({ ...addressForm, postalCode: e.target.value })}
                  />
                </div>

                <div className="edit-field-group">
                  <label>Country</label>
                  <input
                    type="text"
                    placeholder="Country"
                    value={addressForm.country}
                    onChange={(e) => setAddressForm({ ...addressForm, country: e.target.value })}
                    required
                  />
                </div>
              </div>

              <label className="auth-checkbox-label">
                <input
                  type="checkbox"
                  className="auth-checkbox"
                  checked={addressForm.isDefault}
                  onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                />
                <span>Set as primary address</span>
              </label>

              <div className="edit-form-actions">
                <button type="button" className="btn btn-outline btn-sm" onClick={resetAddressForm}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  {editingAddressId ? 'Update Address' : 'Save Address'}
                </button>
              </div>
            </form>
          )}

          {resolvedAddresses.length > 0 ? (
            <div className="addresses-list-grid">
              {resolvedAddresses.map((addr) => (
                <div key={addr.id} className={`address-item-card ${addr.isDefault ? 'primary' : ''}`}>
                  <div className="address-card-top">
                    <span className="address-type-badge">{addr.label}</span>
                    {addr.isDefault && <span className="verified-badge">Default</span>}
                  </div>
                  <p className="address-street">{addr.street}</p>
                  <p className="address-city">
                    {[addr.city, addr.state, addr.postalCode, addr.country].filter(Boolean).join(', ')}
                  </p>
                  <div className="card-inline-actions">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        className="field-inline-action"
                        onClick={() => handleSetDefaultAddress(addr.id)}
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      className="field-inline-action"
                      onClick={() => {
                        setEditingAddressId(addr.id)
                        setAddressForm({
                          label: addr.label,
                          street: addr.street,
                          city: addr.city,
                          state: addr.state,
                          postalCode: addr.postalCode,
                          country: addr.country,
                          isDefault: addr.isDefault,
                        })
                        setShowAddressForm(true)
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="field-inline-action danger"
                      onClick={() => handleDeleteAddress(addr.id)}
                    >
                      <Trash2 size={13} />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            !showAddressForm && (
              <div className="profile-empty-box">
                <p className="profile-empty-state">No saved addresses yet.</p>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={startAddingAddress}
                >
                  <Plus size={14} />
                  <span>Add Your First Address</span>
                </button>
              </div>
            )
          )}
        </div>
      )}

      {/* Tab 4: Payment Methods */}
      {activeTab === 'payments' && (
        <div className="profile-tab-content-card">
          <div className="card-top-header">
            <div>
              <h3 className="card-section-title">Payment Methods</h3>
              <p className="card-section-desc">Manage your saved cards for faster checkout</p>
            </div>
            {!showPaymentForm && (
              <button
                type="button"
                className="edit-section-btn"
                onClick={() => setShowPaymentForm(true)}
              >
                <Plus size={15} />
                <span>Add Payment Method</span>
              </button>
            )}
          </div>

          {showPaymentForm && (
            <form onSubmit={handleSavePaymentMethod} className="profile-inline-form">
              <div className="edit-form-grid">
                <div className="edit-field-group">
                  <label>Cardholder Name</label>
                  <input
                    type="text"
                    placeholder="Name on card"
                    value={paymentForm.cardholderName}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, cardholderName: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="edit-field-group">
                  <label>Card Number</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="1234 5678 9012 3456"
                    maxLength={19}
                    value={paymentForm.cardNumber}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        cardNumber: e.target.value.replace(/[^\d\s]/g, ''),
                      })
                    }
                    required
                  />
                </div>

                <div className="edit-field-group">
                  <label>Expiry Month (MM)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="08"
                    maxLength={2}
                    value={paymentForm.expiryMonth}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        expiryMonth: e.target.value.replace(/\D/g, ''),
                      })
                    }
                    required
                  />
                </div>

                <div className="edit-field-group">
                  <label>Expiry Year (YY)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="29"
                    maxLength={4}
                    value={paymentForm.expiryYear}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        expiryYear: e.target.value.replace(/\D/g, ''),
                      })
                    }
                    required
                  />
                </div>
              </div>

              <label className="auth-checkbox-label">
                <input
                  type="checkbox"
                  className="auth-checkbox"
                  checked={paymentForm.isDefault}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, isDefault: e.target.checked })
                  }
                />
                <span>Set as default payment method</span>
              </label>

              <div className="edit-form-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowPaymentForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save Card
                </button>
              </div>
            </form>
          )}

          {resolvedPayments.length > 0 ? (
            <div className="payment-cards-grid">
              {resolvedPayments.map((card) => (
                <div key={card.id} className="payment-card-item">
                  <CreditCard size={28} className="payment-icon" />
                  <div className="payment-details">
                    <span className="card-brand">
                      {card.brand} ending in {card.last4}
                    </span>
                    <span className="card-expiry">
                      {card.cardholderName} • Expires {card.expiryMonth}/{card.expiryYear}
                    </span>
                  </div>
                  <div className="payment-card-actions">
                    {card.isDefault ? (
                      <span className="verified-badge">Default</span>
                    ) : (
                      <button
                        type="button"
                        className="field-inline-action"
                        onClick={() => handleSetDefaultPayment(card.id)}
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      className="field-inline-action danger"
                      onClick={() => handleRemovePayment(card.id)}
                      aria-label={`Remove card ending in ${card.last4}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            !showPaymentForm && (
              <div className="profile-empty-box">
                <p className="profile-empty-state">No payment methods saved yet.</p>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowPaymentForm(true)}
                >
                  <Plus size={14} />
                  <span>Add Payment Method</span>
                </button>
              </div>
            )
          )}
        </div>
      )}

      {/* Tab 5: Account & Security */}
      {activeTab === 'security' && (
        <div className="profile-tab-content-card">
          <div className="card-top-header">
            <div>
              <h3 className="card-section-title">Account & Security</h3>
              <p className="card-section-desc">Manage verification, password, and security settings</p>
            </div>
          </div>

          <div className="security-settings-list">
            <div className="security-row">
              <div>
                <h4 className="sec-item-title">Account Status</h4>
                <p className="sec-item-desc">Role: {roleLabel}</p>
              </div>
              <span className="verified-badge">{user?.status || 'active'}</span>
            </div>

            <div className="security-row">
              <div>
                <h4 className="sec-item-title">Email Verification</h4>
                <p className="sec-item-desc">{resolvedEmail || 'No email address associated'}</p>
              </div>
              <div className="security-action-group">
                {isEmailVerified ? (
                  <span className="verified-badge">
                    <Check size={12} strokeWidth={3} />
                    <span>Verified</span>
                  </span>
                ) : (
                  <>
                    <span className="unverified-badge">Not verified</span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setVerifyModalMode('email')}
                    >
                      Verify Email
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="security-row">
              <div>
                <h4 className="sec-item-title">Phone Verification</h4>
                <p className="sec-item-desc">{resolvedPhone || 'No phone number added yet'}</p>
              </div>
              <div className="security-action-group">
                {resolvedPhone && isPhoneVerified ? (
                  <span className="verified-badge">
                    <Check size={12} strokeWidth={3} />
                    <span>Verified</span>
                  </span>
                ) : (
                  <>
                    <span className="unverified-badge">
                      {resolvedPhone ? 'Not verified' : 'Not provided'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setVerifyModalMode('phone')}
                    >
                      {resolvedPhone ? 'Verify Phone' : 'Add & Verify'}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="security-row security-row-stack">
              <div className="security-row-top">
                <div>
                  <h4 className="sec-item-title">Password</h4>
                  <p className="sec-item-desc">
                    {profile?.passwordUpdatedAt
                      ? `Updated on ${new Date(profile.passwordUpdatedAt).toLocaleDateString()}`
                      : 'Update your account password'}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowPasswordForm(!showPasswordForm)}
                >
                  <Lock size={14} />
                  <span>{showPasswordForm ? 'Close' : 'Change Password'}</span>
                </button>
              </div>

              {showPasswordForm && (
                <form onSubmit={handleChangePassword} className="profile-inline-form">
                  <div className="edit-form-grid">
                    <div className="edit-field-group">
                      <label>Current Password</label>
                      <input
                        type="password"
                        value={passwordForm.currentPassword}
                        onChange={(e) =>
                          setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="edit-field-group">
                      <label>New Password</label>
                      <input
                        type="password"
                        value={passwordForm.newPassword}
                        onChange={(e) =>
                          setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="edit-field-group">
                      <label>Confirm New Password</label>
                      <input
                        type="password"
                        value={passwordForm.confirmPassword}
                        onChange={(e) =>
                          setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>
                  <div className="edit-form-actions">
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={isChangingPassword}
                    >
                      {isChangingPassword ? 'Updating...' : 'Update Password'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="security-row">
              <div>
                <h4 className="sec-item-title">Two-Factor Authentication</h4>
                <p className="sec-item-desc">Add an extra layer of security to your account</p>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${profile?.twoFactorEnabled ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => {
                  const next = !profile?.twoFactorEnabled
                  dispatch(updateUserProfile({ id: user?.id, twoFactorEnabled: next }))
                  showSuccess(
                    next
                      ? 'Two-factor authentication enabled.'
                      : 'Two-factor authentication disabled.',
                  )
                }}
              >
                {profile?.twoFactorEnabled ? 'Enabled (Click to Disable)' : 'Enable 2FA'}
              </button>
            </div>
          </div>
        </div>
      )}

      {verifyModalMode && (
        <ProfileVerificationModal
          key={verifyModalMode}
          mode={verifyModalMode}
          initialEmail={resolvedEmail}
          initialPhone={resolvedPhone}
          onClose={() => setVerifyModalMode(null)}
          onVerified={(msg) => showSuccess(msg)}
        />
      )}
    </div>
  )
}
