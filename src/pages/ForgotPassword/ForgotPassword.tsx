import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Mail, ArrowRight, AlertCircle } from 'lucide-react'
import { forgotPasswordApi } from '../../services/authService'
import '../Login/Auth.css'

const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await forgotPasswordApi(email.trim())
      // The API response is intentionally generic; show the same message
      // whether or not the email has an account.
      setSent(true)
    } catch (err: any) {
      setError(err?.message || 'Could not send the reset link. Please try again.')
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
          <h1>Forgot Password</h1>
          <p>Enter your account email and we will send you a reset link.</p>
        </div>

        {error && (
          <div className="auth-error-banner" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}
        {sent && (
          <div className="auth-success-banner" role="status">
            If an account exists with this email, a password reset link has
            been sent. Please check your inbox.
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label htmlFor="email">Email Address</label>
            <div className="input-with-icon">
              <Mail size={17} className="field-icon" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                autoComplete="email"
              />
            </div>
          </div>
          <button type="submit" className="auth-submit-btn" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send Reset Link'} <ArrowRight size={16} />
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Remembered it?{' '}
            <Link to="/login" className="auth-link">
              Customer Login
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}

export default ForgotPassword
