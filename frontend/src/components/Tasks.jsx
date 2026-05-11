import { useState, useEffect } from 'react'
import { api } from '../App.jsx'

const PRIORITY_LABELS = { 1:'Do first', 2:'Very important', 3:'Important', 4:'Above average', 5:'Normal' }
const PRIORITY_CLASS  = { 1:'p1', 2:'p2', 3:'p3', 4:'p4', 5:'p5' }
const EFFORT_LABELS   = ['','Minimal','Light','Easy-mid','Moderate','Hefty','Heavy','Heavy+','Massive','Massive+','Max']
const EMPTY = { course:'', title:'', task_type:'homework', due_date:'', effort:3, priority:3, notes:'' }

export default function Tasks() {
  const [tasks, setTasks]       = useState([])
  const [form, setForm]         = useState(EMPTY)
  const [editId, setEditId]     = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [error, setError]       = useState('')
  const [filter, setFilter]     = useState('pending')

  useEffect(() => { load() }, [])
  async function load() { setTasks(await api('/tasks')) }
  function set(k,v) { setForm(f => ({...f,[k]:v})) }

  function startEdit(t) { setForm({...t}); setEditId(t.id); setShowForm(true) }

  async function save(e) {
    e.preventDefault(); setError('')
    try {
      if (editId) await api(`/tasks/${editId}`, { method:'PUT', body:form })
      else        await api('/tasks',            { method:'POST', body:form })
      setForm(EMPTY); setEditId(null); setShowForm(false); load()
    } catch(err) { setError(err.message) }
  }

  async function markDone(t) {
    await api(`/tasks/${t.id}`, { method:'PUT', body:{ status: t.status === 'complete' ? 'pending' : 'complete' } })
    load()
  }

  async function remove(id) {
    if (!confirm('Remove this task?')) return
    await api(`/tasks/${id}`, { method:'DELETE' }); load()
  }

  const sorted  = [...tasks].sort((a,b) => a.priority - b.priority || a.due_date.localeCompare(b.due_date))
  const visible = sorted.filter(t => filter === 'all' ? true : t.status === filter)

  const previewEffort   = EFFORT_LABELS[form.effort]  ?? ''
  const previewPriority = PRIORITY_LABELS[form.priority] ?? ''

  return (
    <div className="page fade-up">
      <p className="page-title">Tasks</p>
      <p className="page-sub">Capture upcoming work quickly, then reprioritize.</p>

      <div style={{ display:'flex', gap:16, alignItems:'flex-start' }}>

        {/* ── Left: add form ── */}
        <div style={{ width: 300, flexShrink: 0 }}>
          <div className="card">
            <p className="section-label">Add Task</p>
            <form onSubmit={save} style={{ display:'flex', flexDirection:'column', gap:12 }}>
              <div className="form-row">
                <label>Task title</label>
                <input placeholder="Title" value={form.title} onChange={e => set('title',e.target.value)} required />
              </div>
              <div className="form-row">
                <label>Course</label>
                <input placeholder="Course" value={form.course} onChange={e => set('course',e.target.value)} required />
              </div>
              <div className="form-row">
                <label>Due date</label>
                <input type="date" value={form.due_date} onChange={e => set('due_date',e.target.value)} required />
              </div>
              <div className="form-row">
                <label>Effort (1–10) — workload</label>
                <input type="number" min={1} max={10} value={form.effort} onChange={e => set('effort',Number(e.target.value))} />
              </div>
              <div className="form-row">
                <label>Priority (1–5) — importance</label>
                <input type="number" min={1} max={5} value={form.priority} onChange={e => set('priority',Number(e.target.value))} />
              </div>
              {(previewEffort || previewPriority) && (
                <p style={{ fontSize:12, color:'var(--muted2)' }}>Preview — workload: <strong style={{color:'var(--text)'}}>{previewEffort}</strong> · importance: <strong style={{color:'var(--text)'}}>{previewPriority}</strong></p>
              )}
              <div className="form-row">
                <label>Type</label>
                <select value={form.task_type} onChange={e => set('task_type',e.target.value)}>
                  {['homework','exam','quiz','project','reading','lab'].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              {error && <p className="error">{error}</p>}
              <div style={{ display:'flex', gap:8, marginTop:4 }}>
                <button className="primary" type="submit" style={{ flex:1 }}>
                  {editId ? 'Save changes' : 'Add task'}
                </button>
                {editId && <button className="ghost" type="button" onClick={() => { setEditId(null); setForm(EMPTY); }}>Cancel</button>}
              </div>
            </form>
          </div>
        </div>

        {/* ── Right: task list ── */}
        <div style={{ flex:1, minWidth:0 }}>
          <div className="card" style={{ marginBottom:14 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
              <p className="section-label" style={{ marginBottom:0 }}>Assignments</p>
              <div style={{ display:'flex', gap:6 }}>
                {['pending','complete','all'].map(f => (
                  <button key={f} onClick={() => setFilter(f)} style={{ padding:'4px 12px', fontSize:11, background: filter===f ? 'var(--surface2)' : 'transparent', border: filter===f ? '1px solid var(--border2)' : '1px solid transparent', color: filter===f ? 'var(--text)' : 'var(--muted)', borderRadius:6 }}>
                    {f.charAt(0).toUpperCase()+f.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {visible.length === 0 && (
              <p style={{ color:'var(--muted)', textAlign:'center', padding:'32px 0', fontSize:13 }}>No {filter} tasks.</p>
            )}

            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {visible.map((task, i) => {
                const daysLeft = Math.ceil((new Date(task.due_date+'T00:00:00') - new Date()) / 86400000)
                const overdue  = daysLeft < 0 && task.status !== 'complete'
                const effort   = EFFORT_LABELS[task.effort] ?? `${task.effort}/10`

                return (
                  <div key={task.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 14px', background:'var(--surface2)', borderRadius:8, border:'1px solid var(--border)', opacity: task.status==='complete' ? 0.5 : 1 }}>
                    {/* Rank number */}
                    <span style={{ fontFamily:'var(--mono)', fontSize:12, color:'var(--brand)', width:20, textAlign:'right', flexShrink:0 }}>#{i+1}</span>

                    {/* Priority badge */}
                    <span className={`badge ${PRIORITY_CLASS[task.priority]}`}>{PRIORITY_LABELS[task.priority]}</span>

                    {/* Info */}
                    <div style={{ flex:1, minWidth:0 }}>
                      <p style={{ fontWeight:600, fontSize:13, textDecoration: task.status==='complete' ? 'line-through' : 'none', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{task.title}</p>
                      <p style={{ fontSize:11, color: overdue ? 'var(--red)' : 'var(--muted)', marginTop:2 }}>
                        Effort {task.effort}/10 · {effort} &nbsp;·&nbsp; {task.course} &nbsp;·&nbsp;
                        {overdue ? `⚠ Overdue (${task.due_date})` : `Due ${task.due_date}`}
                      </p>
                    </div>

                    {/* Actions */}
                    <div style={{ display:'flex', gap:5, flexShrink:0 }}>
                      <button className="action" onClick={() => startEdit(task)}>Edit</button>
                      <button className="action success-btn" onClick={() => markDone(task)} style={{ background:'rgba(34,197,94,0.08)', color:'var(--green)', border:'1px solid rgba(34,197,94,0.18)' }}>
                        {task.status === 'complete' ? 'Undo' : 'Done'}
                      </button>
                      <button className="action danger" onClick={() => remove(task.id)}>Remove</button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
