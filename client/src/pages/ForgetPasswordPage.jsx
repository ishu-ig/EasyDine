import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const STR_COLORS = ['', '#d32f2f', '#e65100', '#f9a825', '#2e7d32']
const STR_LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong']

function getStrength(p) {
  if (!p) return 0
  let s = 0
  if (p.length >= 8) s++
  if (/[A-Z]/.test(p)) s++
  if (/[0-9]/.test(p)) s++
  if (/[^A-Za-z0-9]/.test(p)) s++
  return s
}

const ArrowIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <path d="M3 7h8M8 4l3 3-3 3" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <path d="M2.5 7.5l3 3 6-6" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const ErrorIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
    <circle cx="6" cy="6" r="5.5" stroke="#d32f2f" />
    <path d="M6 3.5v3M6 8.5v.3" stroke="#d32f2f" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
)

const BackIcon = () => (
  <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
    <path d="M11 7H3M6 4L3 7l3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const EyeIcon = ({ visible }) => visible
  ? <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 2l12 12M6.5 6.7A2 2 0 0 0 9.3 9.5M4 4.7C2.5 5.8 1.5 7.5 1.5 8S4 13 8 13c1.2 0 2.3-.3 3.2-.8M7 3.1C7.3 3 7.7 3 8 3c4 0 6.5 4.5 6.5 5a8 8 0 0 1-1.5 2.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
  : <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5Z" stroke="currentColor" strokeWidth="1.2" /><circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.2" /></svg>

export default function ForgetPasswordPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1) // 1 | 2 | 3

  // step 1 state
  const [username, setUsername] = useState('')

  // step 2 state
  const [otp, setOtp] = useState('')

  // step 3 state
  const [showPw, setShowPw] = useState(false)
  const [showCpw, setShowCpw] = useState(false)
  const [pwData, setPwData] = useState({ password: '', cpassword: '' })

  // shared
  const [errorMessage, setErrorMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const strength = getStrength(pwData.password)

  /* ---------------- Step 1: find account ---------------- */

  function handleUsernameInput(e) {
    setUsername(e.target.value)
    setErrorMessage('')
  }

  async function submitStep1(e) {
    e.preventDefault()
    if (!username.trim()) { setErrorMessage('Please enter your username or email.'); return }
    setLoading(true)
    try {
      let res = await fetch(`${process.env.REACT_APP_BACKEND_SERVER}/api/user/forgetPassword-1`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username }),
      })
      res = await res.json()
      if (res.result === 'Done') {
        setErrorMessage('')
        setStep(2)
      } else {
        setErrorMessage('No account found with this username or email.')
      }
    } catch {
      alert('Internal Server Error')
    } finally {
      setLoading(false)
    }
  }

  /* ---------------- Step 2: verify OTP ---------------- */

  function handleOtpInput(e) {
    setOtp(e.target.value)
    setErrorMessage('')
  }

  async function submitStep2(e) {
    e.preventDefault()
    setLoading(true)
    try {
      let res = await fetch(`${process.env.REACT_APP_BACKEND_SERVER}/api/user/forgetPassword-2`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username, otp }),
      })
      res = await res.json()
      if (res.result === 'Done') {
        setErrorMessage('')
        setStep(3)
      } else {
        setErrorMessage(res.reason || 'Invalid or expired OTP.')
      }
    } catch {
      alert('Internal Server Error')
    } finally {
      setLoading(false)
    }
  }

  function backToStep1() {
    setStep(1)
    setOtp('')
    setErrorMessage('')
  }

  /* ---------------- Step 3: set new password ---------------- */

  function handlePwInput(e) {
    const { name, value } = e.target
    setErrorMessage('')
    setPwData(old => ({ ...old, [name]: value }))
  }

  async function submitStep3(e) {
    e.preventDefault()
    if (pwData.password !== pwData.cpassword) {
      setErrorMessage("Passwords don't match. Please try again.")
      return
    }
    setLoading(true)
    try {
      let res = await fetch(`${process.env.REACT_APP_BACKEND_SERVER}/api/user/forgetPassword-3`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username, password: pwData.password }),
      })
      res = await res.json()
      if (res.result === 'Done') {
        navigate('/login')
      } else {
        setErrorMessage(res.reason)
      }
    } catch {
      alert('Internal Server Error')
    } finally {
      setLoading(false)
    }
  }

  /* ---------------- Shared header bits ---------------- */

  const stepMeta = {
    1: { title: 'Find your account', sub: "Enter your username or email and we'll send a verification code." },
    2: { title: 'Enter the OTP', sub: 'We sent a one-time password to your registered email address.' },
    3: { title: 'Set new password', sub: "Choose a strong password you haven't used before." },
  }[step]

  return (
    <>
      <div className="fp-page">
        <div className="fp-wrap">
          <div className="fp-brand-header">
            <div className="fp-logo-mark">
              <i className="fa fa-utensils"></i>
            </div>
            <h1>Reset your password</h1>
            <p>Follow the steps below to get back into your account.</p>
          </div>

          <div className="fp-card">
          {step > 1 && (
            <button
              type="button"
              className="fp-back"
              onClick={step === 2 ? backToStep1 : undefined}
              disabled={step === 3}
              style={step === 3 ? { visibility: 'hidden', height: 0, marginBottom: 0 } : undefined}
            >
              <BackIcon /> Back
            </button>
          )}

          <div className="fp-badge">
            <div className="fp-badge-dot" />
            STEP {step} OF 3
          </div>

          <h2 className="fp-title">{stepMeta.title}</h2>
          <p className="fp-sub">{stepMeta.sub}</p>

          <div className="fp-progress">
            <div className={`fp-seg${step >= 1 ? ' on' : ''}`} />
            <div className={`fp-seg${step >= 2 ? ' on' : ''}`} />
            <div className={`fp-seg${step >= 3 ? ' on' : ''}`} />
          </div>

          {/* ---------------- Step 1 ---------------- */}
          {step === 1 && (
            <form onSubmit={submitStep1}>
              <div>
                <label className="fp-label">Username or email</label>
                <input
                  type="text"
                  value={username}
                  onChange={handleUsernameInput}
                  placeholder="you@example.com"
                  className={`fp-input${errorMessage ? ' fp-err' : ''}`}
                />
                {errorMessage && (
                  <p className="fp-error-msg"><ErrorIcon /> {errorMessage}</p>
                )}
              </div>

              <button type="submit" className="fp-btn" disabled={loading}>
                {loading ? (<><div className="fp-spinner" /> Sending…</>) : (<>Send OTP <ArrowIcon /></>)}
              </button>
            </form>
          )}

          {/* ---------------- Step 2 ---------------- */}
          {step === 2 && (
            <form onSubmit={submitStep2}>
              <div>
                <label className="fp-label">One-time password</label>
                <input
                  type="text"
                  value={otp}
                  onChange={handleOtpInput}
                  placeholder="— — — — — —"
                  maxLength={6}
                  className={`fp-input-otp${errorMessage ? ' fp-err' : ''}`}
                />
                {errorMessage && (
                  <p className="fp-error-msg"><ErrorIcon /> {errorMessage}</p>
                )}
              </div>

              <div className="fp-hint">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0, marginTop: 1 }}>
                  <circle cx="7" cy="7" r="6.5" stroke="#9ca3af" />
                  <path d="M7 6.5v4M7 4.5v.5" stroke="#9ca3af" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
                <p className="fp-hint-text">
                  Didn't receive it? Check your spam folder, or{' '}
                  <button type="button" className="fp-hint-link" onClick={backToStep1}>
                    go back
                  </button>{' '}
                  to request a new code.
                </p>
              </div>

              <button type="submit" className="fp-btn" disabled={loading}>
                {loading ? (<><div className="fp-spinner" /> Verifying…</>) : (<>Verify OTP <ArrowIcon /></>)}
              </button>
            </form>
          )}

          {/* ---------------- Step 3 ---------------- */}
          {step === 3 && (
            <form onSubmit={submitStep3}>
              <div className="fp-field">
                <label className="fp-label">New password</label>
                <div className="fp-pw-wrap">
                  <input
                    type={showPw ? 'text' : 'password'}
                    name="password"
                    value={pwData.password}
                    onChange={handlePwInput}
                    placeholder="Enter new password"
                    className="fp-input"
                    required
                  />
                  <button type="button" className="fp-eye" onClick={() => setShowPw(p => !p)}>
                    <EyeIcon visible={showPw} />
                  </button>
                </div>
                {pwData.password && (
                  <>
                    <div className="str-bar">
                      {[1, 2, 3, 4].map(i => (
                        <div
                          key={i}
                          className="str-seg"
                          style={{ background: i <= strength ? STR_COLORS[strength] : undefined }}
                        />
                      ))}
                    </div>
                    <p className="str-label" style={{ color: STR_COLORS[strength] }}>
                      {STR_LABELS[strength]}
                    </p>
                  </>
                )}
              </div>

              <div className="fp-field">
                <label className="fp-label">Confirm password</label>
                <div className="fp-pw-wrap">
                  <input
                    type={showCpw ? 'text' : 'password'}
                    name="cpassword"
                    value={pwData.cpassword}
                    onChange={handlePwInput}
                    placeholder="Repeat your password"
                    className={`fp-input${errorMessage ? ' fp-err' : ''}`}
                    required
                  />
                  <button type="button" className="fp-eye" onClick={() => setShowCpw(p => !p)}>
                    <EyeIcon visible={showCpw} />
                  </button>
                </div>
                {errorMessage && (
                  <p className="fp-error-msg"><ErrorIcon /> {errorMessage}</p>
                )}
              </div>

              <div className="fp-divider" />

              <label className="fp-check-row">
                <input type="checkbox" id="rememberMe" />
                <span className="fp-check-label">Keep me signed in after reset</span>
              </label>

              <button type="submit" className="fp-btn" disabled={loading} style={{ marginTop: 24 }}>
                {loading ? (<><div className="fp-spinner" /> Resetting…</>) : (<>Reset password <CheckIcon /></>)}
              </button>
            </form>
          )}
          </div>
        </div>
      </div>
    </>
  )
}