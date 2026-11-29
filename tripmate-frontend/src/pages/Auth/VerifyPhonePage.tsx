import { useLocation, useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { setUserProfile } from '@/features/user/slices/userSlice'
import { OtpVerificationView } from '@/features/auth/components/OtpVerificationView'

function PhoneVerifyIllustration() {
  return (
    <svg
      width="116"
      height="92"
      viewBox="0 0 116 92"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Soft lavender backdrop blob */}
      <ellipse cx="58" cy="50" rx="44" ry="34" fill="#F1EBFF" />

      {/* Smartphone body */}
      <rect
        x="34"
        y="12"
        width="40"
        height="70"
        rx="6.5"
        fill="#FFFFFF"
        stroke="#475569"
        strokeWidth="2.5"
      />
      {/* Top speaker bar */}
      <rect x="49" y="16" width="10" height="2" rx="1" fill="#64748B" />
      {/* Inner screen backdrop */}
      <rect x="38" y="21" width="32" height="52" rx="2.5" fill="#F8FAFC" />
      {/* Subtle mountain/scenic screen detail */}
      <path d="M40 66L50 54L58 62L63 57L68 66H40Z" fill="#E9D5FF" />
      {/* Bottom home bar */}
      <rect x="47" y="76" width="14" height="2.2" rx="1.1" fill="#94A3B8" />

      {/* Purple SMS chat bubble */}
      <path
        d="M55 34C55 30.69 57.69 28 61 28H88C91.31 28 94 30.69 94 34V49C94 52.31 91.31 55 88 55H68L59 62V55H61C57.69 55 55 52.31 55 49V34Z"
        fill="#7C3AED"
      />
      {/* Three message dots */}
      <circle cx="67.5" cy="41.5" r="2.3" fill="#FFFFFF" />
      <circle cx="75" cy="41.5" r="2.3" fill="#FFFFFF" />
      <circle cx="82.5" cy="41.5" r="2.3" fill="#FFFFFF" />
    </svg>
  )
}

/** Dedicated phone number OTP verification page. */
export function VerifyPhonePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const dispatch = useAppDispatch()
  const { profile } = useAppSelector((state) => state.user)

  const statePhone = (location.state as { phone?: string } | null)?.phone
  const targetPhone = statePhone || profile?.phoneNumber || '+91 98765 43210'

  const handleVerifyPhone = async () => {
    if (profile) {
      dispatch(setUserProfile({ ...profile, isPhoneVerified: true }))
    }
    navigate(ROUTES.HOME, { replace: true })
  }

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1)
    } else {
      navigate(ROUTES.VERIFY_EMAIL)
    }
  }

  return (
    <OtpVerificationView
      illustration={<PhoneVerifyIllustration />}
      title="Verify Your Phone Number"
      subtitlePrefix="We've sent a 6-digit verification code to"
      targetValue={targetPhone}
      subtitleSuffix=". Enter the code below to verify your phone number."
      submitLabel="Verify Phone"
      backLabel="Back to Previous"
      onBack={handleBack}
      onVerify={handleVerifyPhone}
    />
  )
}
