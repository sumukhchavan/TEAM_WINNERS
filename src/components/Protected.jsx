import { Navigate, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'

export default function Protected({ role, children }) {
  const { user, ready } = useApp()
  const loc = useLocation()

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center font-display text-lg text-leaf">
        Loading KisanSetu…
      </div>
    )
  }

  // Allow direct access to registration without prior login
  if (!user && loc.pathname.includes('/register')) {
    return children
  }

  if (!user || user.role !== role) {
    return <Navigate to={`/login/${role}`} replace state={{ from: loc }} />
  }

  if (role === 'farmer' && !user.onboarded && !loc.pathname.startsWith('/farmer/register')) {
    return <Navigate to="/farmer/register" replace />
  }
  if (role === 'buyer' && !user.onboarded && !loc.pathname.startsWith('/buyer/register')) {
    return <Navigate to="/buyer/register" replace />
  }
  if (role === 'transporter' && !user.onboarded && !loc.pathname.startsWith('/transporter/register')) {
    return <Navigate to="/transporter/register" replace />
  }

  return children
}
