import { useState } from 'react'
import { api, useAuth } from '../App.jsx'

export default function Profile({ onLogout }) {
  const { user, setUser } = useAuth()
  const [form, setForm] = useState({ name:user?.name??'', major:user?.major??'', year:user?.year??'', daily_capacity:user?.daily_capacity??5 })
  const [msg, setMsg] = useState('')

  function set(k,v) { setForm(f => ({...f,[k]:v})) }

  async function save(e) {
    e.preventDefault()
    try {
      await api('/profile', { method:'PUT', body:form })
      const updated = await api('/auth/me')
      setUser(updated)
      setMsg('Saved!'); setTimeout(() => setMsg(''), 2500)
    } catch(err) { setMsg(err.message) }
  }

  return (
    <div className="page fade-up" style={{ maxWidth:520 }}>
      <p className="page-title">Profile</p>
      <p className="page-sub">Your settings and account.</p>

      <div className="card" style={{ marginBottom:14 }}>
        <p className="section-label" style={{ marginBottom:16 }}>Personal info</p>
        <form onSubmit={save} style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <div className="form-row">
            <label>Name</label>
            <input value={form.name} onChange={e => set('name',e.target.value)} />
          </div>
          <div className="form-row">
            <label>Email</label>
            <input value={user?.email??''} disabled style={{ opacity:0.5 }} />
          </div>
          <div className="form-grid">
            <div className="form-row">
              <label>Major</label>
              <input placeholder="e.g. Computer Science" value={form.major} onChange={e => set('major',e.target.value)} />
            </div>
            <div className="form-row">
              <label>Year</label>
              <select value={form.year} onChange={e => set('year',e.target.value)}>
                <option value="">Select…</option>
                {['Freshman','Sophomore','Junior','Senior','Graduate'].map(y => <option key={y}>{y}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <label>Daily capacity (effort units per day)</label>
            <input type="number" min={1} max={20} value={form.daily_capacity} onChange={e => set('daily_capacity',Number(e.target.value))} />
            <p style={{ fontSize:11, color:'var(--muted)', marginTop:4 }}>Affects your workload forecast. Default is 5.</p>
          </div>
          <div style={{ display:'flex', gap:10, alignItems:'center' }}>
            <button className="primary" type="submit">Save changes</button>
            {msg && <span className={msg==='Saved!' ? 'success' : 'error'}>{msg}</span>}
          </div>
        </form>
      </div>

      <div className="card">
        <p className="section-label" style={{ marginBottom:12 }}>Account</p>
        <button className="danger" onClick={onLogout}>Log out</button>
      </div>
    </div>
  )
}
