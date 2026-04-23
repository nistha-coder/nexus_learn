import { useState, useEffect } from 'react'
import { useNavigate, useParams, Navigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import useAuthStore from '@store/authStore'
import api from '@services/api'
import AdminLectureQuizPanel from '@components/admin/AdminLectureQuizPanel'

const labelStyle = { display:'block', fontFamily:'"DM Sans", sans-serif', fontSize:'0.8rem', fontWeight:600, color:'rgba(255,255,255,0.5)', marginBottom:'6px', textTransform:'uppercase', letterSpacing:'0.04em' }
const inputStyle = { width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'10px', padding:'10px 14px', color:'#fff', fontFamily:'"DM Sans", sans-serif', fontSize:'0.9rem', outline:'none', boxSizing:'border-box' }

function Field({ label, children }) {
  return <div><label style={labelStyle}>{label}</label>{children}</div>
}

function NumInput({ value, onChange, placeholder, min = 0, max = 100 }) {
  return (
    <input type="number" value={value ?? ''} min={min} max={max}
      onChange={e => onChange(Number(e.target.value))}
      placeholder={placeholder}
      style={inputStyle}
    />
  )
}

// ── Question editor row ────────────────────────────────────────────────
function QuestionEditor({ q, qi, levelId, onChange, onRemove }) {
  const isFirst = levelId === 1
  const upd = (field, val) => onChange(qi, { ...q, [field]: val })
  const updOpt = (oi, val) => {
    const opts = [...(q.options || ['', '', '', ''])]
    opts[oi] = val
    onChange(qi, { ...q, options: opts })
  }

  return (
    <div style={{ background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:'12px', padding:'14px', marginBottom:'10px' }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'10px' }}>
        <span style={{ fontFamily:'"Syne", sans-serif', fontSize:'0.82rem', fontWeight:700, color:'#8B5CF6' }}>Q{qi + 1}</span>
        <div style={{ display:'flex', gap:'8px', alignItems:'center' }}>
          {isFirst ? (
            <span style={{ padding:'3px 10px', background:'rgba(0,245,255,0.08)', border:'1px solid rgba(0,245,255,0.2)', borderRadius:'6px', fontSize:'0.72rem', color:'#00F5FF' }}>Normal Test</span>
          ) : (
            <select value={q.phase || 'content_test'} onChange={e => upd('phase', e.target.value)}
              style={{ ...inputStyle, padding:'4px 8px', fontSize:'0.75rem', width:'auto' }}>
              <option value="content_test">Normal Test</option>
              <option value="cumulative">Cumulative Test</option>
            </select>
          )}
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => onRemove(qi)}
            style={{ padding:'3px 8px', background:'rgba(255,80,80,0.08)', border:'1px solid rgba(255,80,80,0.2)', borderRadius:'6px', cursor:'pointer', color:'#FF6B6B', fontSize:'0.75rem' }}>
            Remove
          </motion.button>
        </div>
      </div>
      <textarea value={q.questionText || q.question || ''} onChange={e => upd('questionText', e.target.value)}
        placeholder="Question text..." rows={2} style={{ ...inputStyle, resize:'vertical', marginBottom:'8px' }} />
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'6px', marginBottom:'8px' }}>
        {[0,1,2,3].map(oi => (
          <div key={oi} style={{ display:'flex', gap:'6px', alignItems:'center' }}>
            <input type="radio" name={`q-${levelId}-${qi}`} checked={q.correctIndex === oi} onChange={() => upd('correctIndex', Number(oi))}
              style={{ flexShrink:0, accentColor:'#00FF88' }} />
            <input value={(q.options || [])[oi] || ''} onChange={e => updOpt(oi, e.target.value)}
              placeholder={`Option ${oi + 1}`}
              style={{ ...inputStyle, flex:1, padding:'6px 10px', fontSize:'0.8rem', borderColor: q.correctIndex === oi ? 'rgba(0,255,136,0.4)' : undefined }} />
          </div>
        ))}
      </div>
      <input value={q.explanation || ''} onChange={e => upd('explanation', e.target.value)}
        placeholder="Explanation (optional)" style={{ ...inputStyle, fontSize:'0.8rem' }} />
    </div>
  )
}

// ── Single level editor panel ──────────────────────────────────────────
function LevelEditor({ lvl, onSave, saving, subjectSlug }) {
  const [data, setData] = useState(lvl)
  const isFirst = lvl.levelId === 1

  useEffect(() => { setData(lvl) }, [lvl])

  const upd = (f, v) => setData(d => ({ ...d, [f]: v }))

  const updNote   = (i, v) => { const n = [...data.notes]; n[i] = v; upd('notes', n) }
  const addNote   = ()     => upd('notes', [...data.notes, ''])
  const removeNote = i     => upd('notes', data.notes.filter((_, ni) => ni !== i))

  const updQ    = (qi, q) => { const qs = [...data.questions]; qs[qi] = q; upd('questions', qs) }
  const addQ    = ()      => upd('questions', [...data.questions, { questionText:'', options:['','','',''], correctIndex:0, explanation:'', phase:'content_test' }])
  const removeQ = qi      => upd('questions', data.questions.filter((_, i) => i !== qi))

  return (
    <div style={{ background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:'14px', padding:'20px', marginBottom:'12px' }}>
      {/* Level header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'16px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
          <div style={{ width:'26px', height:'26px', borderRadius:'7px', background:'rgba(0,245,255,0.1)', border:'1px solid rgba(0,245,255,0.2)', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'"Syne", sans-serif', fontWeight:800, fontSize:'0.78rem', color:'#00F5FF' }}>
            {data.levelId}
          </div>
          <span style={{ fontFamily:'"Syne", sans-serif', fontWeight:700, fontSize:'0.95rem', color:'#fff' }}>
            {data.title || `Level ${data.levelId}`}
          </span>
          {isFirst && <span style={{ padding:'2px 8px', background:'rgba(255,184,0,0.1)', border:'1px solid rgba(255,184,0,0.25)', borderRadius:'20px', fontSize:'0.7rem', color:'#FFB800' }}>Normal Test only</span>}
        </div>
        <motion.button whileHover={{ scale:1.04 }} whileTap={{ scale:0.97 }}
          onClick={() => onSave(data)} disabled={saving}
          style={{ padding:'7px 16px', background:'rgba(0,245,255,0.1)', border:'1px solid rgba(0,245,255,0.25)', borderRadius:'8px', cursor:'pointer', fontFamily:'"Syne", sans-serif', fontWeight:700, fontSize:'0.8rem', color:'#00F5FF', opacity:saving?0.6:1 }}>
          {saving ? 'Saving…' : 'Save Level'}
        </motion.button>
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
        {/* Title + video */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px' }}>
          <Field label="Title"><input value={data.title||''} onChange={e=>upd('title',e.target.value)} style={inputStyle}/></Field>
          <Field label="Video URL"><input value={data.videoUrl||''} onChange={e=>upd('videoUrl',e.target.value)} placeholder="https://..." style={inputStyle}/></Field>
        </div>

        <Field label="Description"><textarea value={data.description||''} onChange={e=>upd('description',e.target.value)} rows={2} style={{...inputStyle,resize:'vertical'}}/></Field>

        {/* XP + Coins */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px' }}>
          <Field label="XP Reward"><NumInput value={data.xpReward??10} onChange={v=>upd('xpReward',v)} placeholder="e.g. 50" min={0} max={9999}/></Field>
          <Field label="Coin Reward"><NumInput value={data.coinReward??0} onChange={v=>upd('coinReward',v)} placeholder="e.g. 0" min={0} max={9999}/></Field>
        </div>

        {/* Passing percentages */}
        <div style={{ display:'grid', gridTemplateColumns: isFirst ? '1fr' : '1fr 1fr', gap:'10px' }}>
          <Field label="Normal Test — Passing %">
            <NumInput value={data.normalPassPct??70} onChange={v=>upd('normalPassPct',Math.min(100,Math.max(0,v)))} placeholder="e.g. 70"/>
          </Field>
          {!isFirst && (
            <Field label="Cumulative Test — Passing %">
              <NumInput value={data.cumPassPct??70} onChange={v=>upd('cumPassPct',Math.min(100,Math.max(0,v)))} placeholder="e.g. 70"/>
            </Field>
          )}
        </div>

        {/* Notes */}
        <div>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'6px' }}>
            <label style={labelStyle}>Notes ({data.notes.length})</label>
            <button onClick={addNote} style={{ background:'rgba(0,245,255,0.08)', border:'1px solid rgba(0,245,255,0.2)', borderRadius:'6px', padding:'3px 10px', cursor:'pointer', color:'#00F5FF', fontSize:'0.75rem', fontWeight:600 }}>+ Add</button>
          </div>
          {data.notes.map((note, ni) => (
            <div key={ni} style={{ display:'flex', gap:'6px', marginBottom:'5px' }}>
              <input value={note} onChange={e => updNote(ni, e.target.value)} style={{ ...inputStyle, flex:1 }} />
              <button onClick={() => removeNote(ni)} style={{ padding:'0 10px', background:'rgba(255,80,80,0.08)', border:'1px solid rgba(255,80,80,0.2)', borderRadius:'8px', cursor:'pointer', color:'#FF6B6B' }}>×</button>
            </div>
          ))}
          {data.notes.length === 0 && <div style={{ color:'rgba(255,255,255,0.25)', fontSize:'0.8rem', fontStyle:'italic' }}>No notes yet.</div>}
        </div>

        {/* Questions */}
        <div>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'8px' }}>
            <label style={labelStyle}>Questions ({data.questions.length})</label>
            <button onClick={addQ} style={{ background:'rgba(139,92,246,0.1)', border:'1px solid rgba(139,92,246,0.3)', borderRadius:'6px', padding:'4px 12px', cursor:'pointer', color:'#8B5CF6', fontSize:'0.75rem', fontWeight:600 }}>+ Add Question</button>
          </div>
          {data.questions.map((q, qi) => (
            <QuestionEditor key={qi} q={q} qi={qi} levelId={data.levelId} onChange={updQ} onRemove={removeQ} />
          ))}
          {data.questions.length === 0 && <div style={{ color:'rgba(255,255,255,0.25)', fontSize:'0.8rem', fontStyle:'italic' }}>No questions yet.</div>}
        </div>

        {/* ── Timestamp Quiz Manager ── */}
        {subjectSlug && data.levelId && (
          <AdminLectureQuizPanel
            subjectSlug={subjectSlug}
            lectureId={data.levelId}
            accentColor="#00F5FF"
          />
        )}

      </div>
    </div>
  )
}

// ── EditSubjectPage ────────────────────────────────────────────────────
export default function EditSubjectPage() {
  const { user, isAuthenticated } = useAuthStore()
  const { slug } = useParams()
  const navigate = useNavigate()

  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (user?.role !== 'admin') return <Navigate to="/dashboard" replace />

  const [subject,     setSubject]     = useState(null)
  const [name,        setName]        = useState('')
  const [description, setDescription] = useState('')
  const [accentColor, setAccentColor] = useState('#00F5FF')
  const [totalCoins,  setTotalCoins]  = useState(0)
  const [isPublished, setIsPublished] = useState(true)
  const [levels,      setLevels]      = useState([])
  const [loading,     setLoading]     = useState(true)
  const [saving,      setSaving]      = useState(false)
  const [savingLevel, setSavingLevel] = useState(null)
  const [error,       setError]       = useState(null)
  const [success,     setSuccess]     = useState(false)
  const [activeTab,   setActiveTab]   = useState('info')

  useEffect(() => {
    api.get(`/admin/subjects/${slug}/levels`)
      .then(r => {
        const { subject: s, levels: lvls } = r.data.data
        setSubject(s)
        setName(s.name)
        setDescription(s.description || '')
        setAccentColor(s.accentColor || '#00F5FF')
        setTotalCoins(s.totalCoins || 0)
        setIsPublished(s.isPublished !== false)
        setLevels(lvls.map(l => ({
          levelId:       l.levelId,
          title:         l.lecture?.heading      || `Level ${l.levelId}`,
          videoUrl:      l.lecture?.videoUrl     || '',
          description:   l.lecture?.body         || '',
          xpReward:      l.lecture?.xpReward     ?? 10,
          coinReward:    l.lecture?.coinReward    ?? 0,
          normalPassPct: l.lecture?.normalPassPct ?? 70,
          cumPassPct:    l.lecture?.cumPassPct    ?? 70,
          notes:         l.notes?.points          || [],
          questions: [
            ...(l.contentTestQuestions || []).map(q => ({ ...q, phase:'content_test' })),
            ...(l.cumulativeQuestions  || []).map(q => ({ ...q, phase:'cumulative'   })),
          ],
        })))
      })
      .catch(e => setError(e.response?.data?.message || 'Failed to load subject'))
      .finally(() => setLoading(false))
  }, [slug])

  const saveSubjectInfo = async () => {
    setSaving(true); setError(null)
    try {
      await api.put(`/admin/subjects/${slug}`, { name, description, accentColor, totalCoins, isPublished })
      setSuccess(true); setTimeout(() => setSuccess(false), 2500)
    } catch (e) { setError(e.response?.data?.message || 'Save failed') }
    finally { setSaving(false) }
  }

  const saveLevelContent = async (lvl) => {
    setSavingLevel(lvl.levelId); setError(null)
    try {
      await api.put(`/admin/subjects/${slug}/levels/${lvl.levelId}`, {
        title:         lvl.title,
        description:   lvl.description,
        videoUrl:      lvl.videoUrl,
        xpReward:      lvl.xpReward,
        coinReward:    lvl.coinReward,
        normalPassPct: lvl.normalPassPct,
        cumPassPct:    lvl.cumPassPct,
        notes:         lvl.notes,
        questions:     lvl.questions.map(q => ({
          questionText: q.questionText || q.question || '',
          options:      q.options,
          correctIndex: q.correctIndex,
          explanation:  q.explanation || '',
          phase:        q.phase || 'content_test',
        })),
      })
      setSuccess(true); setTimeout(() => setSuccess(false), 2500)
    } catch (e) { setError(e.response?.data?.message || 'Save failed') }
    finally { setSavingLevel(null) }
  }

  if (loading) return (
    <div style={{ minHeight:'100vh', background:'#0F0F14', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ color:'rgba(255,255,255,0.3)', fontFamily:'"DM Sans", sans-serif' }}>Loading…</div>
    </div>
  )

  return (
    <div style={{ minHeight:'100vh', background:'#0F0F14' }}>
      <div style={{ position:'fixed', inset:0, pointerEvents:'none', background:'radial-gradient(ellipse 60% 30% at 50% 0%, rgba(139,92,246,0.05) 0%, transparent 60%)' }}/>

      {/* Top bar */}
      <div style={{ position:'sticky', top:0, zIndex:100, background:'rgba(15,15,20,0.9)', backdropFilter:'blur(12px)', borderBottom:'1px solid rgba(255,255,255,0.06)', padding:'0 32px', height:'60px', display:'flex', alignItems:'center', gap:'16px' }}>
        <motion.button whileHover={{scale:1.05}} whileTap={{scale:0.95}} onClick={()=>navigate('/admin')}
          style={{ background:'none', border:'none', cursor:'pointer', color:'rgba(255,255,255,0.5)', display:'flex', alignItems:'center', gap:'6px', fontSize:'0.85rem', fontFamily:'"DM Sans", sans-serif' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>Admin
        </motion.button>
        <span style={{color:'rgba(255,255,255,0.15)'}}>|</span>
        <span style={{ fontFamily:'"Syne", sans-serif', fontWeight:700, fontSize:'0.95rem', color:'#fff' }}>Edit: {subject?.name}</span>
        {success && <motion.span initial={{opacity:0}} animate={{opacity:1}} style={{ marginLeft:'auto', color:'#00FF88', fontSize:'0.82rem', fontWeight:600 }}>✓ Saved</motion.span>}
      </div>

      <div style={{ maxWidth:'840px', margin:'0 auto', padding:'32px 24px', position:'relative', zIndex:1 }}>
        {error && (
          <div style={{ padding:'12px 16px', background:'rgba(255,80,80,0.08)', border:'1px solid rgba(255,80,80,0.2)', borderRadius:'10px', color:'#FF8080', fontSize:'0.875rem', marginBottom:'20px' }}>{error}</div>
        )}

        {/* Tabs */}
        <div style={{ display:'flex', gap:'4px', marginBottom:'28px', background:'rgba(255,255,255,0.03)', borderRadius:'12px', padding:'4px', width:'fit-content' }}>
          {['info','levels'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              style={{ padding:'8px 20px', borderRadius:'9px', border:'none', cursor:'pointer', fontFamily:'"Syne", sans-serif', fontWeight:700, fontSize:'0.85rem', background:activeTab===tab?'rgba(255,255,255,0.08)':'transparent', color:activeTab===tab?'#fff':'rgba(255,255,255,0.35)', transition:'all 0.2s' }}>
              {tab === 'info' ? 'Subject Info' : `Levels (${levels.length})`}
            </button>
          ))}
        </div>

        {/* Info tab */}
        {activeTab === 'info' && (
          <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} style={{ display:'flex', flexDirection:'column', gap:'16px' }}>
            <Field label="Subject Name"><input value={name} onChange={e=>setName(e.target.value)} style={inputStyle}/></Field>
            <Field label="Description"><textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3} style={{...inputStyle,resize:'vertical'}}/></Field>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px' }}>
              <Field label="Accent Colour">
                <div style={{ display:'flex', gap:'8px', alignItems:'center' }}>
                  <input type="color" value={accentColor} onChange={e=>setAccentColor(e.target.value)} style={{ width:'40px', height:'40px', borderRadius:'8px', border:'1px solid rgba(255,255,255,0.15)', cursor:'pointer', padding:0 }}/>
                  <input value={accentColor} onChange={e=>setAccentColor(e.target.value)} style={{ ...inputStyle, width:'140px' }}/>
                </div>
              </Field>
              <Field label="Total Coins (Subject)">
                <NumInput value={totalCoins} onChange={setTotalCoins} placeholder="e.g. 500" min={0} max={99999}/>
              </Field>
            </div>
            <label style={{ display:'flex', alignItems:'center', gap:'8px', cursor:'pointer' }}>
              <input type="checkbox" checked={isPublished} onChange={e=>setIsPublished(e.target.checked)} style={{ accentColor:'#00FF88', width:'16px', height:'16px' }}/>
              <span style={{ fontFamily:'"DM Sans", sans-serif', fontSize:'0.875rem', color:isPublished?'#00FF88':'rgba(255,255,255,0.4)' }}>Published</span>
            </label>
            <motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} onClick={saveSubjectInfo} disabled={saving}
              style={{ alignSelf:'flex-start', padding:'10px 24px', background:'linear-gradient(135deg, #8B5CF6, #6D28D9)', border:'none', borderRadius:'10px', cursor:'pointer', fontFamily:'"Syne", sans-serif', fontWeight:700, fontSize:'0.9rem', color:'#fff', opacity:saving?0.7:1 }}>
              {saving ? 'Saving…' : 'Save Changes'}
            </motion.button>
          </motion.div>
        )}

        {/* Levels tab */}
        {activeTab === 'levels' && (
          <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}>
            {levels.map(lvl => (
              <LevelEditor
                key={lvl.levelId}
                lvl={lvl}
                onSave={saveLevelContent}
                saving={savingLevel === lvl.levelId}
                subjectSlug={slug}
              />
            ))}
            {levels.length === 0 && (
              <div style={{ textAlign:'center', padding:'40px', color:'rgba(255,255,255,0.3)', fontSize:'0.9rem' }}>No levels found for this subject.</div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  )
}
