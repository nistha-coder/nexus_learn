import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import DashboardNavbar from '@components/layout/DashboardNavbar'
import Sidebar from '@components/layout/Sidebar'
import { customContestApi } from './customContestApi'
import useAuthStore from '@store/authStore'

function formatTime(secs) {
  if (!secs && secs !== 0) return '—'
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${m}m ${s}s`
}

const RANK_COLORS = { 1: '#FFD700', 2: '#C0C0C0', 3: '#CD7F32' }
const RANK_EMOJI  = { 1: '🥇', 2: '🥈', 3: '🥉' }

export default function Standings() {
  const { id } = useParams()
  const navigate = useNavigate()
  const user = useAuthStore(s => s.user)

  const [standings, setStandings] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [timeLeft, setTimeLeft] = useState(null)

  const fetchStandings = useCallback(async () => {
    try {
      const res = await customContestApi.getStandings(id)
      setStandings(res.data.data)
      setMeta(res.data.meta)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load standings')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchStandings()
    // Poll every 5 seconds while contest is active
    const interval = setInterval(fetchStandings, 5000)
    return () => clearInterval(interval)
  }, [fetchStandings])

  // Countdown timer
  useEffect(() => {
    if (!meta?.endTime || meta?.status === 'ended') return
    const endMs = new Date(meta.endTime).getTime()
    const tick = setInterval(() => {
      const remaining = Math.max(0, Math.round((endMs - Date.now()) / 1000))
      setTimeLeft(remaining)
      if (remaining <= 0) clearInterval(tick)
    }, 1000)
    return () => clearInterval(tick)
  }, [meta?.endTime, meta?.status])

  const isEnded = meta?.status === 'ended'
  const timerColor = timeLeft !== null
    ? timeLeft < 60 ? '#FF6B6B' : timeLeft < 300 ? '#FFB800' : '#00F5FF'
    : '#00F5FF'

  if (loading) return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0F0F14', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: 'rgba(255,255,255,0.4)', fontFamily: '"DM Sans",sans-serif' }}>Loading standings…</div>
    </div>
  )
  if (error) return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0F0F14', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#FF6B6B', fontFamily: '"DM Sans",sans-serif' }}>{error}</div>
    </div>
  )

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'linear-gradient(135deg,#0F0F14 0%,#12121A 60%,#1A1A24 100%)' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <DashboardNavbar />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ flex: 1, overflowY: 'auto', padding: '32px 28px' }}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h1 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: '1.8rem', color: '#fff', margin: 0 }}>
                {isEnded ? '🏆 Final Rankings' : '📊 Live Standings'}
              </h1>
              <p style={{ fontFamily: '"DM Sans",sans-serif', color: 'rgba(255,255,255,0.4)', marginTop: 6, fontSize: '0.88rem' }}>
                {meta?.totalProblems} problems · Updates every 5 seconds
              </p>
            </div>

            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              {!isEnded && timeLeft !== null && (
                <div style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${timerColor}30`, borderRadius: 12, padding: '10px 18px', textAlign: 'center' }}>
                  <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', marginBottom: 2 }}>TIME LEFT</div>
                  <div style={{ fontFamily: '"DM Mono",monospace', fontSize: '1.3rem', fontWeight: 700, color: timerColor }}>
                    {Math.floor(timeLeft/60)}:{(timeLeft%60).toString().padStart(2,'0')}
                  </div>
                </div>
              )}
              {!isEnded && (
                <button onClick={() => navigate(`/custom-contest/play/${id}`)}
                  style={{ background: 'linear-gradient(135deg,#00F5FF,#0080FF)', border: 'none', borderRadius: 10, padding: '10px 20px', color: '#0F0F14', fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: '0.88rem', cursor: 'pointer' }}>
                  🎮 Back to Contest
                </button>
              )}
            </div>
          </div>

          {/* Top 3 podium (if ended and enough participants) */}
          {isEnded && standings.length >= 3 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginBottom: 32, flexWrap: 'wrap' }}>
              {[standings[1], standings[0], standings[2]].map((s, podiumIdx) => {
                if (!s) return null
                const actualRank = podiumIdx === 1 ? 1 : podiumIdx === 0 ? 2 : 3
                const height = actualRank === 1 ? 120 : 90
                return (
                  <motion.div key={s.userId} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: podiumIdx * 0.1 }}
                    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                    <div style={{ background: `${RANK_COLORS[actualRank]}15`, border: `2px solid ${RANK_COLORS[actualRank]}40`, borderRadius: 12, padding: '12px 20px', textAlign: 'center', minWidth: 100 }}>
                      <div style={{ fontSize: '1.8rem', marginBottom: 4 }}>{RANK_EMOJI[actualRank]}</div>
                      <div style={{ fontFamily: '"Syne",sans-serif', fontWeight: 700, fontSize: '0.9rem', color: '#fff' }}>{s.username}</div>
                      <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.75rem', color: RANK_COLORS[actualRank], fontWeight: 700 }}>{s.solved}/{s.total} solved</div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}

          {/* Standings table */}
          <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, overflow: 'hidden' }}>
            {/* Header row */}
            <div style={{ display: 'grid', gridTemplateColumns: '50px 1fr 80px 80px 100px', gap: 0, padding: '12px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)' }}>
              {['Rank', 'Participant', 'Solved', 'Penalty', 'Progress'].map(h => (
                <span key={h} style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.72rem', fontWeight: 700, color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</span>
              ))}
            </div>

            {/* Rows */}
            <AnimatePresence>
              {standings.map((entry, idx) => {
                const isMe = entry.userId === user?._id || entry.userId?.toString() === user?._id?.toString()
                const rankColor = RANK_COLORS[entry.rank] || 'rgba(255,255,255,0.3)'
                const progressPct = Math.round((entry.solved / (entry.total || 1)) * 100)

                return (
                  <motion.div
                    key={entry.userId}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    style={{
                      display: 'grid', gridTemplateColumns: '50px 1fr 80px 80px 100px',
                      gap: 0, padding: '14px 20px', alignItems: 'center',
                      borderBottom: '1px solid rgba(255,255,255,0.04)',
                      background: isMe ? 'rgba(0,245,255,0.04)' : idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
                    }}
                  >
                    <span style={{ fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: entry.rank <= 3 ? '1.2rem' : '0.9rem', color: rankColor }}>
                      {entry.rank <= 3 ? RANK_EMOJI[entry.rank] : `#${entry.rank}`}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 30, height: 30, borderRadius: '50%', background: `linear-gradient(135deg, ${rankColor}, #0080FF)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem', fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                        {entry.username[0].toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontFamily: '"DM Sans",sans-serif', fontWeight: 600, fontSize: '0.9rem', color: isMe ? '#00F5FF' : '#fff' }}>
                          {entry.username} {isMe && <span style={{ fontSize: '0.72rem', color: '#00F5FF', opacity: 0.7 }}>(you)</span>}
                        </div>
                        <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.7rem', color: 'rgba(255,255,255,0.3)' }}>Lv. {entry.level}</div>
                      </div>
                    </div>
                    <span style={{ fontFamily: '"DM Mono",monospace', fontWeight: 700, fontSize: '0.95rem', color: entry.solved > 0 ? '#00FF88' : 'rgba(255,255,255,0.3)' }}>
                      {entry.solved}/{entry.total}
                    </span>
                    <span style={{ fontFamily: '"DM Mono",monospace', fontSize: '0.82rem', color: 'rgba(255,255,255,0.5)' }}>
                      {formatTime(entry.penalty)}
                    </span>
                    <div style={{ width: '80%', height: 6, background: 'rgba(255,255,255,0.08)', borderRadius: 3, overflow: 'hidden' }}>
                      <motion.div
                        animate={{ width: `${progressPct}%` }}
                        style={{ height: '100%', background: progressPct === 100 ? '#00FF88' : 'linear-gradient(90deg,#00F5FF,#8B5CF6)', borderRadius: 3 }}
                      />
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>

            {standings.length === 0 && (
              <div style={{ textAlign: 'center', padding: '48px 0', fontFamily: '"DM Sans",sans-serif', color: 'rgba(255,255,255,0.25)', fontSize: '0.9rem' }}>
                No participants yet
              </div>
            )}
          </div>

          {/* Back to dashboard */}
          {isEnded && (
            <div style={{ textAlign: 'center', marginTop: 32 }}>
              <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                onClick={() => navigate('/dashboard')}
                style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: '12px 28px', color: 'rgba(255,255,255,0.7)', fontFamily: '"DM Sans",sans-serif', fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer' }}>
                ← Back to Dashboard
              </motion.button>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
