import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Mail, Phone, ShieldCheck, X } from 'lucide-react'
import { useAppDispatch } from '@/app/hooks'
import { verifyUserEmail, verifyUserPhone } from '@/features/auth/slices/authSlice'
import { updateUserProfile } from '@/features/user/slices/userSlice'

interface ProfileVerificationModalProps {
  mode: 'email' | 'phone' | null
  initialEmail: string
  initialPhone: string
  onClose: () => void
  onVerified: (message: string) => void
}

const OTP_LENGTH = 6

export function ProfileVerificationModal({
  mode,
  initialEmail,
  initialPhone,
  onClose,
  onVerified,
}: ProfileVerificationModalProps) {
  const dispatch = useAppDispatch()
  const [phoneInput, setPhoneInput] = useState(initialPhone)
  const [codeSent, setCodeSent] = useState(mode === 'email' || Boolean(initialPhone))
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''))
  const [secondsLeft, setSecondsLeft] = useState(45)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const inputRefs = useRef<Array<HTMLInputElement | null>>([])

  useEffect(() => {
    if (!mode || !codeSent || secondsLeft <= 0) return
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [mode, codeSent, secondsLeft])

  if (!mode) return null

  const isEmail = mode === 'email'

  const focusInput = (index: number) => {
    inputRefs.current[index]?.focus()
    inputRefs.current[index]?.select()
  }

  const handleDigitChange = (index: number, rawValue: string) => {
    const clean = rawValue.replace(/\D/g, '')
    setErrorMsg(null)

    if (!clean) {
      const next = [...digits]
      next[index] = ''
      setDigits(next)
      return
    }

    if (clean.length > 1) {
      const next = [...digits]
      let cursor = index
      for (const ch of clean) {
        if (cursor >= OTP_LENGTH) break
        next[cursor] = ch
        cursor += 1
      }
      setDigits(next)
      focusInput(Math.min(cursor, OTP_LENGTH - 1))
      return
    }

    const next = [...digits]
    next[index] = clean
    setDigits(next)
    if (index < OTP_LENGTH - 1) {
      focusInput(index + 1)
    }
  }

  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        const next = [...digits]
        next[index] = ''
        setDigits(next)
      } else if (index > 0) {
        const next = [...digits]
        next[index - 1] = ''
        setDigits(next)
        focusInput(index - 1)
      }
      e.preventDefault()
    } else if (e.key === 'ArrowLeft' && index > 0) {
      focusInput(index - 1)
      e.preventDefault()
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      focusInput(index + 1)
      e.preventDefault()
    }
  }

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH)
    if (!pasted) return
    e.preventDefault()
    const next = Array(OTP_LENGTH).fill('')
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i]
    }
    setDigits(next)
    setErrorMsg(null)
    focusInput(Math.min(pasted.length, OTP_LENGTH - 1))
  }

  const handleSendPhoneCode = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = phoneInput.trim()
    if (trimmed.length < 7 || trimmed.length > 20) {
      setErrorMsg('Please enter a valid phone number (7 to 20 characters).')
      return
    }
    setErrorMsg(null)
    setCodeSent(true)
    setSecondsLeft(45)
  }

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedCode = digits.join('')
    if (trimmedCode.length < OTP_LENGTH) {
      setErrorMsg('Please enter the complete 6-digit verification code.')
      const firstEmpty = digits.findIndex((d) => !d)
      focusInput(firstEmpty === -1 ? OTP_LENGTH - 1 : firstEmpty)
      return
    }

    try {
      setErrorMsg(null)
      setIsSubmitting(true)
      if (isEmail) {
        const res = await dispatch(
          verifyUserEmail({ code: trimmedCode, email: initialEmail }),
        ).unwrap()
        dispatch(
          updateUserProfile({
            id: res.user.id,
            email: res.user.email,
            isEmailVerified: true,
          }),
        )
        onVerified('Email address verified successfully.')
      } else {
        const trimmedPhone = phoneInput.trim()
        const updatedUser = await dispatch(
          verifyUserPhone({ phone: trimmedPhone, code: trimmedCode }),
        ).unwrap()
        dispatch(
          updateUserProfile({
            id: updatedUser.id,
            phoneNumber: updatedUser.phone ?? trimmedPhone,
            isPhoneVerified: true,
          }),
        )
        onVerified('Phone number saved and verified successfully.')
      }
      onClose()
    } catch (err: unknown) {
      setErrorMsg(
        typeof err === 'string'
          ? err
          : err instanceof Error
            ? err.message
            : 'Verification failed. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="role-modal-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="role-modal-card profile-verify-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="profile-modal-close"
          onClick={onClose}
          aria-label="Close verification modal"
        >
          <X size={18} />
        </button>

        <div className="profile-verify-icon">
          {isEmail ? <Mail size={22} /> : <Phone size={22} />}
        </div>

        <h2 className="role-modal-title">
          {isEmail ? 'Verify Your Email Address' : 'Add & Verify Phone Number'}
        </h2>
        <p className="role-modal-subtitle">
          {isEmail ? (
            <>
              Enter the 6-digit verification code for{' '}
              <strong className="verify-target-highlight">{initialEmail}</strong>.
            </>
          ) : codeSent ? (
            <>
              Enter the 6-digit verification code sent to{' '}
              <strong className="verify-target-highlight">{phoneInput.trim()}</strong>.
            </>
          ) : (
            'Enter your phone number to receive a 6-digit verification code.'
          )}
        </p>

        {errorMsg && (
          <div className="auth-error-banner role-modal-error" role="alert">
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        {!isEmail && !codeSent ? (
          <form onSubmit={handleSendPhoneCode} className="profile-verify-form">
            <div className="edit-field-group full-width">
              <label htmlFor="verify-phone-input">Phone Number</label>
              <input
                id="verify-phone-input"
                type="tel"
                placeholder="+91 98765 43210"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                required
              />
            </div>
            <button
              type="submit"
              className="auth-btn-primary verify-submit-btn profile-verify-submit-btn"
            >
              Send Verification Code
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifySubmit} className="profile-verify-form">
            {!isEmail && (
              <div className="edit-field-group full-width">
                <label htmlFor="verify-phone-edit">Phone Number</label>
                <input
                  id="verify-phone-edit"
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="verify-otp-grid" role="group" aria-label="6-digit verification code">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  maxLength={OTP_LENGTH}
                  value={digit}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleDigitKeyDown(index, e)}
                  onPaste={handlePaste}
                  aria-label={`Verification digit ${index + 1}`}
                  className={`verify-otp-box ${digit ? 'is-filled' : ''}`}
                />
              ))}
            </div>

            <button
              type="submit"
              className="auth-btn-primary verify-submit-btn profile-verify-submit-btn"
              disabled={isSubmitting}
            >
              <ShieldCheck size={17} />
              <span>
                {isSubmitting
                  ? 'Verifying...'
                  : isEmail
                    ? 'Verify Email'
                    : 'Verify Phone'}
              </span>
            </button>

            <div className="verify-resend-row">
              {secondsLeft > 0 ? (
                <span>
                  Didn&apos;t receive the code?{' '}
                  <strong className="verify-resend-timer">
                    Resend in 00:{String(secondsLeft).padStart(2, '0')}
                  </strong>
                </span>
              ) : (
                <button
                  type="button"
                  className="verify-resend-btn"
                  onClick={() => {
                    setDigits(Array(OTP_LENGTH).fill(''))
                    setSecondsLeft(45)
                    focusInput(0)
                  }}
                >
                  Resend Code
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
