import { useState, useRef, useEffect, type ReactNode } from 'react'
import { ArrowLeft, AlertCircle } from 'lucide-react'
import { TripMateLogo } from '@/components/common/TripMateLogo'
import { ThemeToggle } from '@/components/common/ThemeToggle'

interface OtpVerificationViewProps {
  illustration: ReactNode
  title: string
  subtitlePrefix: string
  targetValue: string
  subtitleSuffix: string
  submitLabel: string
  backLabel: string
  onBack: () => void
  onVerify: (code: string) => Promise<void> | void
  onResend?: () => void
  initialSeconds?: number
}

const OTP_LENGTH = 6

function formatCountdown(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

/** Shared full-page OTP verification layout with 6-digit input boxes and resend timer. */
export function OtpVerificationView({
  illustration,
  title,
  subtitlePrefix,
  targetValue,
  subtitleSuffix,
  submitLabel,
  backLabel,
  onBack,
  onVerify,
  onResend,
  initialSeconds = 45,
}: OtpVerificationViewProps) {
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''))
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const inputRefs = useRef<Array<HTMLInputElement | null>>([])

  useEffect(() => {
    inputRefs.current[0]?.focus()
  }, [])

  useEffect(() => {
    if (secondsLeft <= 0) return
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [secondsLeft])

  const focusInput = (index: number) => {
    inputRefs.current[index]?.focus()
    inputRefs.current[index]?.select()
  }

  const handleChange = (index: number, rawValue: string) => {
    const cleanDigits = rawValue.replace(/\D/g, '')
    setErrorMsg(null)

    if (!cleanDigits) {
      const next = [...digits]
      next[index] = ''
      setDigits(next)
      return
    }

    // Handle multi-digit input (e.g., browser OTP autofill or paste)
    if (cleanDigits.length > 1) {
      const next = [...digits]
      let cursor = index
      for (const ch of cleanDigits) {
        if (cursor >= OTP_LENGTH) break
        next[cursor] = ch
        cursor += 1
      }
      setDigits(next)
      focusInput(Math.min(cursor, OTP_LENGTH - 1))
      return
    }

    const next = [...digits]
    next[index] = cleanDigits
    setDigits(next)

    if (index < OTP_LENGTH - 1) {
      focusInput(index + 1)
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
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
      return
    }

    if (e.key === 'ArrowLeft' && index > 0) {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const code = digits.join('')
    if (code.length < OTP_LENGTH) {
      setErrorMsg('Please enter the complete 6-digit verification code.')
      const firstEmpty = digits.findIndex((d) => !d)
      focusInput(firstEmpty === -1 ? OTP_LENGTH - 1 : firstEmpty)
      return
    }

    try {
      setErrorMsg(null)
      setIsSubmitting(true)
      await onVerify(code)
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Verification failed. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResendClick = () => {
    if (secondsLeft > 0) return
    setDigits(Array(OTP_LENGTH).fill(''))
    setErrorMsg(null)
    setSecondsLeft(initialSeconds)
    onResend?.()
    focusInput(0)
  }

  return (
    <div className="auth-fullscreen-page verify-fullscreen-page">
      <div className="auth-fullscreen-backdrop backdrop-login" />
      <div className="auth-fullscreen-overlay" />

      <div className="auth-theme-toggle-wrapper">
        <ThemeToggle className="auth-theme-toggle" />
      </div>

      <div className="verify-center-container">
        <div className="auth-form-card verify-form-card">
          <div className="verify-card-logo">
            <TripMateLogo size="md" />
          </div>

          <div className="verify-illustration-wrap" aria-hidden="true">
            {illustration}
          </div>

          <h1 className="auth-card-title verify-card-title">{title}</h1>

          <p className="verify-card-subtitle">
            {subtitlePrefix}{' '}
            <strong className="verify-target-highlight">{targetValue}</strong>
            {subtitleSuffix}
          </p>

          {errorMsg && (
            <div className="auth-error-banner verify-error-banner" role="alert">
              <AlertCircle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="verify-otp-form" noValidate>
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
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  aria-label={`Verification digit ${index + 1}`}
                  className={`verify-otp-box ${digit ? 'is-filled' : ''}`}
                />
              ))}
            </div>

            <button
              type="submit"
              className="auth-btn-primary verify-submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Verifying...' : submitLabel}
            </button>
          </form>

          <div className="verify-resend-row">
            <span>Didn&apos;t receive the code?</span>{' '}
            {secondsLeft > 0 ? (
              <span className="verify-resend-timer">
                Resend in {formatCountdown(secondsLeft)}
              </span>
            ) : (
              <button
                type="button"
                className="verify-resend-btn"
                onClick={handleResendClick}
              >
                Resend Code
              </button>
            )}
          </div>

          <button type="button" className="verify-back-link" onClick={onBack}>
            <ArrowLeft size={16} />
            <span>{backLabel}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

