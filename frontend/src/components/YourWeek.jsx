import { useState, useEffect } from 'react'
import { api } from '../App.jsx'

const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
const PRIORITY_LABELS = { 1:'Do first', 2:'Very important', 3:'Important', 4:'Above average', 5:'Normal' }
const PRIORITY_CLASS  = { 1:'p1', 2:'p2', 3:'p3', 4:'p4', 5:'p5' }

function getWeekDates(offset = 0) {
  const today = new Date()
  const sunday = new Date(today)
  sunday.setDate(today.getDate() - today.getDay() + offset * 7)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sunday)
    d.setDate(sunday.getDate() + i)
    return d
  })
}

function fmt(d) { return d.toISOString().split('T')[0] }
function shortDate(d) { return `${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()]} ${d.getDate()}` }

export default function YourWeek() {
  const [tasks, setTasks]       = useState([])
  const [forecast, setForecast] = useState(null)
  const [weekOffset, setWeekOffset] = useState(0)

  useEffect(() => {
    api('/tasks').then(setTasks)
    api('/forecast').then(setForecast)
  }, [])

  const weekDays = getWeekDates(weekOffset)
  const todayStr = fmt(new Date())
  const level    = forecast?.weekly_summary?.level ?? 'low'
  const levelColor = { low:'var(--green)', medium:'var(--yellow)', high:'var(--red)' }[level]

  const pending = tasks.filter(t => t.status !== 'complete')

  // Calendar: tasks whose due_date falls in this week
  function tasksOnDay(d) {
    return pending.filter(t => t.due_date === fmt(d))
  }

  // Heat map: rows = priority bands 1–5, cols = 7 days
  function heatScore(priority, d) {
    return pending
      .filter(t => t.priority === priority && t.due_date === fmt(d))
      .reduce((sum, t) => sum + t.effort, 0)
  }

  function heatClass(score) {
    if (!score) return 'empty'
    if (score <= 2) return 'l1'
    if (score <= 4) return 'l2'
    if (score <= 6) return 'l3'
    if (score <= 8) return 'l4'
    return 'l5'
  }

  // Overdue / tomorrow / this week buckets
  const today   = new Date(); today.setHours(0,0,0,0)
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate()+1)
  const endWeek  = new Date(today); endWeek.setDate(today.getDate()+7)

  const overdue    = pending.filter(t => new Date(t.due_date+'T00:00:00') < today)
  const tomorrowTasks = pending.filter(t => { const d=new Date(t.due_date+'T00:00:00'); return d >= tomorrow && d < new Date(tomorrow.getTime()+86400000) })
  const thisWeekTasks = pending.filter(t => { const d=new Date(t.due_date+'T00:00:00'); return d >= new Date(tomorrow.getTime()+86400000) && d <= endWeek })

  const weekLabel = weekOffset === 0
    ? `${shortDate(weekDays[0])} – ${shortDate(weekDays[6])}`
    : weekOffset === 1
      ? `${shortDate(weekDays[0])} – ${shortDate(weekDays[6])}`
      : `${shortDate(weekDays[0])} – ${shortDate(weekDays[6])}`

  return (
    <div className="page fade-up">
      <p className="page-title">Your Week</p>
      <p className="page-sub">Pictures use only the assignments you list under Tasks.</p>

      {/* Alert */}
      {level === 'high' && (
        <div style={{ background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'var(--radius)', padding:'14px 18px', marginBottom:20, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <p style={{ fontSize:14 }}>{forecast?.weekly_summary?.tip}</p>
        </div>
      )}

      {/* Week nav + calendar */}
      <div className="card" style={{ marginBottom:16 }}>
        {/* Controls */}
        <div style={{ display:'flex', gap:8, marginBottom:18, flexWrap:'wrap', alignItems:'center' }}>
          <div style={{ display:'flex', gap:6 }}>
            <button className="ghost" style={{ padding:'5px 10px', fontSize:13 }} onClick={() => setWeekOffset(w => w-1)}>←</button>
            <span style={{ fontSize:13, color:'var(--muted2)', padding:'5px 12px', background:'var(--surface2)', borderRadius:6, border:'1px solid var(--border)' }}>{weekLabel}</span>
            <button className="ghost" style={{ padding:'5px 10px', fontSize:13 }} onClick={() => setWeekOffset(w => w+1)}>→</button>
          </div>
          {weekOffset !== 0 && <button className="ghost" style={{ fontSize:12, padding:'5px 12px' }} onClick={() => setWeekOffset(0)}>This week</button>}
        </div>

        {/* Calendar grid */}
        <p className="section-label">Schedule</p>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:8 }}>
          {weekDays.map((d, i) => {
            const isToday = fmt(d) === todayStr
            const dayTasks = tasksOnDay(d)
            return (
              <div key={i} style={{ borderRadius:8, border: isToday ? '1px solid var(--brand)' : '1px solid var(--border)', background: isToday ? 'var(--brand-dim)' : 'var(--surface2)', padding:'10px 8px', minHeight:80 }}>
                <p style={{ fontSize:11, fontWeight:600, color: isToday ? 'var(--brand)' : 'var(--muted)', textTransform:'uppercase', letterSpacing:'0.06em' }}>{DAY_NAMES[i]}</p>
                <p style={{ fontFamily:'var(--mono)', fontSize:13, color: isToday ? 'var(--brand)' : 'var(--muted2)', marginBottom:6 }}>{shortDate(d)}</p>
                {dayTasks.length === 0
                  ? <p style={{ fontSize:11, color:'var(--muted)', opacity:0.5 }}>No tasks</p>
                  : dayTasks.map(t => (
                    <div key={t.id} style={{ fontSize:11, background:'var(--surface)', border:'1px solid var(--border2)', borderRadius:4, padding:'3px 6px', marginBottom:3, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', color:'var(--text)' }}>
                      {t.title.length > 16 ? t.title.slice(0,16)+'…' : t.title}
                    </div>
                  ))
                }
              </div>
            )
          })}
        </div>
      </div>

      {/* Effort heat map */}
      <div className="card" style={{ marginBottom:16 }}>
        <p className="section-label">Effort Heat Map</p>
        <p style={{ fontSize:12, color:'var(--muted)', marginBottom:16 }}>Each number is total effort for tasks due that day, grouped by priority band.</p>

        {/* Legend */}
        <div style={{ display:'flex', gap:10, marginBottom:14, flexWrap:'wrap' }}>
          {[['l1','1–2'],['l2','3–4'],['l3','5–6'],['l4','7–8'],['l5','9+']].map(([cls,label]) => (
            <div key={cls} style={{ display:'flex', alignItems:'center', gap:5 }}>
              <div className={`heatmap-cell ${cls}`} style={{ minHeight:20, width:24, fontSize:10, borderRadius:4 }} />
              <span style={{ fontSize:11, color:'var(--muted)' }}>{label}</span>
            </div>
          ))}
          <span style={{ fontSize:11, color:'var(--muted)', marginLeft:'auto' }}>high</span>
        </div>

        {/* Grid */}
        <div>
          {/* Header row */}
          <div style={{ display:'grid', gridTemplateColumns:'100px repeat(7,1fr)', gap:6, marginBottom:6 }}>
            <div />
            {weekDays.map((d,i) => (
              <div key={i} style={{ textAlign:'center' }}>
                <p style={{ fontSize:10, fontWeight:600, color: fmt(d)===todayStr ? 'var(--brand)' : 'var(--muted)', textTransform:'uppercase', letterSpacing:'0.05em' }}>{DAY_NAMES[i]}</p>
                <p style={{ fontFamily:'var(--mono)', fontSize:11, color: fmt(d)===todayStr ? 'var(--brand)' : 'var(--muted2)' }}>{shortDate(d)}</p>
              </div>
            ))}
          </div>

          {/* Priority rows */}
          {[1,2,3,4,5].map(p => (
            <div key={p} style={{ display:'grid', gridTemplateColumns:'100px repeat(7,1fr)', gap:6, marginBottom:6, alignItems:'center' }}>
              <div style={{ textAlign:'right', paddingRight:10 }}>
                <span style={{ fontSize:11, fontFamily:'var(--mono)', color:'var(--muted)' }}>{p}</span>
                <p style={{ fontSize:10, color:'var(--muted)', opacity:0.7 }}>{PRIORITY_LABELS[p]}</p>
              </div>
              {weekDays.map((d,i) => {
                const score = heatScore(p, d)
                return (
                  <div key={i} className={`heatmap-cell ${heatClass(score)}`} title={score ? `Effort: ${score}` : ''}>
                    {score || ''}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {/* What to do and when */}
      <div>
        <p className="section-label">What to do and when</p>
        <div className="grid-3">
          {[
            { label:'Overdue', items:overdue, color:'var(--red)' },
            { label:'Tomorrow', items:tomorrowTasks, color:'var(--yellow)' },
            { label:'This week', items:thisWeekTasks, color:'var(--green)' },
          ].map(({ label, items, color }) => (
            <div key={label} className="card">
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:12 }}>
                <p style={{ fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.08em', color }}>{label}</p>
                <span style={{ fontSize:11, color:'var(--muted)', background:'var(--surface2)', padding:'2px 8px', borderRadius:4 }}>{items.length} {items.length === 1 ? 'item' : 'items'}</span>
              </div>
              {items.length === 0
                ? <p style={{ fontSize:12, color:'var(--muted)' }}>All clear</p>
                : items.slice(0,4).map(t => (
                  <div key={t.id} style={{ display:'flex', gap:8, alignItems:'flex-start', marginBottom:8 }}>
                    <span className={`badge ${PRIORITY_CLASS[t.priority]}`} style={{ marginTop:1, fontSize:10 }}>{t.priority}</span>
                    <div>
                      <p style={{ fontSize:13, fontWeight:500, lineHeight:1.3 }}>{t.title.length > 26 ? t.title.slice(0,26)+'…' : t.title}</p>
                      <p style={{ fontSize:11, color:'var(--muted)', marginTop:2 }}>{t.course} · E{t.effort}</p>
                    </div>
                  </div>
                ))
              }
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
