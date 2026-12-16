import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../utils/axios'
import InputField from '../components/ui/InputField'
import Button from '../components/ui/Button'
import toast from 'react-hot-toast'

const ResetPasswordPage = () => {
  const { token } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState({ password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (form.password.length < 8) errs.password = 'Password must be at least 8 characters'
    if (form.confirm !== form.password) errs.confirm = 'Passwords do not match'
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    setIsLoading(true)
    try {
      await api.post(`/auth/reset-password/${encodeURIComponent(token)}`, { password: form.password })
      toast.success('Password reset. Please sign in.')
      navigate('/login')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed')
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
          <h2 className="auth-card__title">Reset Password</h2>
          <p className="auth-card__subtitle">Choose a new password for your account</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <InputField
            label="New Password" id="password" type="password" value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })}
            placeholder="Min 8 characters" error={errors.password} required autoComplete="new-password"
          />
          <InputField
            label="Confirm Password" id="confirm" type="password" value={form.confirm}
            onChange={e => setForm({ ...form, confirm: e.target.value })}
            placeholder="Repeat password" error={errors.confirm} required autoComplete="new-password"
          />
          <Button type="submit" variant="primary" isLoading={isLoading} className="btn--full">
            Reset Password
          </Button>
        </form>

        <p className="auth-footer"><Link to="/login">Back to sign in</Link></p>
      </div>
    </div>
  )
}

export default ResetPasswordPage