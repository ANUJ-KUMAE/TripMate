import { useState, useRef } from 'react'
import {
  User,
  Mail,
  Phone,
  Calendar,
  Camera,
  Edit2,
  Check,
  CheckCircle2,
  ChevronRight,
  Plane,
  MapPin,
  CreditCard,
  ShieldCheck,
  X,
  Plus,
} from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { updateUserProfile } from '@/features/user/slices/userSlice'

type TabType = 'personal' | 'preferences' | 'addresses' | 'payments' | 'security'

export function ProfilePage() {
  const dispatch = useAppDispatch()
  const { profile } = useAppSelector((state) => state.user)

  const [activeTab, setActiveTab] = useState<TabType>('personal')
  const [isEditing, setIsEditing] = useState(false)

  // Edit form state
  const [formData, setFormData] = useState({
    firstName: profile?.firstName || 'Anuj',
    lastName: profile?.lastName || 'Kumar',
    email: profile?.email || 'anujkumar@email.com',
    phoneNumber: profile?.phoneNumber || '+91 98765 43210',
    dateOfBirth: profile?.dateOfBirth || '04 May 2000',
    gender: profile?.gender || 'Male',
  })

  // Cover & Avatar file refs
  const coverInputRef = useRef<HTMLInputElement>(null)
  const avatarInputRef = useRef<HTMLInputElement>(null)

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    dispatch(
      updateUserProfile({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phoneNumber: formData.phoneNumber,
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
      }),
    )
    setIsEditing(false)
  }

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const url = URL.createObjectURL(file)
      dispatch(updateUserProfile({ avatarUrl: url }))
    }
  }

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const url = URL.createObjectURL(file)
      dispatch(updateUserProfile({ coverUrl: url }))
    }
  }

  const currentCover =
    profile?.coverUrl ||
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80'
  const currentAvatar =
    profile?.avatarUrl ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'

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

      {/* Hero Banner: Cover Photo & User Intro */}
      <div className="profile-banner-card">
        {/* Cover Image */}
        <div className="profile-cover-wrap">
          <img src={currentCover} alt="Profile Cover" className="profile-cover-img" />
          <button
            type="button"
            className="change-cover-btn"
            onClick={() => coverInputRef.current?.click()}
          >
            <Camera size={16} />
            <span>Change Cover</span>
          </button>
        </div>

        {/* User Intro Bar (Overlapping avatar, name, role badge, contacts) */}
        <div className="profile-intro-bar">
          <div className="avatar-container">
            <img src={currentAvatar} alt="Anuj Kumar" className="avatar-img" />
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
                {profile?.firstName || 'Anuj'} {profile?.lastName || 'Kumar'}
              </h2>
              <span className="user-role-badge">
                <User size={14} />
                <span>Traveler</span>
              </span>
            </div>

            <div className="intro-contacts-row">
              <div className="contact-chip">
                <Mail size={15} />
                <span>{profile?.email || 'anujkumar@email.com'}</span>
              </div>
              <div className="contact-chip">
                <Phone size={15} />
                <span>{profile?.phoneNumber || '+91 98765 43210'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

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
          {/* Left Column: Personal Information Details */}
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
                  onClick={() => setIsEditing(true)}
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

            {/* Read-Only Grid vs Edit Mode */}
            {!isEditing ? (
              <div className="info-fields-grid">
                {/* First Name */}
                <div className="info-field-item">
                  <div className="field-icon-wrap">
                    <User size={18} />
                  </div>
                  <div className="field-data-wrap">
                    <span className="field-label">First Name</span>
                    <span className="field-value">{formData.firstName}</span>
                  </div>
                </div>

                {/* Last Name */}
                <div className="info-field-item">
                  <div className="field-icon-wrap">
                    <User size={18} />
                  </div>
                  <div className="field-data-wrap">
                    <span className="field-label">Last Name</span>
                    <span className="field-value">{formData.lastName}</span>
                  </div>
                </div>

                {/* Email Address */}
                <div className="info-field-item">
                  <div className="field-icon-wrap">
                    <Mail size={18} />
                  </div>
                  <div className="field-data-wrap">
                    <span className="field-label">Email Address</span>
                    <div className="field-val-with-badge">
                      <span className="field-value">{formData.email}</span>
                      <span className="verified-badge">
                        <Check size={12} strokeWidth={3} />
                        <span>Verified</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Phone Number */}
                <div className="info-field-item">
                  <div className="field-icon-wrap">
                    <Phone size={18} />
                  </div>
                  <div className="field-data-wrap">
                    <span className="field-label">Phone Number</span>
                    <div className="field-val-with-badge">
                      <span className="field-value">{formData.phoneNumber}</span>
                      <span className="verified-badge">
                        <Check size={12} strokeWidth={3} />
                        <span>Verified</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Date of Birth */}
                <div className="info-field-item">
                  <div className="field-icon-wrap">
                    <Calendar size={18} />
                  </div>
                  <div className="field-data-wrap">
                    <span className="field-label">Date of Birth</span>
                    <span className="field-value">{formData.dateOfBirth}</span>
                  </div>
                </div>

                {/* Gender */}
                <div className="info-field-item">
                  <div className="field-icon-wrap">
                    <User size={18} />
                  </div>
                  <div className="field-data-wrap">
                    <span className="field-label">Gender</span>
                    <span className="field-value">{formData.gender}</span>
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
                      required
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
                      onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                      required
                    />
                  </div>

                  <div className="edit-field-group">
                    <label>Date of Birth</label>
                    <input
                      type="text"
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
                  <button type="submit" className="btn btn-primary btn-sm">
                    Save Changes
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Right Column: Profile Completion Card */}
          <div className="profile-completion-card">
            <div className="completion-top-section">
              {/* Circular Progress Meter */}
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
                    strokeDasharray={2 * Math.PI * 29}
                    strokeDashoffset={2 * Math.PI * 29 * (1 - 0.8)}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                    r="29"
                    cx="36"
                    cy="36"
                  />
                </svg>
                <span className="progress-val-text">80%</span>
              </div>

              <div className="completion-header-text">
                <h4 className="completion-title">Profile Completion</h4>
                <p className="completion-subtitle">
                  Complete your profile to get personalized travel recommendations.
                </p>
              </div>
            </div>

            {/* Checklist Items */}
            <div className="completion-checklist">
              <div className="checklist-item done">
                <div className="item-left">
                  <CheckCircle2 size={18} className="check-icon done" />
                  <span className="item-name">Basic Information</span>
                </div>
                <ChevronRight size={16} className="chevron-arrow" />
              </div>

              <div className="checklist-item done">
                <div className="item-left">
                  <CheckCircle2 size={18} className="check-icon done" />
                  <span className="item-name">Email Verification</span>
                </div>
                <ChevronRight size={16} className="chevron-arrow" />
              </div>

              <div className="checklist-item done">
                <div className="item-left">
                  <CheckCircle2 size={18} className="check-icon done" />
                  <span className="item-name">Phone Verification</span>
                </div>
                <ChevronRight size={16} className="chevron-arrow" />
              </div>

              <div className="checklist-item done">
                <div className="item-left">
                  <CheckCircle2 size={18} className="check-icon done" />
                  <span className="item-name">Travel Preferences</span>
                </div>
                <ChevronRight size={16} className="chevron-arrow" />
              </div>

              <div className="checklist-item pending">
                <div className="item-left">
                  <span className="empty-circle-icon" />
                  <span className="item-name">Add Saved Address</span>
                </div>
                <ChevronRight size={16} className="chevron-arrow" />
              </div>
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
              <p className="card-section-desc">Customize your travel style and recommendations</p>
            </div>
          </div>

          <div className="pref-section-wrap">
            <h4 className="pref-heading">Travel Interests & Styles</h4>
            <div className="pref-chips-list">
              {['Mountain Hiking', 'Luxury Villas', 'Local Food Dining', 'Lake Retreats', 'Beachfront', 'Cultural Tours'].map((pref) => (
                <span key={pref} className="pref-chip active">
                  <Check size={14} />
                  <span>{pref}</span>
                </span>
              ))}
            </div>

            <div className="pref-grid-row">
              <div className="pref-input-card">
                <span className="pref-label">Preferred Currency</span>
                <span className="pref-val">USD ($) - United States Dollar</span>
              </div>
              <div className="pref-input-card">
                <span className="pref-label">Language</span>
                <span className="pref-val">English (US)</span>
              </div>
            </div>
          </div>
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
            <button type="button" className="edit-section-btn">
              <Plus size={15} />
              <span>Add Address</span>
            </button>
          </div>

          <div className="addresses-list-grid">
            <div className="address-item-card primary">
              <div className="address-card-top">
                <span className="address-type-badge">Home (Primary)</span>
                <span className="verified-badge">Default</span>
              </div>
              <p className="address-street">247 Sunset Boulevard, Suite 400</p>
              <p className="address-city">Malibu, CA 90265, United States</p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Payment Methods */}
      {activeTab === 'payments' && (
        <div className="profile-tab-content-card">
          <div className="card-top-header">
            <div>
              <h3 className="card-section-title">Payment Methods</h3>
              <p className="card-section-desc">Manage your saved credit cards and payment options</p>
            </div>
            <button type="button" className="edit-section-btn">
              <Plus size={15} />
              <span>Add Payment Method</span>
            </button>
          </div>

          <div className="payment-cards-grid">
            <div className="payment-card-item">
              <CreditCard size={28} className="payment-icon" />
              <div className="payment-details">
                <span className="card-brand">Visa ending in 4242</span>
                <span className="card-expiry">Expires 12/28</span>
              </div>
              <span className="verified-badge">Default</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Account & Security */}
      {activeTab === 'security' && (
        <div className="profile-tab-content-card">
          <div className="card-top-header">
            <div>
              <h3 className="card-section-title">Account & Security</h3>
              <p className="card-section-desc">Manage credentials and authentication methods</p>
            </div>
          </div>

          <div className="security-settings-list">
            <div className="security-row">
              <div>
                <h4 className="sec-item-title">Password</h4>
                <p className="sec-item-desc">Last changed 2 months ago</p>
              </div>
              <button type="button" className="btn btn-outline btn-sm">
                Change Password
              </button>
            </div>

            <div className="security-row">
              <div>
                <h4 className="sec-item-title">Two-Factor Authentication</h4>
                <p className="sec-item-desc">Add an extra layer of security to your account</p>
              </div>
              <span className="verified-badge">Enabled</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
