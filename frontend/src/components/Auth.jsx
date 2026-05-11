import { useState } from 'react'
import { api, useAuth } from '../App.jsx'

export default function Auth() {
  const { setUser } = useAuth()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', password: '', major: '', year: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  async function submit(e) {
    e.preventDefault(); setError(''); setLoading(true)
    try {
      const body = mode === 'login' ? { email: form.email, password: form.password } : form
      const data = await api(`/auth/${mode}`, { method: 'POST', body })
      localStorage.setItem('sf_token', data.token)
      setUser(data.user)
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, background: 'var(--bg)' }}>
      {/* Background glow */}
      <div style={{ position: 'fixed', top: '30%', left: '50%', transform: 'translateX(-50%)', width: 500, height: 300, background: 'radial-gradient(ellipse, rgba(245,158,11,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <div className="card fade-up" style={{ width: '100%', maxWidth: 420, padding: '36px 32px' }}>
        <div style={{ marginBottom: 32 }}>
          <p style={{ fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--brand)', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 8 }}>StudyFlow</p>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)' }}>
            {mode === 'login' ? 'Welcome back' : 'Get started'}
          </h1>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
            {mode === 'login' ? 'Sign in to your account' : 'Create your free account'}
          </p>
        </div>

        {/* Mode toggle */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 24, background: 'var(--surface2)', padding: 4, borderRadius: 9, border: '1px solid var(--border)' }}>
          {['login', 'register'].map(m => (
            <button key={m} onClick={() => setMode(m)} style={{ flex: 1, borderRadius: 7, padding: '7px 0', background: mode === m ? 'var(--surface)' : 'transparent', color: mode === m ? 'var(--text)' : 'var(--muted)', border: mode === m ? '1px solid var(--border2)' : 'none', fontWeight: mode === m ? 600 : 400, fontSize: 13 }}>
              {m === 'login' ? 'Log in' : 'Sign up'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {mode === 'register' && (
            <div className="form-row">
              <label>Full name</label>
              <input placeholder="Your name" value={form.name} onChange={e => set('name', e.target.value)} required />
            </div>
          )}
          <div className="form-row">
            <label>Email</label>
            <input type="email" placeholder="you@university.edu" value={form.email} onChange={e => set('email', e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Password</label>
            <input type="password" placeholder="••••••••" value={form.password} onChange={e => set('password', e.target.value)} required />
          </div>
          {mode === 'register' && (
            <div className="form-grid">
              <div className="form-row">
                <label>Major</label>
                <input placeholder="e.g. CS" value={form.major} onChange={e => set('major', e.target.value)} />
              </div>
              <div className="form-row">
                <label>Year</label>
                <select value={form.year} onChange={e => set('year', e.target.value)}>
                  <option value="">Select…</option>
                  {['Freshman','Sophomore','Junior','Senior','Graduate'].map(y => <option key={y}>{y}</option>)}
                </select>
              </div>
            </div>
          )}
          {error && <p className="error">{error}</p>}
          <button className="primary" type="submit" disabled={loading} style={{ marginTop: 4, padding: '11px', fontSize: 14 }}>
            {loading ? 'Please wait…' : mode === 'login' ? 'Log in →' : 'Create account →'}
          </button>
        </form>
      </div>
    </div>
  )
}
