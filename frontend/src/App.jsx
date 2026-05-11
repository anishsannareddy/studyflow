import { useState, useEffect, createContext, useContext } from 'react'
import Auth from './components/Auth.jsx'
import Overview from './components/Overview.jsx'
import Tasks from './components/Tasks.jsx'
import YourWeek from './components/YourWeek.jsx'
import Pause from './components/Pause.jsx'
import Resources from './components/Resources.jsx'
import Profile from './components/Profile.jsx'

const AuthCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)

export async function api(path, options = {}) {
  const token = localStorage.getItem('sf_token')
  const res = await fetch(`/api${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Unknown error' }))
    throw new Error(err.detail || 'Request failed')
  }
  return res.json()
}

const TABS = ['Overview', 'Tasks', 'Your Week', 'Pause', 'Resources', 'Profile']

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('Overview')

  useEffect(() => {
    const token = localStorage.getItem('sf_token')
    if (!token) { setLoading(false); return }
    api('/auth/me').then(setUser).catch(() => localStorage.removeItem('sf_token')).finally(() => setLoading(false))
  }, [])

  function logout() { localStorage.removeItem('sf_token'); setUser(null) }

  if (loading) return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', fontFamily: 'var(--mono)', letterSpacing: '0.1em', fontSize: 13 }}>
      STUDYFLOW
    </div>
  )
  if (!user) return <AuthCtx.Provider value={{ user, setUser }}><Auth /></AuthCtx.Provider>

  return (
    <AuthCtx.Provider value={{ user, setUser }}>
      <header className="topnav">
        <span className="brand">StudyFlow</span>
        <nav>
          {TABS.map(t => (
            <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>
          ))}
        </nav>
        <div className="user-chip">
          <span>{user.name}</span>
          <button className="ghost" style={{ padding: '4px 10px', fontSize: 12 }} onClick={logout}>Log out</button>
        </div>
      </header>

      <div className="fade-up">
        {tab === 'Overview'   && <Overview onNavigate={setTab} />}
        {tab === 'Tasks'      && <Tasks />}
        {tab === 'Your Week'  && <YourWeek />}
        {tab === 'Pause'      && <Pause />}
        {tab === 'Resources'  && <Resources />}
        {tab === 'Profile'    && <Profile onLogout={logout} />}
      </div>
    </AuthCtx.Provider>
  )
}
