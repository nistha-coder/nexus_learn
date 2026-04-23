import { useState, useEffect } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import DashboardNavbar from '@components/layout/DashboardNavbar'
import Sidebar from '@components/layout/Sidebar'
import { customContestApi } from './customContestApi'
import useAuthStore from '@store/authStore'

export default function JoinContest() {
  const { code: codeParam } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)

  const [code, setCode] = useState(codeParam || '')
  const [status, setStatus] = useState(null) // null | 'pending' | 'approved' | 'rejected' | 'error'
  const [message, setMessage] = useState('')
  const [contestId, setContestId] = useState(null)
  const [loading, setLoading] = useState(false)

  // If not authenticated, redirect to login with return path
  useEffect(() => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`, { replace: true })
    }
  }, [isAuthenticated, navigate, location.pathname])

  // Auto-submit if code is in URL
  useEffect(() => {
    if (codeParam && isAuthenticated) {
      handleJoin(codeParam)
    }
  }, [codeParam, isAuthenticated])

  const handleJoin = async (joinCode) => {
    const trimmed = (joinCode || code).trim().toUpperCase()
    if (!trimmed) return setMessage('Enter a join code')
    setLoading(true)
    setStatus(null)
    setMessage('')
    try {
      const res = await customContestApi.join(trimmed)
      const { status: st, data } = res.data
      if (st === 'approved') {
        setStatus('approved')
        setContestId(data?._id)
        // Route to lobby — participant waits there until host starts
        setTimeout(() => navigate(`/custom-contest/lobby/${data._id}`), 1500)
      } else if (st === 'pending') {
        setStatus('pending')
        setMessage('Your join request has been sent! Waiting for creator approval…')
        // Start polling for approval
        pollForApproval(trimmed)
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to join contest'
      if (msg.includes('rejected')) {
        setStatus('rejected')
      } else {
        setStatus('error')
      }
      setMessage(msg)
    } finally {
      setLoading(false)
    }
  }

  const pollForApproval = (joinCode) => {
    let attempts = 0
    const interval = setInterval(async () => {
      attempts++
      if (attempts > 60) { clearInterval(interval); return } // stop after ~3 minutes
      try {
        const res = await customContestApi.join(joinCode)
        if (res.data.status === 'approved' && res.data.data) {
          clearInterval(interval)
          setStatus('approved')
          setContestId(res.data.data._id)
          setTimeout(() => navigate(`/custom-contest/lobby/${res.data.data._id}`), 1200)
        }
      } catch (_) {}
    }, 3000)
    return () => clearInterval(interval)
  }

  if (!isAuthenticated) return null

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'linear-gradient(135deg,#0F0F14 0%,#12121A 60%,#1A1A24 100%)' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <DashboardNavbar />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20, padding: '40px 36px', width: '100%', maxWidth: 440 }}
          >
            {status === 'approved' ? (
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '3rem', marginBottom: 16 }}>✅</div>
                <h2 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: '1.4rem', color: '#00FF88', marginBottom: 8, marginTop: 0 }}>You're In!</h2>
                <p style={{ fontFamily: '"DM Sans",sans-serif', color: 'rgba(255,255,255,0.5)', fontSize: '0.9rem' }}>Redirecting to the contest…</p>
              </div>
            ) : status === 'pending' ? (
              <div style={{ textAlign: 'center' }}>
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                  style={{ fontSize: '2.5rem', marginBottom: 16, display: 'inline-block' }}
                >⏳</motion.div>
                <h2 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: '1.3rem', color: '#FFB800', marginBottom: 8, marginTop: 0 }}>Request Sent</h2>
                <p style={{ fontFamily: '"DM Sans",sans-serif', color: 'rgba(255,255,255,0.5)', fontSize: '0.88rem', lineHeight: 1.6 }}>{message}</p>
                <p style={{ fontFamily: '"DM Sans",sans-serif', color: 'rgba(255,255,255,0.3)', fontSize: '0.78rem', marginTop: 12 }}>This page will auto-update when approved.</p>
              </div>
            ) : status === 'rejected' ? (
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: 16 }}>❌</div>
                <h2 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: '1.3rem', color: '#FF6B6B', marginBottom: 8, marginTop: 0 }}>Request Rejected</h2>
                <p style={{ fontFamily: '"DM Sans",sans-serif', color: 'rgba(255,255,255,0.5)', fontSize: '0.88rem' }}>The host declined your request.</p>
              </div>
            ) : (
              <>
                <div style={{ textAlign: 'center', marginBottom: 28 }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🏆</div>
                  <h2 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: '1.5rem', color: '#fff', marginBottom: 8, marginTop: 0 }}>Join a Contest</h2>
                  <p style={{ fontFamily: '"DM Sans",sans-serif', color: 'rgba(255,255,255,0.4)', fontSize: '0.88rem' }}>Enter the 8-character code shared by the host</p>
                </div>

                <input
                  value={code}
                  onChange={e => setCode(e.target.value.toUpperCase())}
                  onKeyDown={e => e.key === 'Enter' && handleJoin()}
                  placeholder="e.g. A3F9D2B1"
                  maxLength={8}
                  style={{
                    width: '100%', boxSizing: 'border-box',
                    background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: 12, padding: '14px 18px',
                    color: '#fff', fontFamily: '"DM Mono",monospace', fontSize: '1.4rem',
                    fontWeight: 700, letterSpacing: '0.2em', textAlign: 'center',
                    outline: 'none', marginBottom: 14,
                  }}
                />

                {status === 'error' && (
                  <div style={{ background: 'rgba(255,80,80,0.08)', border: '1px solid rgba(255,80,80,0.2)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, fontFamily: '"DM Sans",sans-serif', fontSize: '0.83rem', color: '#FF6B6B', textAlign: 'center' }}>
                    {message}
                  </div>
                )}

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleJoin()}
                  disabled={loading || !code.trim()}
                  style={{
                    width: '100%', padding: '13px 0',
                    background: loading || !code.trim() ? 'rgba(0,245,255,0.08)' : 'linear-gradient(135deg,#00F5FF,#0080FF)',
                    border: 'none', borderRadius: 12,
                    color: loading || !code.trim() ? 'rgba(0,245,255,0.4)' : '#0F0F14',
                    fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: '0.95rem',
                    cursor: loading || !code.trim() ? 'not-allowed' : 'pointer', transition: 'all 0.2s',
                  }}
                >
                  {loading ? 'Joining…' : '🚀 Join Contest'}
                </motion.button>
              </>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  )
}
