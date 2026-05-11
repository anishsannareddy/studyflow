import { useState, useEffect } from 'react'
import { api } from '../App.jsx'

export function Resources() {
  const [resources, setResources] = useState([])
  useEffect(() => { api('/resources').then(setResources) }, [])

  const grouped = resources.reduce((acc, r) => {
    acc[r.category] = acc[r.category] || []
    acc[r.category].push(r)
    return acc
  }, {})

  const catColors = { 'Mental Health':'var(--p1)', 'Academic Help':'var(--brand)', 'Study Skills':'var(--green)' }

  return (
    <div className="page fade-up">
      <p className="page-title">Resources</p>
      <p className="page-sub">Helpful links for mental health, academics, and study skills.</p>

      {Object.entries(grouped).map(([category, items]) => (
        <div key={category} style={{ marginBottom:28 }}>
          <p className="section-label" style={{ color: catColors[category] || 'var(--muted)' }}>{category}</p>
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {items.map(r => (
              <div key={r.id} className="card" style={{ display:'flex', justifyContent:'space-between', alignItems:'center', gap:16 }}>
                <div>
                  <p style={{ fontWeight:600, fontSize:14 }}>{r.title}</p>
                  <p style={{ fontSize:12, color:'var(--muted2)', marginTop:3 }}>{r.description}</p>
                </div>
                <a href={r.link} target="_blank" rel="noopener noreferrer" style={{ textDecoration:'none', flexShrink:0 }}>
                  <button className="ghost" style={{ fontSize:12 }}>Visit →</button>
                </a>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export default Resources
