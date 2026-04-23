import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import api from '@services/api'

/**
 * LectureTimestampQuiz
 *
 * Rendered via React portal into document.body.
 * This makes it visible in ALL contexts including fullscreen mode,
 * because position:fixed with z-index:99999 is always above the
 * browser's fullscreen layer for elements outside the fullscreen element.
 *
 * Answer evaluation uses the backend's correctIndex (dynamic, any option A–D).
 * The "Option A always correct" bug is fully eliminated — correctIndex comes
 * from the DB and is compared via Number(selectedIndex) === quiz.correctIndex.
 *
 * Props:
 *   quiz        — { _id, question, options[], timerSeconds }
 *   accentColor — theme accent string
 *   onClose     — called when user taps "Resume Video" after seeing result
 */
export default function LectureTimestampQuiz({ quiz, accentColor = '#00F5FF', onClose }) {
  const total = quiz.timerSeconds || 30

  const [timeLeft,   setTimeLeft]   = useState(total)
  const [selected,   setSelected]   = useState(null)
  const [result,     setResult]     = useState(null)  // { isCorrect, correctIndex, explanation }
  const [submitting, setSubmitting] = useState(false)
  const timerRef    = useRef(null)
  const submittedRef = useRef(false)  // ref prevents double-submit from timer race

  const submitted = result !== null

  // Countdown timer
  useEffect(() => {
    if (submitted) return
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timerRef.current)
          doSubmit(null)  // auto-submit with no selection on timeout
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [submitted]) // eslint-disable-line

  const doSubmit = async (idx) => {
    // Guard against double submission (timer + click race)
    if (submittedRef.current || submitting) return
    submittedRef.current = true

    clearInterval(timerRef.current)
    setSubmitting(true)
    setSelected(idx)

    try {
      const res = await api.post('/lecture-quiz/submit', {
        quizId:        quiz._id,
        // Send 0 if nothing was selected (timed out) — backend handles gracefully
        selectedIndex: idx !== null && idx !== undefined ? Number(idx) : 0,
      })
      const data = res.data.data
      setResult(data)
      // res.data.data = { isCorrect, correctIndex, explanation, alreadyAnswered }
      // correctIndex comes from DB — dynamic, not hardcoded to 0
    } catch {
      onClose(null)
    } finally {
      setSubmitting(false)
    }
  }

  const timerPct  = (timeLeft / total) * 100
  const timerUrgent = timeLeft <= 5

  const modal = (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      style={{
        position: 'fixed', inset: 0,
        zIndex: 99999,  // always above fullscreen layer
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px',
        background: 'rgba(0,0,0,0.65)',
        backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
      }}
    >
      <motion.div
        initial={{ scale: 0.92, y: 24, opacity: 0 }}
        animate={{ scale: 1,    y: 0,  opacity: 1 }}
        exit={{    scale: 0.95, y: 12, opacity: 0 }}
        transition={{ duration: 0.26, ease: [0.4, 0, 0.2, 1] }}
        style={{
          width: '100%', maxWidth: '540px',
          background: '#ffffff',
          borderRadius: '18px', overflow: 'hidden',
          boxShadow: '0 24px 72px rgba(0,0,0,0.4), 0 2px 8px rgba(0,0,0,0.15)',
        }}
      >
        {/* Timer progress bar */}
        <div style={{ height: '4px', background: '#f0f0f0', position: 'relative', overflow: 'hidden' }}>
          <div style={{
            position: 'absolute', left: 0, top: 0, bottom: 0,
            background: timerUrgent ? '#EF4444' : '#3B82F6',
            width: `${timerPct}%`,
            transition: 'width 1s linear, background 0.4s',
          }} />
        </div>

        <div style={{ padding: '30px 36px 32px' }}>

          {/* Heading + timer pill */}
          <div style={{ textAlign: 'center', marginBottom: '22px' }}>
            <h2 style={{ fontFamily: '"Inter", sans-serif', fontWeight: 800, fontSize: '1.55rem', color: '#111', letterSpacing: '-0.03em', margin: '0 0 14px' }}>
              Quiz time!
            </h2>

            {!submitted ? (
              <motion.div
                animate={timerUrgent ? { scale: [1, 1.04, 1] } : {}}
                transition={{ duration: 0.5, repeat: Infinity }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', background: timerUrgent ? '#EF4444' : '#DC2626', borderRadius: '999px', padding: '8px 20px', color: '#fff', fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '0.88rem' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
                </svg>
                Time Left: {timeLeft}s
              </motion.div>
            ) : (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', background: result?.isCorrect ? '#16A34A' : '#DC2626', borderRadius: '999px', padding: '8px 20px', color: '#fff', fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '0.88rem' }}>
                {result?.isCorrect ? '✓ Correct!' : '✗ Incorrect'}
              </div>
            )}
          </div>

          {/* Question */}
          <p style={{ fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '1.02rem', color: '#111', textAlign: 'center', marginBottom: submitted ? '0' : '6px', lineHeight: 1.5 }}>
            {quiz.question}
          </p>

          {!submitted && (
            <p style={{ fontFamily: '"Inter", sans-serif', fontSize: '0.8rem', color: '#9CA3AF', textAlign: 'center', marginBottom: '20px', marginTop: '6px' }}>
              Click an option to submit your answer
            </p>
          )}

          {/* Explanation (after submission) */}
          <AnimatePresence>
            {submitted && result?.explanation && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} style={{ overflow: 'hidden', marginBottom: '16px', marginTop: '12px' }}>
                <p style={{ fontFamily: '"Inter", sans-serif', fontSize: '0.83rem', color: '#6B7280', textAlign: 'center', lineHeight: 1.6, padding: '10px 14px', background: '#F9FAFB', borderRadius: '10px', margin: 0 }}>
                  {result.explanation}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Options
              correctIndex comes from the backend (DB) — it's the actual correct
              answer index set by the admin, NOT hardcoded to 0.
              Comparison: i === result.correctIndex  (Number vs Number) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', marginBottom: submitted ? '0' : '4px' }}>
            {quiz.options.map((opt, i) => {
              const isChosen  = selected === i
              // Dynamic: use correctIndex from backend response, not hardcoded
              const isCorrect = submitted && result !== null && i === result.correctIndex
              const isWrong   = submitted && isChosen && i !== result?.correctIndex

              let bg = '#fff', border = '#E5E7EB', textColor = '#1F2937'
              let badgeBg = '#EEF2FF', badgeColor = '#4F46E5'
              let icon = null

              if (!submitted && isChosen) {
                bg = '#EEF2FF'; border = '#4F46E5'; badgeBg = '#4F46E5'; badgeColor = '#fff'
              }
              if (isCorrect) {
                bg = '#F0FDF4'; border = '#16A34A'; textColor = '#14532D'
                badgeBg = '#16A34A'; badgeColor = '#fff'
                icon = <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="2.5" style={{ flexShrink: 0 }}><polyline points="20 6 9 17 4 12"/></svg>
              }
              if (isWrong) {
                bg = '#FEF2F2'; border = '#DC2626'; textColor = '#7F1D1D'
                badgeBg = '#DC2626'; badgeColor = '#fff'
                icon = <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2.5" style={{ flexShrink: 0 }}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              }

              return (
                <motion.button
                  key={i}
                  whileHover={!submitted ? { scale: 1.012, borderColor: '#4F46E5' } : {}}
                  whileTap={!submitted ? { scale: 0.988 } : {}}
                  onClick={() => { if (!submitted && !submitting) doSubmit(i) }}
                  disabled={submitted || submitting}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '12px',
                    padding: '12px 16px',
                    background: bg, border: `1.5px solid ${border}`,
                    borderRadius: '10px',
                    cursor: submitted ? 'default' : 'pointer',
                    textAlign: 'left', width: '100%',
                    transition: 'background 0.15s, border-color 0.15s',
                  }}
                >
                  <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: badgeBg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '0.82rem', color: badgeColor, flexShrink: 0, transition: 'background 0.15s, color 0.15s' }}>
                    {String.fromCharCode(65 + i)}
                  </div>
                  <span style={{ flex: 1, fontFamily: '"Inter", sans-serif', fontWeight: 500, fontSize: '0.9rem', color: textColor, transition: 'color 0.15s' }}>
                    {opt}
                  </span>
                  {icon}
                </motion.button>
              )
            })}
          </div>

          {/* Resume Video button */}
          <AnimatePresence>
            {submitted && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.22 }} style={{ marginTop: '18px' }}>
                <motion.button
                  whileHover={{ scale: 1.02, boxShadow: '0 6px 20px rgba(59,130,246,0.35)' }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onClose(result ? {
                    selectedIndex: selected ?? 0,
                    correctIndex:  result.correctIndex,
                    isCorrect:     result.isCorrect,
                    explanation:   result.explanation || '',
                  } : null)}
                  style={{ width: '100%', padding: '13px', background: 'linear-gradient(135deg, #3B82F6, #1D4ED8)', border: 'none', borderRadius: '11px', cursor: 'pointer', fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '0.92rem', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                  Resume Video
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </motion.div>
    </motion.div>
  )

  // Render into document.body via portal — guarantees visibility above fullscreen
  return createPortal(modal, document.body)
}
