import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import DashboardNavbar from '@components/layout/DashboardNavbar'
import Sidebar from '@components/layout/Sidebar'
import { customContestApi } from './customContestApi'
import { PROBLEMS, SUBJECTS_LIST } from '@/data/problemsData'

const DURATIONS = [
  { label: '15 min', value: 900 },
  { label: '30 min', value: 1800 },
  { label: '45 min', value: 2700 },
  { label: '1 hour', value: 3600 },
  { label: '1.5 hours', value: 5400 },
  { label: '2 hours', value: 7200 },
]

const DIFF_COLOR = { easy: '#00FF88', medium: '#FFB800', hard: '#FF6B6B' }

export default function CreateContest() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [duration, setDuration] = useState(1800)
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [filterSubject, setFilterSubject] = useState('all')
  const [filterDiff, setFilterDiff] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const filtered = useMemo(() => {
    return PROBLEMS.filter(p => {
      if (filterSubject !== 'all' && p.subject !== filterSubject) return false
      if (filterDiff !== 'all' && p.difficulty !== filterDiff) return false
      if (search && !p.title.toLowerCase().includes(search.toLowerCase()) &&
          !p.question.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [filterSubject, filterDiff, search])

  const toggleProblem = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else if (next.size < 20) next.add(id)
      return next
    })
  }

  const selectAll = () => {
    const ids = filtered.slice(0, 20).map(p => p.id)
    setSelectedIds(prev => {
      const next = new Set(prev)
      ids.forEach(id => { if (next.size < 20) next.add(id) })
      return next
    })
  }

  const clearAll = () => setSelectedIds(new Set())

  const handleCreate = async () => {
    if (!title.trim()) return setError('Please enter a contest title')
    if (selectedIds.size === 0) return setError('Select at least 1 problem')
    setError('')
    setLoading(true)
    try {
      // Step 1: create the contest (status: draft)
      const res = await customContestApi.create({
        title: title.trim(),
        problemIds: [...selectedIds].map(String),
        duration,
      })
      const contestId = res.data.data._id

      // Step 2: open it for joins (draft → waiting, generates join code)
      // This does NOT start the timer — host starts it manually from the lobby.
      const openRes = await customContestApi.start(contestId)
      navigate(`/custom-contest/lobby/${openRes.data.data._id}`)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create contest')
    } finally {
      setLoading(false)
    }
  }

  const s = { /* styles */ }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'linear-gradient(135deg,#0F0F14 0%,#12121A 60%,#1A1A24 100%)' }}>
      <Sidebar collapsed={sidebarCollapsed}
  onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column',  marginLeft: sidebarCollapsed ? '64px' : '220px',  
  marginTop: '60px',                                
  height: 'calc(100vh - 60px)',
  transition: 'margin 0.3s' }}>
        <DashboardNavbar />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ flex: 1, overflowY: 'auto', padding: '32px 28px' }}
        >
          {/* Header */}
          <div style={{ marginBottom: 28 }}>
            <h1 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: '1.9rem', color: '#fff', margin: 0 }}>
              ⚡ Create Custom Contest
            </h1>
            <p style={{ fontFamily: '"DM Sans",sans-serif', color: 'rgba(255,255,255,0.45)', marginTop: 6, fontSize: '0.9rem' }}>
              Pick problems, set a timer, and invite participants.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24, alignItems: 'start' }}>
            {/* Left — problem picker */}
            <div>
              {/* Filters */}
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: '18px 20px', marginBottom: 16 }}>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search problems…"
                    style={{ flex: 1, minWidth: 180, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '8px 14px', color: '#fff', fontFamily: '"DM Sans",sans-serif', fontSize: '0.85rem', outline: 'none' }}
                  />
                  <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)}
                    style={{ background: '#1A1A24', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontFamily: '"DM Sans",sans-serif', fontSize: '0.82rem', cursor: 'pointer' }}>
                    {SUBJECTS_LIST.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
                  </select>
                  <select value={filterDiff} onChange={e => setFilterDiff(e.target.value)}
                    style={{ background: '#1A1A24', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '8px 12px', color: '#fff', fontFamily: '"DM Sans",sans-serif', fontSize: '0.82rem', cursor: 'pointer' }}>
                    <option value="all">All Difficulties</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)' }}>
                    {filtered.length} problems · {selectedIds.size}/20 selected
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={selectAll} style={{ background: 'rgba(0,245,255,0.08)', border: '1px solid rgba(0,245,255,0.2)', borderRadius: 6, padding: '4px 12px', color: '#00F5FF', fontFamily: '"DM Sans",sans-serif', fontSize: '0.78rem', cursor: 'pointer' }}>Select All</button>
                    <button onClick={clearAll} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 6, padding: '4px 12px', color: 'rgba(255,255,255,0.5)', fontFamily: '"DM Sans",sans-serif', fontSize: '0.78rem', cursor: 'pointer' }}>Clear</button>
                  </div>
                </div>
              </div>

              {/* Problem list */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 520, overflowY: 'auto', paddingRight: 4 }}>
                {filtered.map(problem => {
                  const selected = selectedIds.has(problem.id)
                  return (
                    <motion.div
                      key={problem.id}
                      onClick={() => toggleProblem(problem.id)}
                      whileHover={{ x: 2 }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 14,
                        background: selected ? 'rgba(0,245,255,0.06)' : 'rgba(255,255,255,0.02)',
                        border: `1px solid ${selected ? 'rgba(0,245,255,0.25)' : 'rgba(255,255,255,0.06)'}`,
                        borderRadius: 10, padding: '12px 16px', cursor: 'pointer', transition: 'all 0.15s',
                      }}
                    >
                      {/* Checkbox */}
                      <div style={{
                        width: 18, height: 18, borderRadius: 4, flexShrink: 0,
                        border: `2px solid ${selected ? '#00F5FF' : 'rgba(255,255,255,0.2)'}`,
                        background: selected ? '#00F5FF' : 'transparent',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'all 0.15s',
                      }}>
                        {selected && <svg width="10" height="8" viewBox="0 0 10 8" fill="none"><path d="M1 4L3.5 6.5L9 1" stroke="#0F0F14" strokeWidth="2" strokeLinecap="round"/></svg>}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                          <span style={{ fontFamily: '"DM Sans",sans-serif', fontWeight: 600, fontSize: '0.88rem', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {problem.title}
                          </span>
                          <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.7rem', fontWeight: 600, color: DIFF_COLOR[problem.difficulty], background: `${DIFF_COLOR[problem.difficulty]}15`, border: `1px solid ${DIFF_COLOR[problem.difficulty]}30`, borderRadius: 4, padding: '1px 7px', flexShrink: 0, textTransform: 'capitalize' }}>
                            {problem.difficulty}
                          </span>
                        </div>
                        <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.77rem', color: 'rgba(255,255,255,0.35)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {problem.subject.replace(/-/g, ' ')}
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
                {filtered.length === 0 && (
                  <div style={{ textAlign: 'center', padding: 40, color: 'rgba(255,255,255,0.3)', fontFamily: '"DM Sans",sans-serif' }}>
                    No problems match your filters
                  </div>
                )}
              </div>
            </div>

            {/* Right — contest config */}
            <div style={{ position: 'sticky', top: 0 }}>
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: '24px 22px' }}>
                <h2 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 700, fontSize: '1.05rem', color: '#fff', marginBottom: 20, marginTop: 0 }}>Contest Settings</h2>

                {/* Title */}
                <div style={{ marginBottom: 20 }}>
                  <label style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', display: 'block', marginBottom: 6 }}>Contest Title</label>
                  <input
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="e.g. DSA Throwdown 🔥"
                    maxLength={80}
                    style={{ width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, padding: '10px 14px', color: '#fff', fontFamily: '"DM Sans",sans-serif', fontSize: '0.9rem', outline: 'none' }}
                  />
                </div>

                {/* Duration */}
                <div style={{ marginBottom: 24 }}>
                  <label style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', display: 'block', marginBottom: 10 }}>Duration</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {DURATIONS.map(d => (
                      <button key={d.value} onClick={() => setDuration(d.value)}
                        style={{
                          background: duration === d.value ? 'rgba(0,245,255,0.12)' : 'rgba(255,255,255,0.04)',
                          border: `1px solid ${duration === d.value ? 'rgba(0,245,255,0.35)' : 'rgba(255,255,255,0.08)'}`,
                          borderRadius: 8, padding: '9px 0', color: duration === d.value ? '#00F5FF' : 'rgba(255,255,255,0.5)',
                          fontFamily: '"DM Sans",sans-serif', fontSize: '0.83rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s',
                        }}>
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Summary */}
                <div style={{ background: 'rgba(0,245,255,0.04)', border: '1px solid rgba(0,245,255,0.1)', borderRadius: 10, padding: '12px 16px', marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)' }}>Problems selected</span>
                    <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.82rem', fontWeight: 700, color: '#00F5FF' }}>{selectedIds.size} / 20</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)' }}>Duration</span>
                    <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.82rem', fontWeight: 700, color: '#00F5FF' }}>
                      {DURATIONS.find(d => d.value === duration)?.label}
                    </span>
                  </div>
                </div>

                {/* Error */}
                {error && (
                  <div style={{ background: 'rgba(255,80,80,0.08)', border: '1px solid rgba(255,80,80,0.2)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, fontFamily: '"DM Sans",sans-serif', fontSize: '0.82rem', color: '#FF6B6B' }}>
                    {error}
                  </div>
                )}

                {/* Create button */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleCreate}
                  disabled={loading}
                  style={{
                    width: '100%', padding: '13px 0',
                    background: loading ? 'rgba(0,245,255,0.1)' : 'linear-gradient(135deg,#00F5FF,#0080FF)',
                    border: 'none', borderRadius: 12,
                    color: loading ? 'rgba(0,245,255,0.4)' : '#0F0F14',
                    fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: '0.95rem',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  {loading ? 'Creating…' : '🚀 Create Contest'}
                </motion.button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
