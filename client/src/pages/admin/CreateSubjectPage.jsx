import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import useAuthStore from '@store/authStore'
import api from '@services/api'

const ACCENT_OPTIONS = ['#00F5FF','#8B5CF6','#0080FF','#FFB800','#00FF88','#FF6B35','#FF4060','#A855F7']

const labelStyle = { display:'block', fontFamily:'"DM Sans", sans-serif', fontSize:'0.8rem', fontWeight:600, color:'rgba(255,255,255,0.5)', marginBottom:'6px', textTransform:'uppercase', letterSpacing:'0.04em' }
const inputStyle = { width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'10px', padding:'10px 14px', color:'#fff', fontFamily:'"DM Sans", sans-serif', fontSize:'0.9rem', outline:'none', boxSizing:'border-box' }
const numStyle  = { ...inputStyle, width:'100%' }

function Field({ label, children }) {
  return <div><label style={labelStyle}>{label}</label>{children}</div>
}

function NumInput({ value, onChange, placeholder, min = 0, max = 100 }) {
  return (
    <input
      type="number" value={value} min={min} max={max}
      onChange={e => onChange(Number(e.target.value))}
      placeholder={placeholder}
      style={numStyle}
    />
  )
}

// ── Single level form ──────────────────────────────────────────────────
function LevelForm({ index, level, onChange, onRemove, totalLevels }) {
  const [open, setOpen] = useState(index === 0)
  const isFirst = index === 0  // level 1: no cumulative test

  const upd = (field, value) => onChange(index, { ...level, [field]: value })

  const updateNote   = (i, v) => { const n = [...(level.notes||[])]; n[i]=v; upd('notes', n) }
  const addNote      = ()     => upd('notes', [...(level.notes||[]), ''])
  const removeNote   = (i)    => upd('notes', level.notes.filter((_,ni)=>ni!==i))

  const updateQ      = (qi, f, v) => { const q=[...(level.questions||[])]; q[qi]={...q[qi],[f]:v}; upd('questions',q) }
  const updateOpt    = (qi,oi,v)  => { const q=[...(level.questions||[])]; const o=[...(q[qi].options||['','','',''])]; o[oi]=v; q[qi]={...q[qi],options:o}; upd('questions',q) }
  const addQuestion  = ()         => upd('questions', [...(level.questions||[]), { questionText:'', options:['','','',''], correctIndex:0, explanation:'', phase:'content_test' }])
  const removeQ      = (qi)       => upd('questions', level.questions.filter((_,i)=>i!==qi))

  return (
    <div style={{ background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'16px', overflow:'hidden' }}>
      <div onClick={()=>setOpen(o=>!o)} style={{ padding:'16px 20px', display:'flex', alignItems:'center', gap:'12px', cursor:'pointer', userSelect:'none' }}>
        <div style={{ width:'28px', height:'28px', borderRadius:'8px', background:'rgba(0,245,255,0.1)', border:'1px solid rgba(0,245,255,0.2)', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'"Syne", sans-serif', fontWeight:800, fontSize:'0.8rem', color:'#00F5FF', flexShrink:0 }}>{index+1}</div>
        <div style={{ flex:1, fontFamily:'"Syne", sans-serif', fontWeight:700, fontSize:'0.95rem', color:'#fff' }}>{level.title||`Level ${index+1}`}</div>
        <div style={{ display:'flex', gap:'8px', alignItems:'center' }}>
          {totalLevels>1&&<motion.button whileHover={{scale:1.1}} whileTap={{scale:0.9}} onClick={e=>{e.stopPropagation();onRemove(index)}} style={{ padding:'4px 10px', background:'rgba(255,80,80,0.08)', border:'1px solid rgba(255,80,80,0.2)', borderRadius:'6px', cursor:'pointer', fontSize:'0.75rem', color:'#FF6B6B' }}>Remove</motion.button>}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" style={{ transform:open?'rotate(180deg)':'none', transition:'transform 0.2s' }}><polyline points="6 9 12 15 18 9"/></svg>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} style={{overflow:'hidden'}}>
            <div style={{ padding:'0 20px 20px', display:'flex', flexDirection:'column', gap:'14px' }}>

              {/* Title + Video */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <Field label="Level Title *"><input value={level.title||''} onChange={e=>upd('title',e.target.value)} placeholder="e.g. Arrays & Memory" style={inputStyle}/></Field>
                <Field label="Video URL"><input value={level.videoUrl||''} onChange={e=>upd('videoUrl',e.target.value)} placeholder="https://... or /lectures/level.mp4" style={inputStyle}/></Field>
              </div>

              <Field label="Description"><textarea value={level.description||''} onChange={e=>upd('description',e.target.value)} placeholder="Brief description..." rows={2} style={{...inputStyle,resize:'vertical'}}/></Field>

              {/* XP + Coins */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
                <Field label="XP Reward"><NumInput value={level.xpReward??10} onChange={v=>upd('xpReward',v)} placeholder="e.g. 50" min={0} max={9999}/></Field>
                <Field label="Coin Reward"><NumInput value={level.coinReward??0} onChange={v=>upd('coinReward',v)} placeholder="e.g. 0" min={0} max={9999}/></Field>
              </div>

              {/* Passing Percentages */}
              <div style={{ display:'grid', gridTemplateColumns: isFirst ? '1fr' : '1fr 1fr', gap:'12px' }}>
                <Field label="Normal Test — Passing % (0–100)">
                  <NumInput value={level.normalPassPct??70} onChange={v=>upd('normalPassPct',Math.min(100,Math.max(0,v)))} placeholder="e.g. 70"/>
                </Field>
                {!isFirst && (
                  <Field label="Cumulative Test — Passing % (0–100)">
                    <NumInput value={level.cumPassPct??70} onChange={v=>upd('cumPassPct',Math.min(100,Math.max(0,v)))} placeholder="e.g. 70"/>
                  </Field>
                )}
              </div>
              {isFirst && (
                <div style={{ padding:'8px 12px', background:'rgba(255,184,0,0.06)', border:'1px solid rgba(255,184,0,0.2)', borderRadius:'8px', fontSize:'0.78rem', color:'rgba(255,184,0,0.8)' }}>
                  ℹ️ Level 1 has only a Normal Test — cumulative test is not available for the first level.
                </div>
              )}

              {/* Notes */}
              <div>
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'8px' }}>
                  <label style={labelStyle}>Notes / Key Points</label>
                  <motion.button whileTap={{scale:0.95}} onClick={addNote} style={{ padding:'4px 12px', background:'rgba(0,245,255,0.08)', border:'1px solid rgba(0,245,255,0.2)', borderRadius:'6px', cursor:'pointer', fontSize:'0.75rem', color:'#00F5FF', fontWeight:600 }}>+ Add Point</motion.button>
                </div>
                {(level.notes||[]).map((note,ni)=>(
                  <div key={ni} style={{ display:'flex', gap:'8px', marginBottom:'6px' }}>
                    <input value={note} onChange={e=>updateNote(ni,e.target.value)} placeholder={`Key point ${ni+1}`} style={{...inputStyle,flex:1}}/>
                    <motion.button whileTap={{scale:0.9}} onClick={()=>removeNote(ni)} style={{ padding:'0 10px', background:'rgba(255,80,80,0.08)', border:'1px solid rgba(255,80,80,0.2)', borderRadius:'8px', cursor:'pointer', color:'#FF6B6B', fontSize:'1rem' }}>×</motion.button>
                  </div>
                ))}
                {(!level.notes||level.notes.length===0)&&<div style={{color:'rgba(255,255,255,0.25)',fontSize:'0.8rem',fontStyle:'italic'}}>No notes. Click "+ Add Point".</div>}
              </div>

              {/* Questions — labelled by type */}
              <div>
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'8px' }}>
                  <label style={labelStyle}>Quiz Questions</label>
                  <motion.button whileTap={{scale:0.95}} onClick={addQuestion} style={{ padding:'4px 12px', background:'rgba(139,92,246,0.1)', border:'1px solid rgba(139,92,246,0.3)', borderRadius:'6px', cursor:'pointer', fontSize:'0.75rem', color:'#8B5CF6', fontWeight:600 }}>+ Add Question</motion.button>
                </div>
                {(level.questions||[]).map((q,qi)=>(
                  <div key={qi} style={{ background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:'12px', padding:'14px', marginBottom:'10px' }}>
                    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'10px' }}>
                      <span style={{ fontFamily:'"Syne", sans-serif', fontSize:'0.82rem', fontWeight:700, color:'#8B5CF6' }}>Q{qi+1}</span>
                      <div style={{ display:'flex', gap:'8px', alignItems:'center' }}>
                        {/* Level 1: only content_test allowed */}
                        {isFirst ? (
                          <span style={{ padding:'3px 10px', background:'rgba(0,245,255,0.08)', border:'1px solid rgba(0,245,255,0.2)', borderRadius:'6px', fontSize:'0.72rem', color:'#00F5FF' }}>Normal Test</span>
                        ) : (
                          <select value={q.phase||'content_test'} onChange={e=>updateQ(qi,'phase',e.target.value)} style={{...inputStyle,padding:'4px 8px',fontSize:'0.75rem',width:'auto'}}>
                            <option value="content_test">Normal Test</option>
                            <option value="cumulative">Cumulative Test</option>
                          </select>
                        )}
                        <motion.button whileTap={{scale:0.9}} onClick={()=>removeQ(qi)} style={{ padding:'3px 8px', background:'rgba(255,80,80,0.08)', border:'1px solid rgba(255,80,80,0.2)', borderRadius:'6px', cursor:'pointer', color:'#FF6B6B', fontSize:'0.75rem' }}>Remove</motion.button>
                      </div>
                    </div>
                    <textarea value={q.questionText} onChange={e=>updateQ(qi,'questionText',e.target.value)} placeholder="Question text..." rows={2} style={{...inputStyle,resize:'vertical',marginBottom:'8px'}}/>
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'6px', marginBottom:'8px' }}>
                      {[0,1,2,3].map(oi=>(
                        <div key={oi} style={{ display:'flex', gap:'6px', alignItems:'center' }}>
                          <input type="radio" name={`correct-${index}-${qi}`} checked={q.correctIndex===oi} onChange={()=>updateQ(qi,'correctIndex',Number(oi))} style={{ flexShrink:0, accentColor:'#00FF88' }}/>
                          <input value={(q.options||[])[oi]||''} onChange={e=>updateOpt(qi,oi,e.target.value)} placeholder={`Option ${oi+1}`} style={{...inputStyle,flex:1,padding:'6px 10px',fontSize:'0.8rem',borderColor:q.correctIndex===oi?'rgba(0,255,136,0.4)':undefined}}/>
                        </div>
                      ))}
                    </div>
                    <input value={q.explanation||''} onChange={e=>updateQ(qi,'explanation',e.target.value)} placeholder="Explanation (optional)" style={{...inputStyle,fontSize:'0.8rem'}}/>
                  </div>
                ))}
                {(!level.questions||level.questions.length===0)&&<div style={{color:'rgba(255,255,255,0.25)',fontSize:'0.8rem',fontStyle:'italic'}}>No questions yet. Click "+ Add Question".</div>}
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function makeEmptyLevel() {
  return { title:'', description:'', videoUrl:'', xpReward:10, coinReward:0, normalPassPct:70, cumPassPct:70, notes:[], questions:[] }
}

// ── CreateSubjectPage ──────────────────────────────────────────────────
export default function CreateSubjectPage() {
  const { user, isAuthenticated } = useAuthStore()
  const navigate = useNavigate()

  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (user?.role !== 'admin') return <Navigate to="/dashboard" replace />

  const [name,        setName]        = useState('')
  const [description, setDescription] = useState('')
  const [accentColor, setAccentColor] = useState('#00F5FF')
  const [totalCoins,  setTotalCoins]  = useState(0)
  const [levels,      setLevels]      = useState([makeEmptyLevel()])
  const [saving,      setSaving]      = useState(false)
  const [error,       setError]       = useState(null)

  const updateLevel = (i, level) => setLevels(prev => prev.map((l,idx)=>idx===i?level:l))
  const addLevel    = ()         => setLevels(prev => [...prev, makeEmptyLevel()])
  const removeLevel = (i)        => setLevels(prev => prev.filter((_,idx)=>idx!==i))

  const handleSubmit = async () => {
    if (!name.trim()) { setError('Subject name is required'); return }
    if (levels.some(l => !l.title.trim())) { setError('All levels must have a title'); return }
    setSaving(true); setError(null)
    try {
      await api.post('/admin/subjects', { name:name.trim(), description, accentColor, totalCoins, levels })
      navigate('/admin')
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to create subject')
      setSaving(false)
    }
  }

  return (
    <div style={{ minHeight:'100vh', background:'#0F0F14' }}>
      <div style={{ position:'fixed', inset:0, pointerEvents:'none', background:'radial-gradient(ellipse 60% 30% at 50% 0%, rgba(0,245,255,0.04) 0%, transparent 60%)' }}/>

      {/* Top bar */}
      <div style={{ position:'sticky', top:0, zIndex:100, background:'rgba(15,15,20,0.9)', backdropFilter:'blur(12px)', borderBottom:'1px solid rgba(255,255,255,0.06)', padding:'0 32px', height:'60px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div style={{ display:'flex', alignItems:'center', gap:'12px' }}>
          <motion.button whileHover={{scale:1.05}} whileTap={{scale:0.95}} onClick={()=>navigate('/admin')} style={{ background:'none', border:'none', cursor:'pointer', color:'rgba(255,255,255,0.5)', display:'flex', alignItems:'center', gap:'6px', fontSize:'0.85rem', fontFamily:'"DM Sans", sans-serif' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>Back
          </motion.button>
          <span style={{color:'rgba(255,255,255,0.15)'}}>|</span>
          <span style={{ fontFamily:'"Syne", sans-serif', fontWeight:700, fontSize:'0.95rem', color:'#fff' }}>Create New Subject</span>
        </div>
        <motion.button whileHover={{scale:1.04,boxShadow:'0 6px 20px rgba(0,245,255,0.25)'}} whileTap={{scale:0.97}} onClick={handleSubmit} disabled={saving}
          style={{ padding:'9px 22px', background:saving?'rgba(0,245,255,0.3)':'linear-gradient(135deg, #00F5FF, #0080FF)', border:'none', borderRadius:'10px', cursor:'pointer', fontFamily:'"Syne", sans-serif', fontWeight:700, fontSize:'0.9rem', color:'#000', opacity:saving?0.7:1 }}>
          {saving ? 'Saving…' : 'Publish Subject'}
        </motion.button>
      </div>

      <div style={{ maxWidth:'840px', margin:'0 auto', padding:'40px 24px', position:'relative', zIndex:1 }}>
        {error && (
          <motion.div initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} style={{ padding:'14px 18px', background:'rgba(255,80,80,0.08)', border:'1px solid rgba(255,80,80,0.25)', borderRadius:'12px', color:'#FF8080', fontSize:'0.9rem', marginBottom:'24px' }}>{error}</motion.div>
        )}

        {/* Subject Details */}
        <section style={{ marginBottom:'32px' }}>
          <h2 style={{ fontFamily:'"Syne", sans-serif', fontWeight:800, fontSize:'1.1rem', color:'#fff', marginBottom:'16px' }}>Subject Details</h2>
          <div style={{ display:'flex', flexDirection:'column', gap:'14px' }}>
            <Field label="Subject Name *"><input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Data Structures" style={inputStyle}/></Field>
            <Field label="Description"><textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="Brief overview..." rows={3} style={{...inputStyle,resize:'vertical'}}/></Field>
            <div style={{ display:'grid', gridTemplateColumns:'1fr auto', gap:'16px', alignItems:'end' }}>
              <Field label="Accent Colour">
                <div style={{ display:'flex', gap:'8px', flexWrap:'wrap', marginTop:'4px' }}>
                  {ACCENT_OPTIONS.map(color=>(
                    <motion.button key={color} whileHover={{scale:1.15}} whileTap={{scale:0.9}} onClick={()=>setAccentColor(color)}
                      style={{ width:'32px', height:'32px', borderRadius:'50%', background:color, border:accentColor===color?'3px solid #fff':'3px solid transparent', cursor:'pointer', boxShadow:accentColor===color?`0 0 12px ${color}`:'none', transition:'all 0.2s' }}/>
                  ))}
                  <input type="color" value={accentColor} onChange={e=>setAccentColor(e.target.value)} style={{ width:'32px', height:'32px', borderRadius:'50%', border:'2px solid rgba(255,255,255,0.2)', cursor:'pointer', background:'none', padding:0 }}/>
                </div>
              </Field>
              <Field label="Total Coins (Subject)">
                <NumInput value={totalCoins} onChange={setTotalCoins} placeholder="e.g. 500" min={0} max={99999}/>
              </Field>
            </div>
          </div>
        </section>

        {/* Levels */}
        <section>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'16px' }}>
            <h2 style={{ fontFamily:'"Syne", sans-serif', fontWeight:800, fontSize:'1.1rem', color:'#fff', margin:0 }}>
              Levels <span style={{ color:'rgba(255,255,255,0.3)', fontSize:'0.85rem', fontWeight:500 }}>({levels.length})</span>
            </h2>
            <motion.button whileHover={{scale:1.04}} whileTap={{scale:0.97}} onClick={addLevel}
              style={{ padding:'8px 18px', background:'rgba(0,245,255,0.08)', border:'1px solid rgba(0,245,255,0.25)', borderRadius:'10px', cursor:'pointer', fontFamily:'"Syne", sans-serif', fontWeight:700, fontSize:'0.85rem', color:'#00F5FF', display:'flex', alignItems:'center', gap:'6px' }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>Add Level
            </motion.button>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
            {levels.map((level,i)=>(
              <LevelForm key={i} index={i} level={level} onChange={updateLevel} onRemove={removeLevel} totalLevels={levels.length}/>
            ))}
          </div>
        </section>

        <div style={{ marginTop:'32px', display:'flex', justifyContent:'flex-end' }}>
          <motion.button whileHover={{scale:1.04,boxShadow:'0 8px 24px rgba(0,245,255,0.25)'}} whileTap={{scale:0.97}} onClick={handleSubmit} disabled={saving}
            style={{ padding:'13px 32px', background:saving?'rgba(0,245,255,0.3)':'linear-gradient(135deg, #00F5FF, #0080FF)', border:'none', borderRadius:'12px', cursor:'pointer', fontFamily:'"Syne", sans-serif', fontWeight:700, fontSize:'0.95rem', color:'#000', opacity:saving?0.7:1 }}>
            {saving ? 'Publishing…' : '🚀 Publish Subject'}
          </motion.button>
        </div>
      </div>
    </div>
  )
}
