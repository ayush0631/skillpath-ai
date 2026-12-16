import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../utils/axios'
import InputField from '../components/ui/InputField'
import Button from '../components/ui/Button'
import toast from 'react-hot-toast'

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!/\S+@\S+\.\S+/.test(email)) { toast.error('Enter a valid email'); return }
    setIsLoading(true)
    try {
      await api.post('/auth/forgot-password', { email })
      setSent(true)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Something went wrong')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card animate-fade-up">
        <div className="auth-card__header">
          <div className="auth-card__logo">
            <img src="/logo.svg" alt="logo" width={32} height={32} /><span>SkillPath <span className="gradient-text">AI</span></span>
          </div>
          <h2 className="auth-card__title">Forgot Password</h2>
          <p className="auth-card__subtitle">
            {sent
              ? 'If an account with that email exists, we sent a reset link. It expires in 15 minutes.'
              : "Enter your email and we'll send you a reset link"}
          </p>
        </div>

        {!sent && (
          <form onSubmit={handleSubmit} className="auth-form">
            <InputField
              label="Email" id="email" type="email" value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com" required autoComplete="email"
            />
            <Button type="submit" variant="primary" isLoading={isLoading} className="btn--full">
              Send Reset Link
            </Button>
          </form>
        )}

        <p className="auth-footer"><Link to="/login">Back to sign in</Link></p>
      </div>
    </div>
  )
}

export default ForgotPasswordPage