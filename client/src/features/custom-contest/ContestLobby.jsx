import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import DashboardNavbar from '@components/layout/DashboardNavbar'
import Sidebar from '@components/layout/Sidebar'
import { customContestApi } from './customContestApi'
import useAuthStore from '@store/authStore'

function formatTime(secs) {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function copyToClipboard(text) {
  navigator.clipboard?.writeText(text).catch(() => {})
}

function StatusBadge({ status }) {
  if (status === 'waiting') return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: 'rgba(255,184,0,0.08)', border: '1px solid rgba(255,184,0,0.25)', borderRadius: 8, padding: '4px 12px', marginBottom: 8 }}>
      <motion.div animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.5, repeat: Infinity }}
        style={{ width: 6, height: 6, borderRadius: '50%', background: '#FFB800' }} />
      <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.75rem', fontWeight: 700, color: '#FFB800', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Waiting to Start</span>
    </div>
  )
  if (status === 'active') return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: 'rgba(0,255,136,0.08)', border: '1px solid rgba(0,255,136,0.2)', borderRadius: 8, padding: '4px 12px', marginBottom: 8 }}>
      <motion.div animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.2, repeat: Infinity }}
        style={{ width: 6, height: 6, borderRadius: '50%', background: '#00FF88' }} />
      <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.75rem', fontWeight: 700, color: '#00FF88', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Live</span>
    </div>
  )
  return null
}

export default function ContestLobby() {
  const { id } = useParams()
  const navigate = useNavigate()
  const user = useAuthStore(s => s.user)

  const [contest, setContest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [activating, setActivating] = useState(false)
  const [ending, setEnding] = useState(false)
  const [activateError, setActivateError] = useState('')

  const fetchContest = useCallback(async () => {
    try {
      const res = await customContestApi.get(id)
      const data = res.data.data
      if (data.status === 'ended') {
        navigate(`/custom-contest/standings/${id}`)
        return
      }
      setContest(data)
      // Participants auto-redirect once contest goes active
      const uid = user?._id?.toString()
      const isCreator = data.createdBy?._id?.toString() === uid || data.createdBy?.toString() === uid
      if (!isCreator && data.status === 'active') {
        navigate(`/custom-contest/play/${id}`)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load contest')
    } finally {
      setLoading(false)
    }
  }, [id, navigate, user?._id])

  useEffect(() => {
    fetchContest()
    const interval = setInterval(fetchContest, 3000)
    return () => clearInterval(interval)
  }, [fetchContest])

  const handleApprove = async (userId, approve) => {
    try {
      await customContestApi.approve(id, userId, approve)
      fetchContest()
    } catch (err) {
      console.error('Approve error', err)
    }
  }

  const handleActivate = async () => {
    setActivateError('')
    setActivating(true)
    try {
      await customContestApi.activate(id)
      navigate(`/custom-contest/standings/${id}`)
    } catch (err) {
      setActivateError(err.response?.data?.message || 'Failed to start contest')
    } finally {
      setActivating(false)
    }
  }

  const handleEnd = async () => {
    if (!window.confirm('Are you sure you want to end this contest?')) return
    setEnding(true)
    try {
      await customContestApi.end(id)
      navigate(`/custom-contest/standings/${id}`)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to end contest')
    } finally {
      setEnding(false)
    }
  }

  const handleCopyCode = () => {
    if (!contest?.joinCode) return
    const link = `${window.location.origin}/custom-contest/join/${contest.joinCode}`
    copyToClipboard(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0F0F14', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: 'rgba(255,255,255,0.4)', fontFamily: '"DM Sans",sans-serif' }}>Loading lobby…</div>
    </div>
  )
  if (error) return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0F0F14', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#FF6B6B', fontFamily: '"DM Sans",sans-serif' }}>{error}</div>
    </div>
  )

  const uid = user?._id?.toString()
  const isCreator = contest?.createdBy?._id?.toString() === uid || contest?.createdBy?.toString() === uid
  const isWaiting = contest?.status === 'waiting'
  const isActive  = contest?.status === 'active'
  const joinLink  = contest ? `${window.location.origin}/custom-contest/join/${contest.joinCode}` : ''
  const participantCount = contest?.participants?.length || 0

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'linear-gradient(135deg,#0F0F14 0%,#12121A 60%,#1A1A24 100%)' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <DashboardNavbar />
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          style={{ flex: 1, overflowY: 'auto', padding: '32px 28px' }}>

          {/* Header */}
          <div style={{ marginBottom: 28, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div>
              {contest && <StatusBadge status={contest.status} />}
              <h1 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: '1.8rem', color: '#fff', margin: 0 }}>
                {contest?.title}
              </h1>
              <p style={{ fontFamily: '"DM Sans",sans-serif', color: 'rgba(255,255,255,0.4)', marginTop: 6, fontSize: '0.88rem' }}>
                {contest?.problemIds?.length} problems · {formatTime(contest?.duration || 0)}
              </p>
            </div>

            {isCreator && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                {/* END button — only when active */}
                {isActive && (
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                    onClick={handleEnd} disabled={ending}
                    style={{ background: 'rgba(255,80,80,0.1)', border: '1px solid rgba(255,80,80,0.25)', borderRadius: 10, padding: '10px 20px', color: '#FF6B6B', fontFamily: '"DM Sans",sans-serif', fontWeight: 700, fontSize: '0.88rem', cursor: ending ? 'not-allowed' : 'pointer' }}>
                    {ending ? 'Ending…' : '⏹ End Contest'}
                  </motion.button>
                )}

                {/* START CONTEST — only when waiting */}
                {isWaiting && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                    {activateError && (
                      <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.78rem', color: '#FF6B6B' }}>{activateError}</div>
                    )}
                    <motion.button
                      whileHover={!activating && participantCount > 0 ? { scale: 1.03, boxShadow: '0 0 28px rgba(0,245,255,0.3)' } : {}}
                      whileTap={!activating && participantCount > 0 ? { scale: 0.97 } : {}}
                      onClick={handleActivate}
                      disabled={activating || participantCount === 0}
                      style={{
                        background: participantCount === 0 ? 'rgba(255,255,255,0.06)' : activating ? 'rgba(0,245,255,0.1)' : 'linear-gradient(135deg,#00F5FF,#0080FF)',
                        border: participantCount === 0 ? '1px solid rgba(255,255,255,0.1)' : 'none',
                        borderRadius: 12, padding: '13px 32px',
                        color: participantCount === 0 ? 'rgba(255,255,255,0.3)' : activating ? 'rgba(0,245,255,0.5)' : '#0F0F14',
                        fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: '1rem',
                        cursor: activating || participantCount === 0 ? 'not-allowed' : 'pointer',
                        transition: 'all 0.2s',
                      }}>
                      {activating ? '⏳ Starting…' : '▶ Start Contest'}
                    </motion.button>
                    {participantCount === 0 && (
                      <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.72rem', color: 'rgba(255,255,255,0.3)' }}>
                        Approve at least 1 participant first
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, alignItems: 'start' }}>
            {/* Join code card */}
            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: '24px 22px' }}>
              <h2 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 700, fontSize: '1rem', color: '#fff', marginBottom: 16, marginTop: 0 }}>🔗 Join Link</h2>
              <div style={{ background: 'rgba(0,245,255,0.05)', border: '1px solid rgba(0,245,255,0.15)', borderRadius: 12, padding: '16px 18px', marginBottom: 14 }}>
                <div style={{ fontFamily: '"DM Mono",monospace', fontSize: '2rem', fontWeight: 700, color: '#00F5FF', letterSpacing: '0.1em', textAlign: 'center', marginBottom: 6 }}>
                  {contest?.joinCode}
                </div>
                <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.72rem', color: 'rgba(255,255,255,0.3)', textAlign: 'center', wordBreak: 'break-all' }}>
                  {joinLink}
                </div>
              </div>
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={handleCopyCode}
                style={{ width: '100%', padding: '11px 0', background: copied ? 'rgba(0,255,136,0.1)' : 'rgba(0,245,255,0.08)', border: `1px solid ${copied ? 'rgba(0,255,136,0.3)' : 'rgba(0,245,255,0.2)'}`, borderRadius: 10, color: copied ? '#00FF88' : '#00F5FF', fontFamily: '"DM Sans",sans-serif', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer', transition: 'all 0.2s' }}>
                {copied ? '✓ Copied!' : '📋 Copy Join Link'}
              </motion.button>

              <div style={{ marginTop: 20 }}>
                <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)', marginBottom: 10 }}>
                  Approved participants ({participantCount})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {(contest?.participants || []).map(p => (
                    <div key={p._id || p} style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'rgba(0,255,136,0.04)', border: '1px solid rgba(0,255,136,0.1)', borderRadius: 8, padding: '8px 12px' }}>
                      <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg,#00FF88,#0080FF)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                        {(p.username || '?')[0].toUpperCase()}
                      </div>
                      <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.85rem', color: '#fff', fontWeight: 600 }}>{p.username || p}</span>
                      <span style={{ marginLeft: 'auto', fontSize: '0.7rem', color: '#00FF88' }}>✓ Ready</span>
                    </div>
                  ))}
                  {participantCount === 0 && (
                    <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.82rem', color: 'rgba(255,255,255,0.25)', textAlign: 'center', padding: '12px 0' }}>No participants yet</div>
                  )}
                </div>
              </div>
            </div>

            {/* Right panel */}
            {isCreator ? (
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: '24px 22px' }}>
                <h2 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 700, fontSize: '1rem', color: '#fff', marginBottom: 16, marginTop: 0 }}>
                  🙋 Join Requests
                  {(contest?.pendingRequests?.length > 0) && (
                    <span style={{ marginLeft: 8, background: '#FFB800', color: '#0F0F14', borderRadius: 20, padding: '2px 8px', fontSize: '0.72rem', fontWeight: 800 }}>
                      {contest.pendingRequests.length}
                    </span>
                  )}
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <AnimatePresence>
                    {(contest?.pendingRequests || []).map(p => (
                      <motion.div key={p._id || p} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                        style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'rgba(255,184,0,0.04)', border: '1px solid rgba(255,184,0,0.12)', borderRadius: 10, padding: '10px 14px' }}>
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg,#FFB800,#FF6B35)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.78rem', fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                          {(p.username || '?')[0].toUpperCase()}
                        </div>
                        <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.88rem', color: '#fff', fontWeight: 600, flex: 1 }}>{p.username || p}</span>
                        <div style={{ display: 'flex', gap: 7 }}>
                          <button onClick={() => handleApprove(p._id || p, true)}
                            style={{ background: 'rgba(0,255,136,0.1)', border: '1px solid rgba(0,255,136,0.25)', borderRadius: 7, padding: '5px 14px', color: '#00FF88', fontFamily: '"DM Sans",sans-serif', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>✓ Approve</button>
                          <button onClick={() => handleApprove(p._id || p, false)}
                            style={{ background: 'rgba(255,80,80,0.08)', border: '1px solid rgba(255,80,80,0.2)', borderRadius: 7, padding: '5px 12px', color: '#FF6B6B', fontFamily: '"DM Sans",sans-serif', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>✕</button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {(contest?.pendingRequests?.length || 0) === 0 && (
                    <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.82rem', color: 'rgba(255,255,255,0.25)', textAlign: 'center', padding: '24px 0' }}>No pending requests</div>
                  )}
                </div>

                {isWaiting && participantCount > 0 && (
                  <div style={{ marginTop: 20, background: 'rgba(0,245,255,0.04)', border: '1px solid rgba(0,245,255,0.12)', borderRadius: 10, padding: '12px 16px' }}>
                    <p style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.82rem', color: 'rgba(0,245,255,0.7)', margin: 0, lineHeight: 1.55 }}>
                      ✅ {participantCount} participant{participantCount > 1 ? 's' : ''} ready. Click <strong>▶ Start Contest</strong> above when everyone is in.
                    </p>
                  </div>
                )}

                {isActive && (
                  <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <button onClick={() => navigate(`/custom-contest/standings/${id}`)}
                      style={{ width: '100%', background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: 10, padding: '11px 0', color: '#8B5CF6', fontFamily: '"DM Sans",sans-serif', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer' }}>
                      📊 View Live Standings
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* PARTICIPANT panel */
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: '24px 22px' }}>
                <h2 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 700, fontSize: '1rem', color: '#fff', marginBottom: 16, marginTop: 0 }}>Your Status</h2>
                {isWaiting && (
                  <div style={{ textAlign: 'center', padding: '28px 0' }}>
                    <motion.div animate={{ rotate: [0, 10, -10, 10, 0] }} transition={{ duration: 2, repeat: Infinity, repeatDelay: 1 }}
                      style={{ fontSize: '2.8rem', marginBottom: 16, display: 'inline-block' }}>⏳</motion.div>
                    <h3 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 700, fontSize: '1.1rem', color: '#FFB800', marginBottom: 8, marginTop: 0 }}>
                      Waiting for host to start…
                    </h3>
                    <p style={{ fontFamily: '"DM Sans",sans-serif', color: 'rgba(255,255,255,0.4)', fontSize: '0.86rem', lineHeight: 1.6, margin: 0 }}>
                      You're approved and ready.<br />The contest will begin when the host clicks Start.
                    </p>
                    <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                      {[0, 1, 2].map(i => (
                        <motion.div key={i} animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.4 }}
                          style={{ width: 7, height: 7, borderRadius: '50%', background: '#FFB800' }} />
                      ))}
                    </div>
                  </div>
                )}
                {isActive && (
                  <div style={{ textAlign: 'center', padding: '20px 0' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🚀</div>
                    <h3 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 700, fontSize: '1.1rem', color: '#00FF88', marginBottom: 8, marginTop: 0 }}>Contest has started!</h3>
                    <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                      onClick={() => navigate(`/custom-contest/play/${id}`)}
                      style={{ marginTop: 10, padding: '13px 32px', background: 'linear-gradient(135deg,#00F5FF,#0080FF)', border: 'none', borderRadius: 12, color: '#0F0F14', fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: '1rem', cursor: 'pointer' }}>
                      🎮 Enter Contest
                    </motion.button>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
