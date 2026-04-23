import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import DashboardNavbar from '@components/layout/DashboardNavbar'
import Sidebar from '@components/layout/Sidebar'
import { customContestApi } from './customContestApi'
import { PROBLEMS } from '@/data/problemsData'
import useAuthStore from '@store/authStore'

function formatTime(secs) {
  if (secs <= 0) return '0:00'
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

const DIFF_COLOR = { easy: '#00FF88', medium: '#FFB800', hard: '#FF6B6B' }

export default function ContestScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const user = useAuthStore(s => s.user)

  const [contest, setContest] = useState(null)
  const [problems, setProblems] = useState([])
  const [selectedProblemIdx, setSelectedProblemIdx] = useState(0)
  const [submissions, setSubmissions] = useState({}) // problemId → { selectedIndex, isCorrect }
  const [selectedAnswer, setSelectedAnswer] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null) // { correct, message }
  const [timeLeft, setTimeLeft] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const startTimeRef = useRef(null)

  // Load contest + my submissions
  useEffect(() => {
    const init = async () => {
      try {
        const [contestRes, subsRes] = await Promise.all([
          customContestApi.get(id),
          customContestApi.mySubmissions(id),
        ])
        const c = contestRes.data.data
        if (c.status === 'ended') {
          navigate(`/custom-contest/standings/${id}`)
          return
        }
        setContest(c)
        startTimeRef.current = new Date(c.startTime).getTime()

        // Hydrate problems from the local bank
        const myProblems = PROBLEMS.filter(p => c.problemIds.includes(String(p.id)))
        setProblems(myProblems)

        // Map existing submissions
        const subsMap = {}
        for (const sub of subsRes.data.data || []) {
          subsMap[sub.problemId] = { selectedIndex: sub.selectedIndex, isCorrect: sub.isCorrect }
        }
        setSubmissions(subsMap)

        // Set timer
        const endMs = new Date(c.endTime).getTime()
        const remaining = Math.max(0, Math.round((endMs - Date.now()) / 1000))
        setTimeLeft(remaining)
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load contest')
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [id, navigate])

  // Countdown timer
  useEffect(() => {
    if (timeLeft === null) return
    if (timeLeft <= 0) {
      navigate(`/custom-contest/standings/${id}`)
      return
    }
    const tick = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(tick)
          navigate(`/custom-contest/standings/${id}`)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(tick)
  }, [timeLeft === null]) // only run once after load

  const currentProblem = problems[selectedProblemIdx]
  const alreadySubmitted = currentProblem ? !!submissions[String(currentProblem.id)] : false

  const handleSubmit = async () => {
    if (selectedAnswer === null || !currentProblem || alreadySubmitted) return
    setSubmitting(true)
    const elapsed = startTimeRef.current ? Math.round((Date.now() - startTimeRef.current) / 1000) : 0
    try {
      const res = await customContestApi.submit(id, {
        problemId: String(currentProblem.id),
        selectedIndex: selectedAnswer,
        correctIndex: currentProblem.correct,
        timeTaken: elapsed,
      })
      const { isCorrect } = res.data.data
      setSubmissions(prev => ({ ...prev, [String(currentProblem.id)]: { selectedIndex: selectedAnswer, isCorrect } }))
      setFeedback({ correct: isCorrect, message: isCorrect ? 'Correct! 🎉' : `Wrong — correct: ${currentProblem.options[currentProblem.correct]}` })
      setTimeout(() => setFeedback(null), 2500)
    } catch (err) {
      const msg = err.response?.data?.message || 'Submission failed'
      setFeedback({ correct: false, message: msg })
      setTimeout(() => setFeedback(null), 2500)
    } finally {
      setSubmitting(false)
      setSelectedAnswer(null)
    }
  }

  const solved = Object.values(submissions).filter(s => s.isCorrect).length
  const attempted = Object.keys(submissions).length

  const timerColor = timeLeft !== null
    ? timeLeft < 60 ? '#FF6B6B' : timeLeft < 300 ? '#FFB800' : '#00F5FF'
    : '#00F5FF'

  if (loading) return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0F0F14', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: 'rgba(255,255,255,0.4)', fontFamily: '"DM Sans",sans-serif' }}>Loading contest…</div>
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
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {/* Problem list sidebar */}
          <div style={{ width: 220, borderRight: '1px solid rgba(255,255,255,0.06)', overflowY: 'auto', padding: '16px 12px', flexShrink: 0 }}>
            {/* Timer */}
            <div style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${timerColor}30`, borderRadius: 12, padding: '12px 14px', marginBottom: 16, textAlign: 'center' }}>
              <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.68rem', color: 'rgba(255,255,255,0.4)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Time Left</div>
              <div style={{ fontFamily: '"DM Mono",monospace', fontSize: '1.6rem', fontWeight: 700, color: timerColor }}>
                {formatTime(timeLeft || 0)}
              </div>
            </div>

            {/* Stats */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
              <div style={{ flex: 1, background: 'rgba(0,255,136,0.05)', border: '1px solid rgba(0,255,136,0.12)', borderRadius: 8, padding: '8px 6px', textAlign: 'center' }}>
                <div style={{ fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: '1.1rem', color: '#00FF88' }}>{solved}</div>
                <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.65rem', color: 'rgba(255,255,255,0.35)' }}>Solved</div>
              </div>
              <div style={{ flex: 1, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8, padding: '8px 6px', textAlign: 'center' }}>
                <div style={{ fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: '1.1rem', color: '#fff' }}>{problems.length}</div>
                <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.65rem', color: 'rgba(255,255,255,0.35)' }}>Total</div>
              </div>
            </div>

            {/* Problem buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {problems.map((p, idx) => {
                const sub = submissions[String(p.id)]
                const isActive = idx === selectedProblemIdx
                const dotColor = sub ? (sub.isCorrect ? '#00FF88' : '#FF6B6B') : 'rgba(255,255,255,0.2)'
                return (
                  <button key={p.id} onClick={() => { setSelectedProblemIdx(idx); setSelectedAnswer(null); setFeedback(null) }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left',
                      background: isActive ? 'rgba(0,245,255,0.08)' : 'rgba(255,255,255,0.02)',
                      border: `1px solid ${isActive ? 'rgba(0,245,255,0.25)' : 'rgba(255,255,255,0.05)'}`,
                      borderRadius: 8, padding: '9px 10px', cursor: 'pointer', transition: 'all 0.15s',
                    }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: dotColor, flexShrink: 0 }} />
                    <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.8rem', color: isActive ? '#00F5FF' : '#fff', fontWeight: isActive ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {idx + 1}. {p.title}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Standings link */}
            <div style={{ marginTop: 16 }}>
              <button onClick={() => navigate(`/custom-contest/standings/${id}`)}
                style={{ width: '100%', background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: 8, padding: '9px 0', color: '#8B5CF6', fontFamily: '"DM Sans",sans-serif', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                📊 Standings
              </button>
            </div>
          </div>

          {/* Main content */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '28px 32px' }}>
            {currentProblem ? (
              <AnimatePresence mode="wait">
                <motion.div key={currentProblem.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  {/* Problem header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                    <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.75rem', color: 'rgba(255,255,255,0.35)' }}>
                      {selectedProblemIdx + 1} / {problems.length}
                    </span>
                    <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.72rem', fontWeight: 700, color: DIFF_COLOR[currentProblem.difficulty], background: `${DIFF_COLOR[currentProblem.difficulty]}15`, border: `1px solid ${DIFF_COLOR[currentProblem.difficulty]}30`, borderRadius: 4, padding: '2px 8px', textTransform: 'capitalize' }}>
                      {currentProblem.difficulty}
                    </span>
                    <span style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.72rem', color: 'rgba(255,255,255,0.3)', marginLeft: 'auto' }}>
                      {currentProblem.subject.replace(/-/g, ' ')}
                    </span>
                  </div>

                  <h2 style={{ fontFamily: '"Syne",sans-serif', fontWeight: 700, fontSize: '1.25rem', color: '#fff', lineHeight: 1.45, marginBottom: 28, marginTop: 0 }}>
                    {currentProblem.question}
                  </h2>

                  {/* Options */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
                    {currentProblem.options.map((opt, idx) => {
                      const sub = submissions[String(currentProblem.id)]
                      let bg = 'rgba(255,255,255,0.03)'
                      let border = 'rgba(255,255,255,0.08)'
                      let color = '#fff'

                      if (sub) {
                        if (idx === currentProblem.correct) { bg = 'rgba(0,255,136,0.08)'; border = 'rgba(0,255,136,0.3)'; color = '#00FF88' }
                        else if (idx === sub.selectedIndex && !sub.isCorrect) { bg = 'rgba(255,80,80,0.08)'; border = 'rgba(255,80,80,0.3)'; color = '#FF6B6B' }
                      } else if (selectedAnswer === idx) {
                        bg = 'rgba(0,245,255,0.08)'; border = 'rgba(0,245,255,0.35)'; color = '#00F5FF'
                      }

                      return (
                        <motion.button key={idx} whileHover={!sub && !alreadySubmitted ? { x: 4 } : {}}
                          onClick={() => { if (!sub) setSelectedAnswer(idx) }}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 14, width: '100%', textAlign: 'left',
                            background: bg, border: `1px solid ${border}`, borderRadius: 12,
                            padding: '14px 18px', color, fontFamily: '"DM Sans",sans-serif',
                            fontSize: '0.9rem', fontWeight: 500, cursor: sub ? 'default' : 'pointer',
                            transition: 'all 0.15s',
                          }}>
                          <span style={{ width: 24, height: 24, borderRadius: '50%', border: `2px solid ${border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, flexShrink: 0, color: color }}>
                            {String.fromCharCode(65 + idx)}
                          </span>
                          {opt}
                        </motion.button>
                      )
                    })}
                  </div>

                  {/* Feedback banner */}
                  <AnimatePresence>
                    {feedback && (
                      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        style={{
                          background: feedback.correct ? 'rgba(0,255,136,0.08)' : 'rgba(255,80,80,0.08)',
                          border: `1px solid ${feedback.correct ? 'rgba(0,255,136,0.25)' : 'rgba(255,80,80,0.25)'}`,
                          borderRadius: 10, padding: '12px 18px', marginBottom: 16,
                          fontFamily: '"DM Sans",sans-serif', fontSize: '0.9rem', fontWeight: 600,
                          color: feedback.correct ? '#00FF88' : '#FF6B6B',
                        }}>
                        {feedback.message}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Already submitted explanation */}
                  {alreadySubmitted && currentProblem.explanation && (
                    <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, padding: '14px 18px', marginBottom: 20 }}>
                      <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.78rem', color: 'rgba(255,255,255,0.4)', marginBottom: 4 }}>💡 Explanation</div>
                      <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.88rem', color: 'rgba(255,255,255,0.7)', lineHeight: 1.6 }}>{currentProblem.explanation}</div>
                    </div>
                  )}

                  {/* Submit button */}
                  {!alreadySubmitted && (
                    <motion.button whileHover={selectedAnswer !== null ? { scale: 1.02 } : {}} whileTap={selectedAnswer !== null ? { scale: 0.97 } : {}}
                      onClick={handleSubmit}
                      disabled={selectedAnswer === null || submitting}
                      style={{
                        padding: '13px 32px',
                        background: selectedAnswer !== null ? 'linear-gradient(135deg,#00F5FF,#0080FF)' : 'rgba(255,255,255,0.06)',
                        border: 'none', borderRadius: 12,
                        color: selectedAnswer !== null ? '#0F0F14' : 'rgba(255,255,255,0.3)',
                        fontFamily: '"Syne",sans-serif', fontWeight: 800, fontSize: '0.95rem',
                        cursor: selectedAnswer === null || submitting ? 'not-allowed' : 'pointer', transition: 'all 0.2s',
                      }}>
                      {submitting ? 'Submitting…' : '✓ Submit Answer'}
                    </motion.button>
                  )}

                  {alreadySubmitted && (
                    <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: '0.85rem', color: 'rgba(255,255,255,0.35)', display: 'flex', alignItems: 'center', gap: 8 }}>
                      {submissions[String(currentProblem.id)]?.isCorrect
                        ? <><span style={{ color: '#00FF88' }}>✓</span> Solved correctly</>
                        : <><span style={{ color: '#FF6B6B' }}>✗</span> Submitted (incorrect)</>}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60%', color: 'rgba(255,255,255,0.3)', fontFamily: '"DM Sans",sans-serif' }}>
                No problems loaded
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
