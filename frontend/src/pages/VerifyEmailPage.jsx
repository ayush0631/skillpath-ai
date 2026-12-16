import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../utils/axios'

const VerifyEmailPage = () => {
  const { token } = useParams()
  const [status, setStatus] = useState('loading')
  const [message, setMessage] = useState('')
  const called = useRef(false)

  useEffect(() => {
    if (called.current) return // token is single-use; avoid StrictMode double call
    called.current = true
    api.post(`/auth/verify-email/${encodeURIComponent(token)}`)
      .then(({ data }) => { setStatus('success'); setMessage(data.message) })
      .catch((err) => { setStatus('error'); setMessage(err.response?.data?.message || 'Verification failed') })
  }, [token])

  return (
    <div className="auth-page">
      <div className="auth-card animate-fade-up">
        <div className="auth-card__header">
          <div className="auth-card__logo">
            <img src="/logo.svg" alt="logo" width={32} height={32} /><span>SkillPath <span className="gradient-text">AI</span></span>
          </div>
          <h2 className="auth-card__title">Email Verification</h2>
          {status === 'loading' && <div className="spinner" style={{ margin: '16px auto' }} />}
          {status !== 'loading' && <p className="auth-card__subtitle">{message}</p>}
          {status === 'error' && (
            <p className="auth-card__subtitle">Already verified? Just sign in. Otherwise request a new link from the sign-in page.</p>
          )}
        </div>
        {status !== 'loading' && (
          <p className="auth-footer"><Link to="/login">Go to sign in</Link></p>
        )}
      </div>
    </div>
  )
}

export default VerifyEmailPage