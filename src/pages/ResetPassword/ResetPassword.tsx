import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Heart, Lock, ArrowRight, AlertCircle } from 'lucide-react'
import { resetPasswordApi } from '../../services/authService'
import '../Login/Auth.css'

const ResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      await resetPasswordApi(token, password)
      navigate('/login', { replace: true })
    } catch (err: any) {
      setError(
        err?.message ||
          'This reset link is invalid or expired. Please request a new one.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-icon-wrap">
            <Heart size={24} fill="#db2777" color="#db2777" />
          </div>
          <h1>Reset Password</h1>
          <p>Choose a new password for your account.</p>
        </div>

        {!token && (
          <div className="auth-error-banner" role="alert">
            <AlertCircle size={16} />
            <span>
              This reset link is missing its token. Please request a new link
              from the forgot-password page.
            </span>
          </div>
        )}
        {error && (
          <div className="auth-error-banner" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label htmlFor="password">New Password</label>
            <div className="input-with-icon">
              <Lock size={17} className="field-icon" />
              <input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                autoComplete="new-password"
              />
            </div>
          </div>
          <div className="auth-field">
            <label htmlFor="confirm">Confirm Password</label>
            <div className="input-with-icon">
              <Lock size={17} className="field-icon" />
              <input
                id="confirm"
                type="password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Repeat your new password"
                autoComplete="new-password"
              />
            </div>
          </div>
          <button
            type="submit"
            className="auth-submit-btn"
            disabled={submitting || !token}
          >
            {submitting ? 'Resetting…' : 'Reset Password'} <ArrowRight size={16} />
          </button>
        </form>

        <div className="auth-footer">
          <p>
            <Link to="/forgot-password" className="auth-link">
              Request a new reset link
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}

export default ResetPassword
