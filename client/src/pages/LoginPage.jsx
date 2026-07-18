import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
// import HeroSection from '../Components/HeroSection'

const OTP_LENGTH = 6
const RESEND_SECONDS = 30

export default function LoginPage() {
    let navigate = useNavigate()

    // which login method is active
    const [mode, setMode] = useState('password') // 'password' | 'otp'

    return (
        <>
            {/* <HeroSection title="Login" /> */}

            <div className="auth-page">
                <div className="auth-wrap">

                    {/* Logo / Brand Mark */}
                    <div className="auth-header">
                        <div className="auth-logo-mark">
                            <i className="fa fa-utensils"></i>
                        </div>
                        <h2>Welcome back</h2>
                        <p>Sign in to continue your food journey</p>
                    </div>

                    {/* Card */}
                    <div className="auth-card">
                        {/* Tab switcher */}
                        <ModeSwitcher mode={mode} setMode={setMode} />

                        {mode === 'password'
                            ? <PasswordLogin navigate={navigate} />
                            : <OtpLogin navigate={navigate} />
                        }

                        {/* Sign up link */}
                        <p className="auth-footer-text">
                            Don't have an account?{' '}
                            <Link to="/signup">Sign up free</Link>
                        </p>
                    </div>
                </div>
            </div>
        </>
    )
}

/* ---------------------------------------------------------------- */
/* Tab switcher                                                      */
/* ---------------------------------------------------------------- */

function ModeSwitcher({ mode, setMode }) {
    const tabs = [
        { key: 'password', label: 'Password', icon: 'fa-lock' },
        { key: 'otp', label: 'Phone OTP', icon: 'fa-mobile-alt' }
    ]
    return (
        <div className="auth-switcher">
            {tabs.map(tab => {
                const active = mode === tab.key
                return (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => setMode(tab.key)}
                        className={active ? 'active' : ''}
                    >
                        <i className={`fa ${tab.icon}`}></i>
                        {tab.label}
                    </button>
                )
            })}
        </div>
    )
}

/* ---------------------------------------------------------------- */
/* Shared bits                                                       */
/* ---------------------------------------------------------------- */

function ErrorBanner({ message }) {
    if (!message) return null
    return (
        <div className="auth-banner auth-banner-error">
            <i className="fa fa-exclamation-circle"></i>
            {message}
        </div>
    )
}

function SuccessBanner({ message }) {
    if (!message) return null
    return (
        <div className="auth-banner auth-banner-success">
            <i className="fa fa-check-circle"></i>
            {message}
        </div>
    )
}

function PrimaryButton({ children, ...props }) {
    return (
        <button {...props} className="auth-submit-btn">
            {children}
        </button>
    )
}

// Google/Facebook aren't wired up yet — shown but disabled, same
// treatment as the Signup page, so the two auth screens stay consistent.
function SocialLoginRow() {
    return (
        <>
            <div className="auth-social-row">
                {[
                    { icon: 'fab fa-google', label: 'Google' },
                    { icon: 'fab fa-facebook-f', label: 'Facebook' }
                ].map(({ icon, label }) => (
                    <button
                        key={label}
                        type="button"
                        disabled={true}
                        title="Will be added soon"
                        className="auth-social-btn"
                        style={{ opacity: 0.55, cursor: 'not-allowed' }}
                    >
                        <i className={icon}></i>
                        {label}
                    </button>
                ))}
            </div>
            <p style={{ textAlign: 'center', margin: '8px 0 0', fontSize: '0.75rem', color: '#A8998C' }}>
                Google & Facebook sign in coming soon
            </p>
        </>
    )
}

/* ---------------------------------------------------------------- */
/* Password login (username/email + password)                       */
/* ---------------------------------------------------------------- */

function PasswordLogin({ navigate }) {
    const [showPassword, setShowPassword] = useState(false)
    let [data, setData] = useState({ username: "", password: "" })
    let [errorMessage, setErrorMessage] = useState("")
    let [submitting, setSubmitting] = useState(false)

    function getInputData(e) {
        let { name, value } = e.target
        setErrorMessage("")
        setData((old) => ({ ...old, [name]: value }))
    }

    async function postData(e) {
        e.preventDefault()
        setSubmitting(true)
        try {
            let response = await fetch(`${process.env.REACT_APP_BACKEND_SERVER}/api/user/login`, {
                method: "POST",
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ username: data.username, password: data.password })
            })
            response = await response.json()
            if (response.result === "Done" && response.data.active === false) {
                setErrorMessage("Your account is not active. Please contact us for more details.")
            } else if (response.result === "Done" && response.data.role === "Buyer") {
                localStorage.setItem("login", true)
                localStorage.setItem("name", response.data.name)
                localStorage.setItem("userid", response.data._id)
                localStorage.setItem("role", response.data.role)
                localStorage.setItem("token", response.token)
                if (response.data.address === "" || response.data.state === "" || response.data.pin === "" || response.data.phone === "" || response.data.name === "" || response.data.city === "")
                    navigate("/profile")
                else navigate("/")
            } else {
                setErrorMessage("Invalid username/email or password")
            }
        } catch (error) {
            setErrorMessage("Internal Server Error. Please try again.")
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <form onSubmit={postData}>
            {/* Username */}
            <div className="auth-field">
                <label className="auth-field-label">Username or Email</label>
                <div className="auth-input-wrap">
                    <span className="auth-input-icon"><i className="fa fa-user"></i></span>
                    <input
                        type="text"
                        name="username"
                        value={data.username}
                        onChange={getInputData}
                        style={{ paddingLeft: "40px" }}
                        placeholder="Enter your username or email"
                        className={`auth-input ${errorMessage ? ' has-error' : ''}`}
                    />
                </div>
            </div>

            {/* Password */}
            <div className="auth-field">
                <label className="auth-field-label">Password</label>
                <div className="auth-input-wrap">
                    <span className="auth-input-icon"><i className="fa fa-lock"></i></span>
                    <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={data.password}
                        onChange={getInputData}
                        style={{ paddingLeft: "40px" }}
                        placeholder="Enter your password"
                        className={`auth-input with-toggle${errorMessage ? ' has-error' : ''}`}
                    />
                    <button
                        type="button"
                        className="auth-toggle-visibility"
                        onClick={() => setShowPassword(!showPassword)}
                    >
                        <i className={`fa ${showPassword ? "fa-eye-slash" : "fa-eye"}`}></i>
                    </button>
                </div>
            </div>

            <ErrorBanner message={errorMessage} />

            {/* Remember + Forgot */}
            <div className="auth-row-between">
                <label className="auth-remember">
                    <input type="checkbox" />
                    Remember me
                </label>
                <Link to="/forgetPassword" className="auth-forgot-link">
                    Forgot password?
                </Link>
            </div>

            <PrimaryButton type="submit" disabled={submitting} style={{ marginBottom: '20px' }}>
                {submitting ? 'Signing in…' : 'Sign In'}
            </PrimaryButton>

            {/* Divider */}
            <div className="auth-divider">
                <div className="auth-divider-line"></div>
                <span>or continue with</span>
                <div className="auth-divider-line"></div>
            </div>

            {/* Social Buttons — disabled, coming soon */}
            <SocialLoginRow />
        </form>
    )
}

/* ---------------------------------------------------------------- */
/* Phone OTP login — phone + OTP shown together on one page          */
/* ---------------------------------------------------------------- */

function OtpLogin({ navigate }) {
    const [otpSent, setOtpSent] = useState(false)
    const [phone, setPhone] = useState('')
    const [otpDigits, setOtpDigits] = useState(Array(OTP_LENGTH).fill(''))
    const [errorMessage, setErrorMessage] = useState('')
    const [infoMessage, setInfoMessage] = useState('')
    const [sending, setSending] = useState(false)
    const [verifying, setVerifying] = useState(false)
    const [resendIn, setResendIn] = useState(0)
    const inputsRef = useRef([])

    useEffect(() => {
        if (resendIn <= 0) return
        const t = setInterval(() => setResendIn(s => s - 1), 1000)
        return () => clearInterval(t)
    }, [resendIn])

    function isValidPhone(value) {
        return /^[0-9]{10}$/.test(value)
    }

    async function sendOtp(e) {
        if (e) e.preventDefault()
        setErrorMessage('')
        setInfoMessage('')
        if (!isValidPhone(phone)) {
            setErrorMessage('Enter a valid 10-digit phone number.')
            return
        }
        setSending(true)
        try {
            let response = await fetch(`${process.env.REACT_APP_BACKEND_SERVER}/api/user/otpSend`, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ phone })
            })
            response = await response.json()
            if (response.result === 'Done') {
                setOtpSent(true)
                setInfoMessage(`OTP sent to +91 ${phone}`)
                setResendIn(RESEND_SECONDS)
                setOtpDigits(Array(OTP_LENGTH).fill(''))
                setTimeout(() => inputsRef.current[0]?.focus(), 50)
            } else {
                setErrorMessage(response.reason || 'Could not send OTP. Please try again.')
            }
        } catch (error) {
            setErrorMessage('Internal Server Error. Please try again.')
        } finally {
            setSending(false)
        }
    }

    function handlePhoneChange(e) {
        setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
        setErrorMessage('')
        // if user edits phone after an OTP was sent, reset OTP state
        if (otpSent) {
            setOtpSent(false)
            setInfoMessage('')
            setOtpDigits(Array(OTP_LENGTH).fill(''))
            setResendIn(0)
        }
    }

    function handleDigitChange(index, value) {
        if (value && !/^[0-9]$/.test(value)) return
        setErrorMessage('')
        const next = [...otpDigits]
        next[index] = value
        setOtpDigits(next)
        if (value && index < OTP_LENGTH - 1) {
            inputsRef.current[index + 1]?.focus()
        }
    }

    function handleDigitKeyDown(index, e) {
        if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
            inputsRef.current[index - 1]?.focus()
        }
    }

    function handlePaste(e) {
        const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH)
        if (!text) return
        e.preventDefault()
        const next = Array(OTP_LENGTH).fill('')
        text.split('').forEach((d, i) => { next[i] = d })
        setOtpDigits(next)
        inputsRef.current[Math.min(text.length, OTP_LENGTH - 1)]?.focus()
    }

    async function verifyOtp(e) {
        e.preventDefault()
        const otp = otpDigits.join('')
        if (otp.length !== OTP_LENGTH) {
            setErrorMessage(`Enter the ${OTP_LENGTH}-digit code.`)
            return
        }
        setErrorMessage('')
        setVerifying(true)
        try {
            let response = await fetch(`${process.env.REACT_APP_BACKEND_SERVER}/api/user/validateOtp`, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ phone, otp })
            })
            response = await response.json()
            if (response.result === 'Done') {
                localStorage.setItem("login", true)
                localStorage.setItem("name", response.data.name)
                localStorage.setItem("userid", response.data._id)
                localStorage.setItem("role", response.data.role)
                localStorage.setItem("token", response.token)
                if (response.data.address === "" || response.data.state === "" || response.data.pin === "" || response.data.phone === "" || response.data.name === "" || response.data.city === "")
                    navigate("/profile")
                else navigate("/")
            } else {
                setErrorMessage(response.reason || 'Invalid or expired OTP.')
            }
        } catch (error) {
            setErrorMessage('Internal Server Error. Please try again.')
        } finally {
            setVerifying(false)
        }
    }

    return (
        <form onSubmit={otpSent ? verifyOtp : sendOtp}>
            {/* Phone number - always visible */}
            <div className="auth-field" style={{ marginBottom: otpSent ? '18px' : '20px' }}>
                <label className="auth-field-label">Phone Number</label>
                <div className="auth-input-wrap">
                    <span className="auth-input-prefix">+91</span>
                    <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={phone}
                        onChange={handlePhoneChange}
                        placeholder="10-digit mobile number"
                        className={`auth-input with-prefix with-send-btn${errorMessage ? ' has-error' : ''}`}
                    />
                    {/* Inline send/resend button inside the field */}
                    <button
                        type="button"
                        onClick={sendOtp}
                        disabled={sending || (otpSent && resendIn > 0)}
                        className="auth-inline-btn"
                    >
                        {sending
                            ? 'Sending…'
                            : otpSent
                                ? (resendIn > 0 ? `Resend ${resendIn}s` : 'Resend')
                                : 'Send OTP'}
                    </button>
                </div>
            </div>

            {/* OTP boxes - appear once sent, same page */}
            {otpSent && (
                <div className="auth-field" style={{ marginBottom: '18px' }}>
                    <label className="auth-field-label">Enter OTP</label>
                    <div className="auth-otp-row">
                        {otpDigits.map((digit, i) => (
                            <input
                                key={i}
                                ref={el => inputsRef.current[i] = el}
                                type="text"
                                inputMode="numeric"
                                maxLength={1}
                                value={digit}
                                onChange={e => handleDigitChange(i, e.target.value)}
                                onKeyDown={e => handleDigitKeyDown(i, e)}
                                onPaste={handlePaste}
                                className={`auth-otp-digit${errorMessage ? ' has-error' : ''}`}
                            />
                        ))}
                    </div>
                </div>
            )}

            <ErrorBanner message={errorMessage} />
            <SuccessBanner message={!errorMessage ? infoMessage : ''} />

            {otpSent ? (
                <PrimaryButton type="submit" disabled={verifying}>
                    {verifying ? 'Verifying…' : 'Verify & Sign In'}
                </PrimaryButton>
            ) : (
                <p className="auth-otp-hint">
                    We'll text a {OTP_LENGTH}-digit code to verify it's you.
                </p>
            )}
        </form>
    )
}