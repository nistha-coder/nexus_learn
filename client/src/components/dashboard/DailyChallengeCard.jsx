import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '@services/api'
import useGamificationStore from '@store/gamificationStore'

const DIFF_STYLE = {
  easy:   { color: '#00FF88', bg: 'rgba(0,255,136,0.08)',   border: 'rgba(0,255,136,0.25)',  label: 'Easy' },
  medium: { color: '#FFB800', bg: 'rgba(255,184,0,0.08)',   border: 'rgba(255,184,0,0.25)',  label: 'Medium' },
  hard:   { color: '#FF6B6B', bg: 'rgba(255,107,107,0.08)', border: 'rgba(255,107,107,0.25)', label: 'Hard' },
}

function Skeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '4px 0' }}>
      {[70, 95, 55].map((w, i) => (
        <motion.div key={i} animate={{ opacity: [0.4, 0.7, 0.4] }} transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.2 }}
          style={{ height: '14px', width: `${w}%`, background: 'rgba(255,255,255,0.06)', borderRadius: '6px' }} />
      ))}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
        {[0, 1, 2, 3].map(i => (
          <motion.div key={i} animate={{ opacity: [0.3, 0.55, 0.3] }} transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.15 }}
            style={{ height: '44px', background: 'rgba(255,255,255,0.04)', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)' }} />
        ))}
      </div>
    </div>
  )
}

function Option({ label, text, index, selected, correctIndex, revealed, onSelect, accentColor }) {
  let bg = 'rgba(255,255,255,0.03)', border = 'rgba(255,255,255,0.09)', color = 'rgba(255,255,255,0.72)', labelClr = 'rgba(255,255,255,0.28)', icon = null

  if (!revealed) {
    if (selected === index) { bg = `${accentColor}12`; border = accentColor; color = '#fff'; labelClr = accentColor }
  } else {
    if (index === correctIndex) {
      bg = 'rgba(0,255,136,0.07)'; border = 'rgba(0,255,136,0.45)'; color = '#00FF88'; labelClr = '#00FF88'
      icon = <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#00FF88" strokeWidth="2.5" style={{ flexShrink:0 }}><polyline points="20 6 9 17 4 12"/></svg>
    }
    if (index === selected && index !== correctIndex) {
      bg = 'rgba(255,80,80,0.07)'; border = 'rgba(255,80,80,0.4)'; color = '#FF6B6B'; labelClr = '#FF6B6B'
      icon = <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FF6B6B" strokeWidth="2.5" style={{ flexShrink:0 }}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
    }
  }

  return (
    <motion.button
      whileHover={!revealed ? { scale: 1.008 } : {}}
      whileTap={!revealed ? { scale: 0.996 } : {}}
      onClick={() => !revealed && onSelect(index)}
      style={{ background: bg, border: `1px solid ${border}`, borderRadius: '11px', padding: '11px 15px', cursor: revealed ? 'default' : 'pointer', fontFamily: '"DM Sans", sans-serif', fontSize: '0.875rem', color, textAlign: 'left', transition: 'background 0.18s, border-color 0.18s, color 0.18s', display: 'flex', alignItems: 'center', gap: '10px', width: '100%', lineHeight: 1.5 }}
    >
      <span style={{ fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '0.76rem', flexShrink: 0, color: labelClr, width: '18px', textAlign: 'center', transition: 'color 0.18s' }}>{label}</span>
      <span style={{ flex: 1 }}>{text}</span>
      {icon}
    </motion.button>
  )
}

export default function DailyChallengeCard() {
  const [challenge,  setChallenge]  = useState(null)
  const [loading,    setLoading]    = useState(true)
  const [selected,   setSelected]   = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [result,     setResult]     = useState(null)
  const [error,      setError]      = useState(null)

  const addXPLocal    = useGamificationStore(s => s.addXPLocal)
  const addCoinsLocal = useGamificationStore(s => s.addCoinsLocal)

  useEffect(() => {
    api.get('/daily-challenge')
      .then(res => {
        const d = res.data.data
        setChallenge(d)
        if (d.attempted) {
          setSelected(d.selectedIndex)
          setResult({ isCorrect: d.isCorrect, correctIndex: d.correctIndex, explanation: d.explanation, xpAwarded: d.rewardGranted ? 10 : 0, coinsAwarded: d.rewardGranted ? 3 : 0, rewardGranted: d.rewardGranted })
        }
      })
      .catch(() => setError("Could not load today's challenge."))
      .finally(() => setLoading(false))
  }, [])

  const handleSubmit = async () => {
    if (selected === null || submitting || result) return
    setSubmitting(true)
    try {
      const res = await api.post('/daily-challenge/submit', { selectedIndex: selected })
      const d = res.data.data
      setResult(d)
      if (d.rewardGranted) { addXPLocal(d.xpAwarded); addCoinsLocal(d.coinsAwarded) }
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed.')
    } finally { setSubmitting(false) }
  }

  const accent     = challenge?.accentColor || '#00F5FF'
  const diffStyle  = DIFF_STYLE[challenge?.difficulty] || DIFF_STYLE.medium
  const isRevealed = !!result
  const showCorrect = isRevealed && result?.isCorrect

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
      style={{ background: 'rgba(16,16,24,0.97)', border: `1px solid ${isRevealed ? (showCorrect ? 'rgba(0,255,136,0.25)' : 'rgba(255,107,107,0.25)') : `${accent}22`}`, borderRadius: '20px', padding: '26px', position: 'relative', overflow: 'hidden', boxShadow: '0 24px 64px rgba(0,0,0,0.5)' }}
    >
      {/* Top gradient line */}
      <div style={{ position: 'absolute', top: 0, left: '10%', right: '10%', height: '1px', background: `linear-gradient(90deg, transparent, ${isRevealed ? (showCorrect ? '#00FF88' : '#FF6B6B') : accent}55, transparent)` }} />
      {/* Ambient glow */}
      <div style={{ position: 'absolute', top: '-30%', left: '-5%', width: '45%', height: '100%', background: `radial-gradient(ellipse, ${accent}06 0%, transparent 70%)`, pointerEvents: 'none' }} />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '18px', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '11px', flexShrink: 0, background: `${accent}10`, border: `1px solid ${accent}28`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
          </div>
          <div>
            <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '0.67rem', color: accent, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '3px' }}>Daily Challenge</div>
            <div style={{ fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '1rem', color: '#fff', letterSpacing: '-0.02em' }}>
              {loading ? 'Loading…' : (challenge?.title || "Today's Challenge")}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(0,245,255,0.07)', border: '1px solid rgba(0,245,255,0.18)', borderRadius: '8px', padding: '5px 9px' }}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#00F5FF" strokeWidth="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            <span style={{ fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '0.7rem', color: '#00F5FF' }}>10 XP</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(255,184,0,0.07)', border: '1px solid rgba(255,184,0,0.18)', borderRadius: '8px', padding: '5px 9px' }}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#FFB800" strokeWidth="2"><circle cx="12" cy="12" r="10"/></svg>
            <span style={{ fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '0.7rem', color: '#FFB800' }}>3 Coins</span>
          </div>
        </div>
      </div>

      {/* Meta chips */}
      {!loading && challenge && (
        <div style={{ display: 'flex', gap: '7px', marginBottom: '18px', flexWrap: 'wrap' }}>
          <span style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '0.72rem', color: accent, background: `${accent}10`, border: `1px solid ${accent}22`, borderRadius: '7px', padding: '3px 10px', fontWeight: 600 }}>
            {challenge.subjectLabel}
          </span>
          <span style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '0.72rem', fontWeight: 700, color: diffStyle.color, background: diffStyle.bg, border: `1px solid ${diffStyle.border}`, borderRadius: '7px', padding: '3px 10px', textTransform: 'capitalize' }}>
            {diffStyle.label}
          </span>
        </div>
      )}

      {/* Content */}
      {loading ? <Skeleton /> : error ? (
        <div style={{ background: 'rgba(255,80,80,0.07)', border: '1px solid rgba(255,80,80,0.2)', borderRadius: '12px', padding: '16px 18px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FF6B6B" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/></svg>
          <p style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '0.85rem', color: 'rgba(255,100,100,0.85)', margin: 0 }}>{error}</p>
        </div>
      ) : (
        <>
          {/* Question */}
          <p style={{ fontFamily: '"DM Sans", sans-serif', fontWeight: 500, fontSize: '0.94rem', color: 'rgba(255,255,255,0.88)', lineHeight: 1.65, margin: '0 0 16px', padding: '14px 16px', background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '12px' }}>
            {challenge.question}
          </p>

          {/* Options */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '18px' }}>
            {challenge.options.map((opt, i) => (
              <Option key={i} label={String.fromCharCode(65 + i)} text={opt} index={i} selected={selected} correctIndex={result?.correctIndex ?? null} revealed={isRevealed} onSelect={setSelected} accentColor={accent} />
            ))}
          </div>

          {/* Result */}
          <AnimatePresence>
            {isRevealed && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} style={{ marginBottom: '16px' }}>
                <div style={{ background: showCorrect ? 'rgba(0,255,136,0.06)' : 'rgba(255,80,80,0.06)', border: `1px solid ${showCorrect ? 'rgba(0,255,136,0.25)' : 'rgba(255,80,80,0.22)'}`, borderRadius: '13px', padding: '14px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <div style={{ width: '28px', height: '28px', borderRadius: '50%', flexShrink: 0, background: showCorrect ? 'rgba(0,255,136,0.12)' : 'rgba(255,80,80,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {showCorrect
                        ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#00FF88" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                        : <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FF6B6B" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>}
                    </div>
                    <div>
                      <p style={{ fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '0.88rem', color: showCorrect ? '#00FF88' : '#FF6B6B', margin: '0 0 5px' }}>
                        {showCorrect ? '🎉 Correct! +10 XP & +3 Coins earned' : 'Incorrect — better luck tomorrow!'}
                      </p>
                      {result?.explanation && (
                        <p style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '0.82rem', color: 'rgba(255,255,255,0.55)', lineHeight: 1.6, margin: 0 }}>{result.explanation}</p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Footer */}
          {isRevealed ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '12px', padding: '12px 16px' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/></svg>
              <span style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '0.8rem', color: 'rgba(255,255,255,0.35)' }}>
                {showCorrect ? 'Challenge completed! Come back tomorrow for a new one.' : 'Come back tomorrow for another chance!'}
              </span>
            </div>
          ) : (
            <motion.button
              whileHover={selected !== null && !submitting ? { scale: 1.015, boxShadow: `0 8px 24px ${accent}30` } : {}}
              whileTap={selected !== null && !submitting ? { scale: 0.985 } : {}}
              onClick={handleSubmit}
              disabled={selected === null || submitting}
              style={{ width: '100%', padding: '13px', background: selected !== null ? `linear-gradient(135deg, ${accent}, #0080FF)` : 'rgba(255,255,255,0.04)', border: `1px solid ${selected !== null ? 'transparent' : 'rgba(255,255,255,0.08)'}`, borderRadius: '13px', cursor: selected !== null && !submitting ? 'pointer' : 'not-allowed', fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '0.92rem', color: selected !== null ? '#000' : 'rgba(255,255,255,0.22)', transition: 'all 0.2s ease', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            >
              {submitting ? (
                <><motion.span animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 12a9 9 0 1 1-9-9"/></svg></motion.span>Submitting…</>
              ) : 'Submit Answer'}
            </motion.button>
          )}
        </>
      )}
    </motion.div>
  )
}
