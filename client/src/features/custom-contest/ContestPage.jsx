import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import DashboardNavbar from '@components/layout/DashboardNavbar'
import Sidebar from '@components/layout/Sidebar'
import { customContestApi } from './customContestApi'
import useAuthStore from '@store/authStore'

function StatusBadge({ status }) {
  const cfg = {
    draft:  { label: 'Draft',  color: 'rgba(255,255,255,0.4)',  bg: 'rgba(255,255,255,0.05)', border: 'rgba(255,255,255,0.1)' },
    active: { label: 'Live',   color: '#00FF88',                bg: 'rgba(0,255,136,0.08)',   border: 'rgba(0,255,136,0.2)' },
    ended:  { label: 'Ended',  color: 'rgba(255,255,255,0.3)',  bg: 'rgba(255,255,255,0.03)', border: 'rgba(255,255,255,0.07)' },
  }[status] || {}
  return (
    <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.7rem', fontWeight: 700, color: cfg.color, background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 6, padding: '2px 9px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
      {status === 'active' && (
        <motion.span animate={{ opacity: [1, 0.4, 1] }} transition={{ duration: 1.2, repeat: Infinity }} style={{ display: 'inline-block', width: 5, height: 5, borderRadius: '50%', background: '#00FF88', marginRight: 5, verticalAlign: 'middle' }} />
      )}
      {cfg.label}
    </span>
  )
}

export default function ContestPage() {
  const navigate = useNavigate()
  const user = useAuthStore(s => s.user)
  const [contests, setContests] = useState([])
  const [loading, setLoading] = useState(true)
  const [joinCode, setJoinCode] = useState('')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  useEffect(() => {
    customContestApi.myContests()
      .then(res => setContests(res.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleJoin = () => {
    const trimmed = joinCode.trim().toUpperCase()
    if (!trimmed) return
    navigate(`/custom-contest/join/${trimmed}`)
  }

  const goToContest = (contest) => {
    const isCreator = contest.createdBy?._id === user?._id || contest.createdBy === user?._id
    if (contest.status === 'ended') return navigate(`/custom-contest/standings/${contest._id}`)
    if (contest.status === 'active' && isCreator) return navigate(`/custom-contest/lobby/${contest._id}`)
    if (contest.status === 'active') return navigate(`/custom-contest/play/${contest._id}`)
  }

  return (
    <div style={{ height: '100vh', overflow: 'hidden',background: 'linear-gradient(135deg,#0F0F14 0%,#12121A 60%,#1A1A24 100%)' }}>
      <Sidebar collapsed={sidebarCollapsed}
  onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      <div style={{  height: '100%', display: 'flex', flexDirection: 'column', marginLeft: sidebarCollapsed ? '64px' : '220px', marginTop: '60px', 
    transition: 'margin 0.3s' }}>
        <DashboardNavbar />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ flex: 1, overflowY: 'auto', padding: '32px 28px' }}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 14 }}>
            <div>
              <h1 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: '1.9rem', color: '#fff', margin: 0 }}>
                🏆 Custom Contests
              </h1>
              <p style={{ fontFamily: '"DM Sans",sans-serif', color: 'rgba(255,255,255,0.4)', marginTop: 6, fontSize: '0.9rem' }}>
                Create private contests or join friends via a code.
              </p>
            </div>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate('/custom-contest/create')}
              style={{
                background: 'linear-gradient(135deg,#00F5FF,#0080FF)',
                border: 'none', borderRadius: 12, padding: '12px 22px',
                color: '#0F0F14', fontFamily: '"Syne",sans-serif', fontWeight: 800,
                fontSize: '0.9rem', cursor: 'pointer',
              }}
            >
              ⚡ Create Contest
            </motion.button>
          </div>

          {/* Join via code */}
          <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: '20px 22px', marginBottom: 28 }}>
            <h2 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 700, fontSize: '0.95rem', color: '#fff', marginBottom: 14, marginTop: 0 }}>Join via Code</h2>
            <div style={{ display: 'flex', gap: 10 }}>
              <input
                value={joinCode}
                onChange={e => setJoinCode(e.target.value.toUpperCase())}
                onKeyDown={e => e.key === 'Enter' && handleJoin()}
                placeholder="Enter 8-character code…"
                maxLength={8}
                style={{ flex: 1, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, padding: '10px 16px', color: '#fff', fontFamily: '"DM Mono",monospace', fontSize: '1rem', letterSpacing: '0.1em', outline: 'none' }}
              />
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={handleJoin}
                style={{ background: 'rgba(0,245,255,0.1)', border: '1px solid rgba(0,245,255,0.2)', borderRadius: 10, padding: '10px 20px', color: '#00F5FF', fontFamily: '"Syne",sans-serif', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer' }}>
                Join →
              </motion.button>
            </div>
          </div>

          {/* My contests */}
          <h2 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 700, fontSize: '1rem', color: 'rgba(255,255,255,0.6)', marginBottom: 14, marginTop: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            My Contests
          </h2>

          {loading ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'rgba(255,255,255,0.3)', fontFamily: '"DM Sans",sans-serif' }}>Loading…</div>
          ) : contests.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 16 }}>🏆</div>
              <p style={{ fontFamily: '"DM Sans",sans-serif', color: 'rgba(255,255,255,0.35)', fontSize: '0.92rem' }}>
                No contests yet. Create one or join via a code!
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 16 }}>
              {contests.map(contest => {
                const isCreator = contest.createdBy?._id === user?._id || contest.createdBy === user?._id
                return (
                  <motion.div key={contest._id} whileHover={{ y: -3 }} onClick={() => goToContest(contest)}
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14, padding: '20px 18px', cursor: 'pointer', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', top: 0, left: '10%', right: '10%', height: 1, background: 'linear-gradient(90deg,transparent,rgba(0,245,255,0.3),transparent)' }} />

                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
                      <StatusBadge status={contest.status} />
                      {isCreator && (
                        <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.7rem', color: 'rgba(255,184,0,0.6)', background: 'rgba(255,184,0,0.08)', border: '1px solid rgba(255,184,0,0.15)', borderRadius: 5, padding: '2px 8px' }}>Host</span>
                      )}
                    </div>

                    <h3 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 700, fontSize: '1rem', color: '#fff', margin: '0 0 6px 0' }}>{contest.title}</h3>
                    <p style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.78rem', color: 'rgba(255,255,255,0.35)', margin: '0 0 14px 0' }}>
                      {contest.problemIds?.length || contest.problemCount || '?'} problems ·{' '}
                      {Math.round((contest.duration || 0) / 60)} min
                    </p>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.75rem', color: 'rgba(255,255,255,0.3)' }}>
                        {contest.participants?.length || 0} participants
                      </span>
                      {contest.status === 'active' && (
                        <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.78rem', color: '#00F5FF', fontWeight: 600 }}>
                          {isCreator ? 'Manage →' : 'Play →'}
                        </span>
                      )}
                      {contest.status === 'ended' && (
                        <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.78rem', color: 'rgba(255,255,255,0.35)', fontWeight: 600 }}>
                          Results →
                        </span>
                      )}
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
