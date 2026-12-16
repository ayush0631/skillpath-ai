import EmptyState from '../components/ui/EmptyState'
import Spinner from '../components/ui/Spinner'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const ProtectedRoute = ({ children }) => {
  const { user, isLoading, sessionError } = useAuth()
  if (isLoading) return <div className="auth-page"><Spinner size={48} /></div>
  if (sessionError) return (
    <EmptyState title="Unable to check your session" text="The service is temporarily unavailable."
      action={() => window.location.reload()} actionLabel="Retry" />
  )
  return user ? children : <Navigate to="/login" replace />
}

export default ProtectedRoute
