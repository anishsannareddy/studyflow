import { useState, useEffect } from 'react'
import { api, useAuth } from '../App.jsx'

const PRIORITY_LABELS = { 1:'Do first', 2:'Very important', 3:'Important', 4:'Above average', 5:'Normal' }
const PRIORITY_CLASS  = { 1:'p1', 2:'p2', 3:'p3', 4:'p4', 5:'p5' }

export default function Overview({ onNavigate }) {
  const { user } = useAuth()
  const [forecast, setForecast] = useState(null)
  const [tasks, setTasks] = useState([])
  const [rec, setRec] = useState('')

  useEffect(() => {
    api('/forecast').then(setForecast)
    api('/tasks').then(setTasks)
    api('/recommendations').then(r => setRec(r.recommendation))
  }, [])

  const pending   = tasks.filter(t => t.status !== 'complete')
  const today     = new Date().toISOString().split('T')[0]
  const dueSoon   = pending.filter(t => {
    const d = (new Date(t.due_date + 'T00:00:00') - new Date()) / 86400000
    return d >= 0 && d <= 3
  })
  const nextTask  = pending.sort((a,b) => a.priority - b.priority || a.due_date.localeCompare(b.due_date))[0]

  const level     = forecast?.weekly_summary?.level ?? 'low'
  const levelColor = { low: 'var(--green)', medium: 'var(--yellow)', high: 'var(--red)' }[level]
  const tip = forecast?.weekly_summary?.tip ?? ''

  return (
    <div className="page fade-up">
      <p className="page-title">Overview</p>
      <p className="page-sub">{user?.name} · Review this week and pick one task to start.</p>

      {/* Alert banner if high */}
      {level === 'high' && (
        <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--radius)', padding: '14px 18px', marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <p style={{ fontSize: 14, color: 'var(--text)' }}>{tip}</p>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <button className="ghost" style={{ fontSize: 12 }} onClick={() => onNavigate('Pause')}>Open Pause</button>
            <button className="ghost" style={{ fontSize: 12 }} onClick={() => onNavigate('Tasks')}>See Tasks</button>
          </div>
        </div>
      )}

      {/* Hero card */}
      <div className="card" style={{ marginBottom: 16, borderTop: `3px solid var(--brand)` }}>
        <p style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--muted)', marginBottom: 8 }}>Welcome to StudyFlow</p>
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>One clean place to see workload, stress risk, and your next best step.</h2>
        <p style={{ fontSize: 13, color: 'var(--muted2)', marginBottom: 18 }}>
          StudyFlow combines your assignments, stress signals, and recovery flow so you can move earlier instead of reacting late.
        </p>

        {/* Stats row */}
        <div className="grid-4" style={{ marginBottom: 18 }}>
          <div className="stat-tile">
            <p className="stat-label">Week</p>
            <p className="stat-value" style={{ color: levelColor, textTransform: 'uppercase', fontSize: 16 }}>{level}</p>
          </div>
          <div className="stat-tile">
            <p className="stat-label">Pending</p>
            <p className="stat-value">{pending.length}</p>
          </div>
          <div className="stat-tile">
            <p className="stat-label">Due soon</p>
            <p className="stat-value" style={{ color: dueSoon.length > 0 ? 'var(--red)' : 'var(--text)' }}>{dueSoon.length}</p>
          </div>
          <div className="stat-tile">
            <p className="stat-label">Next</p>
            <p style={{ fontSize: 12, color: 'var(--muted2)', marginTop: 4, lineHeight: 1.4 }}>
              {nextTask ? `${nextTask.title.slice(0, 30)}${nextTask.title.length > 30 ? '…' : ''}` : 'All clear!'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button className="primary" style={{ fontSize: 12, padding: '7px 14px' }} onClick={() => onNavigate('Tasks')}>Add task</button>
          <button className="ghost"   style={{ fontSize: 12, padding: '7px 14px' }} onClick={() => onNavigate('Your Week')}>Open your week</button>
          <button className="ghost"   style={{ fontSize: 12, padding: '7px 14px' }} onClick={() => onNavigate('Pause')}>Open pause</button>
        </div>
      </div>

      {/* Week signal */}
      <div className="card" style={{ marginBottom: 16 }}>
        <p className="section-label">Week signal</p>
        <p style={{ fontSize: 28, fontWeight: 700, color: levelColor, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 8 }}>{level}</p>
        <p style={{ color: 'var(--muted2)', fontSize: 14 }}>{tip || 'Your week looks manageable.'}</p>
      </div>

      {/* Recommendation */}
      <div className="card" style={{ borderLeft: '3px solid var(--brand)' }}>
        <p className="section-label">💡 Recommendation</p>
        <p style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.6 }}>{rec}</p>
      </div>

      {/* Upcoming tasks preview */}
      {pending.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <p className="section-label">Upcoming tasks</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {pending.slice(0,4).map((t, i) => (
              <div key={t.id} className="card-inner" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted)', width: 16, flexShrink: 0 }}>#{i+1}</span>
                <span className={`badge ${PRIORITY_CLASS[t.priority]}`}>{PRIORITY_LABELS[t.priority]}</span>
                <span style={{ flex: 1, fontSize: 13, fontWeight: 500 }}>{t.title}</span>
                <span style={{ fontSize: 12, color: 'var(--muted)', flexShrink: 0 }}>{t.course} · Due {t.due_date}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
