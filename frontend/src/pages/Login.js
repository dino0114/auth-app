import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleLogin = async () => {
    setError('')
    if (!email || !password) return setError('Please enter email and password.')
    setLoading(true)
    try {
      const res = await axios.post('http://localhost:5000/api/auth/login', { email, password })
      localStorage.setItem('token', res.data.token)

      // Decode token para malaman ang role
      const payload = JSON.parse(atob(res.data.token.split('.')[1]))
      if (payload.role === 'admin' || payload.role === 'superadmin') {
        navigate('/admin/dashboard')
      } else {
        navigate('/dashboard')
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.')
    }
    setLoading(false)
  }

  return (
    <div style={s.wrapper}>
      <div style={s.card}>
        <div style={s.logoRow}>
          <div style={s.logoBox}>R</div>
          <span style={s.logoText}>RoomBook</span>
        </div>

        <h2 style={s.title}>Welcome back</h2>
        <p style={s.sub}>Sign in to your account to continue</p>

        {error && (
          <div style={s.errorBox}>⚠️ {error}</div>
        )}

        <label style={s.label}>Email address</label>
        <input
          style={s.input}
          type="email"
          placeholder="you@company.com"
          value={email}
          onChange={e => setEmail(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleLogin()}
        />

        <label style={s.label}>Password</label>
        <input
          style={s.input}
          type="password"
          placeholder="••••••••"
          value={password}
          onChange={e => setPassword(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleLogin()}
        />

        <button
          style={{ ...s.btn, opacity: loading ? 0.7 : 1 }}
          onClick={handleLogin}
          disabled={loading}
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>

        <p style={s.footer}>
          Don't have an account?{' '}
          <span style={s.link} onClick={() => navigate('/register')}>
            Register here
          </span>
        </p>
      </div>
    </div>
  )
}

const s = {
  wrapper: { minHeight: '100vh', backgroundColor: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter, Segoe UI, sans-serif' },
  card: { backgroundColor: '#fff', borderRadius: '20px', padding: '40px', width: '400px', boxShadow: '0 4px 24px rgba(0,0,0,0.08)', border: '1px solid #f1f5f9' },
  logoRow: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '28px' },
  logoBox: { background: 'linear-gradient(135deg, #f97316, #ea580c)', color: '#fff', fontWeight: '800', borderRadius: '10px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px' },
  logoText: { fontWeight: '700', fontSize: '20px', color: '#0f172a' },
  title: { fontSize: '24px', fontWeight: '700', color: '#0f172a', marginBottom: '6px' },
  sub: { fontSize: '14px', color: '#94a3b8', marginBottom: '24px' },
  errorBox: { backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#ef4444', padding: '10px 14px', borderRadius: '10px', fontSize: '13px', marginBottom: '16px' },
  label: { fontSize: '13px', fontWeight: '600', color: '#374151', display: 'block', marginBottom: '6px' },
  input: { width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1.5px solid #e2e8f0', fontSize: '14px', marginBottom: '16px', boxSizing: 'border-box', outline: 'none', color: '#0f172a' },
  btn: { width: '100%', padding: '13px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg, #2563eb, #1d4ed8)', color: '#fff', fontSize: '15px', fontWeight: '700', cursor: 'pointer', marginBottom: '16px' },
  footer: { textAlign: 'center', fontSize: '13px', color: '#94a3b8' },
  link: { color: '#2563eb', fontWeight: '600', cursor: 'pointer' },
}

export default Login