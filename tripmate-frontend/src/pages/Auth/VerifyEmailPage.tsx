import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { setUser } from '@/features/auth/slices/authSlice'
import { OtpVerificationView } from '@/features/auth/components/OtpVerificationView'
import { RoleSelectionModal } from '@/features/auth/components/RoleSelectionModal'

function EmailVerifyIllustration() {
  return (
    <svg
      width="116"
      height="92"
      viewBox="0 0 116 92"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Soft lavender backdrop blob */}
      <ellipse cx="56" cy="52" rx="44" ry="34" fill="#F1EBFF" />

      {/* Envelope back flap */}
      <path
        d="M25 36L56 17L87 36V42H25V36Z"
        fill="#7C3AED"
      />

      {/* Inner white letter sheet */}
      <rect
        x="32"
        y="24"
        width="48"
        height="34"
        rx="4"
        fill="#FFFFFF"
        stroke="#7C3AED"
        strokeWidth="2.5"
      />

      {/* Envelope front pocket */}
      <path
        d="M25 37C25 35.9 26.2 35.2 27.1 35.8L56 54.5L84.9 35.8C85.8 35.2 87 35.9 87 37V70C87 72.76 84.76 75 82 75H30C27.24 75 25 72.76 25 70V37Z"
        fill="#9F7AEA"
      />
      <path
        d="M25 69.5L47 50.5L56 56.5L65 50.5L87 69.5C86.2 72.6 83.4 75 80 75H32C28.6 75 25.8 72.6 25 69.5Z"
        fill="#B794F4"
      />

      {/* Spark / notification burst lines */}
      <path d="M94 24L98 16" stroke="#6D28D9" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M99 30L106 26" stroke="#6D28D9" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M99 37L105 38" stroke="#6D28D9" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  )
}

/** Dedicated email OTP verification page. */
export function VerifyEmailPage() {
  const [showRolePopup, setShowRolePopup] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const dispatch = useAppDispatch()
  const { user } = useAppSelector((state) => state.auth)

  const stateEmail = (location.state as { email?: string } | null)?.email
  const targetEmail = stateEmail || user?.email || 'anuj.kumar@email.com'

  const handleVerifyEmail = async () => {
    if (user) {
      dispatch(setUser({ ...user, isEmailVerified: true }))
    }
    setShowRolePopup(true)
  }

  return (
    <>
      <OtpVerificationView
        illustration={<EmailVerifyIllustration />}
        title="Verify Your Email"
        subtitlePrefix="We've sent a 6-digit verification code to"
        targetValue={targetEmail}
        subtitleSuffix=". Please enter the code below to verify your email address."
        submitLabel="Verify Email"
        backLabel="Back to Sign Up"
        onBack={() => navigate(ROUTES.REGISTER)}
        onVerify={handleVerifyEmail}
      />

      <RoleSelectionModal
        isOpen={showRolePopup}
        email={targetEmail}
        onComplete={() => {
          setShowRolePopup(false)
          navigate(ROUTES.HOME, { replace: true })
        }}
      />
    </>
  )
}

