import { Navigate, useLocation } from 'react-router-dom'
import { useAdminAuth } from '../context/adminContexts'

function ProtectedAdminRoute({ children }) {
  const { isAuthenticated, initializing } = useAdminAuth()
  const location = useLocation()

  if (initializing) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: '#f5f9ff',
          color: '#172554',
          fontFamily: "'Inter', Arial, sans-serif",
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
            padding: '28px 34px',
            borderRadius: 20,
            background: 'rgba(255,255,255,0.88)',
            border: '1px solid rgba(191,219,254,0.85)',
            boxShadow: '0 16px 38px rgba(23,37,84,0.08)',
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: '3px solid #dbeafe',
              borderTopColor: '#2563eb',
              animation: 'spin 0.8s linear infinite',
            }}
          />
          <span style={{ fontSize: 13.5, fontWeight: 700, color: '#172554' }}>
            Verifying SHOPPIX Admin session...
          </span>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  return children
}

export default ProtectedAdminRoute
