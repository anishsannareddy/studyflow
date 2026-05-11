import { useState, useEffect } from 'react'
import { api } from '../App.jsx'

const TRIGGERS = [
  { value:'too_much_work',    label:'Too much work' },
  { value:'dont_understand',  label:"Don't understand the material" },
  { value:'social_pressure',  label:'Social pressure' },
  { value:'procrastination',  label:'Procrastination guilt' },
  { value:'default',          label:'Something else' },
]

export default function Pause() {
  const [stress, setStress]     = useState(5)
  const [trigger, setTrigger]   = useState('')
  const [notes, setNotes]       = useState('')
  const [tip, setTip]           = useState('')
  const [checkinId, setCheckinId] = useState(null)
  const [reentry, setReentry]   = useState('')
  const [history, setHistory]   = useState([])
  const [phase, setPhase]       = useState('form')

  useEffect(() => { loadHistory() }, [])
  async function loadHistory() { setHistory(await api('/checkin/history')) }

  async function submit(e) {
    e.preventDefault()
    const data = await api('/checkin', { method:'POST', body:{ stress_level:stress, trigger:trigger||null, notes:notes||null } })
    setTip(data.recovery_tip); setCheckinId(data.id); setPhase('tip')
  }

  async function markRecovered() {
    const data = await api(`/checkin/${checkinId}/recover`, { method:'POST' })
    setReentry(data.reentry_suggestion); setPhase('reentry'); loadHistory()
  }

  function restart() { setPhase('form'); setStress(5); setTrigger(''); setNotes(''); setTip(''); setReentry(''); setCheckinId(null) }

  const stressColor = stress <= 3 ? 'var(--green)' : stress <= 6 ? 'var(--yellow)' : 'var(--red)'

  return (
    <div className="page fade-up">
      <p className="page-title">Pause</p>
      <p className="page-sub">Step back, reset, and re-enter with a clear next step.</p>

      <div style={{ display:'flex', gap:20, alignItems:'flex-start' }}>

        {/* ── Main panel ── */}
        <div style={{ flex:1, minWidth:0 }}>
          {phase === 'form' && (
            <div className="card">
              <p className="section-label">How are you feeling right now?</p>
              <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:20 }}>

                {/* Stress slider */}
                <div>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-end', marginBottom:8 }}>
                    <label style={{ marginBottom:0 }}>Stress level</label>
                    <span style={{ fontFamily:'var(--mono)', fontSize:24, fontWeight:700, color:stressColor }}>{stress}<span style={{ fontSize:14, color:'var(--muted)' }}>/10</span></span>
                  </div>
                  <input type="range" min={1} max={10} value={stress} onChange={e => setStress(Number(e.target.value))} style={{ width:'100%', height:6, accentColor: stressColor }} />
                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'var(--muted)', marginTop:4 }}>
                    <span>Very calm</span><span>Overwhelmed</span>
                  </div>
                </div>

                {/* Trigger */}
                <div>
                  <label>What's triggering it? (optional)</label>
                  <div style={{ display:'flex', flexDirection:'column', gap:6, marginTop:6 }}>
                    {TRIGGERS.map(t => (
                      <label key={t.value} style={{ display:'flex', gap:10, alignItems:'center', fontWeight:400, color: trigger===t.value ? 'var(--text)' : 'var(--muted2)', cursor:'pointer', padding:'8px 12px', background: trigger===t.value ? 'var(--surface2)' : 'transparent', border: trigger===t.value ? '1px solid var(--border2)' : '1px solid transparent', borderRadius:7, transition:'all 0.12s', textTransform:'none', letterSpacing:'normal', fontSize:13 }}>
                        <input type="radio" name="trigger" value={t.value} checked={trigger===t.value} onChange={() => setTrigger(t.value)} style={{ width:'auto', accentColor:'var(--brand)' }} />
                        {t.label}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                <div className="form-row">
                  <label>Anything else on your mind?</label>
                  <textarea rows={2} placeholder="Optional…" value={notes} onChange={e => setNotes(e.target.value)} />
                </div>

                <button className="primary" type="submit" style={{ padding:'11px', fontSize:14 }}>Get my recovery tip →</button>
              </form>
            </div>
          )}

          {phase === 'tip' && (
            <div className="card" style={{ borderTop:'3px solid var(--brand)' }}>
              <p className="section-label">💙 Recovery tip</p>
              <p style={{ fontSize:16, lineHeight:1.7, color:'var(--text)', marginBottom:24 }}>{tip}</p>
              <p style={{ fontSize:13, color:'var(--muted)', marginBottom:14 }}>Take your time. When you feel ready to come back:</p>
              <div style={{ display:'flex', gap:10 }}>
                <button className="primary" onClick={markRecovered}>I'm ready to re-enter ✓</button>
                <button className="ghost" onClick={restart}>Start over</button>
              </div>
            </div>
          )}

          {phase === 'reentry' && (
            <div className="card" style={{ borderTop:'3px solid var(--green)' }}>
              <p className="section-label">🎯 Your next step</p>
              <p style={{ fontSize:16, lineHeight:1.7, color:'var(--text)', marginBottom:24 }}>{reentry}</p>
              <button className="ghost" onClick={restart}>Check in again</button>
            </div>
          )}
        </div>

        {/* ── History sidebar ── */}
        <div style={{ width:260, flexShrink:0 }}>
          <p className="section-label">Recent check-ins</p>
          {history.length === 0 && <p style={{ color:'var(--muted)', fontSize:13 }}>No check-ins yet.</p>}
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {history.slice(0,8).map(h => {
              const col = h.stress_level <= 3 ? 'var(--green)' : h.stress_level <= 6 ? 'var(--yellow)' : 'var(--red)'
              return (
                <div key={h.id} className="card-inner">
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:4 }}>
                    <span style={{ fontFamily:'var(--mono)', fontWeight:700, color:col, fontSize:16 }}>{h.stress_level}/10</span>
                    <span style={{ fontSize:11, color:'var(--muted)' }}>{new Date(h.created_at).toLocaleDateString()}</span>
                  </div>
                  {h.trigger && <p style={{ fontSize:12, color:'var(--muted2)' }}>{h.trigger.replace(/_/g,' ')}</p>}
                  <p style={{ fontSize:11, marginTop:4, color: h.recovered ? 'var(--green)' : 'var(--yellow)' }}>
                    {h.recovered ? '✓ Recovered' : '· In progress'}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
