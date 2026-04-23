import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import api from '@services/api'
import LectureTimestampQuiz from './LectureTimestampQuiz'

/* ─── Content block helpers (unchanged) ────────────────────────────── */
const blockVariants = {
  hidden: { opacity: 0, y: 20 },
  show:   (i) => ({ opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.4, 0, 0.2, 1], delay: i * 0.08 } }),
}

function DiagramBlock({ block, accentColor }) {
  return (
    <div style={{ marginBottom: '8px' }}>
      <div style={{ display: 'flex', gap: 0, overflowX: 'auto', paddingBottom: '8px' }}>
        {block.cells.map((cell, i) => (
          <div key={i} style={{ flexShrink: 0, textAlign: 'center' }}>
            <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 + i * 0.07, duration: 0.35 }}
              style={{ width: '72px', height: '44px', background: `${accentColor}0F`, border: `1px solid ${accentColor}35`, borderRight: i < block.cells.length - 1 ? 'none' : `1px solid ${accentColor}35`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.82rem', fontWeight: 600, color: accentColor }}>
              {cell}
            </motion.div>
            <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '0.65rem', color: 'rgba(255,255,255,0.3)', marginTop: '4px' }}>[{i}]</div>
            {block.addresses && <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.6rem', color: 'rgba(255,255,255,0.2)', marginTop: '2px' }}>{block.addresses[i]}</div>}
          </div>
        ))}
      </div>
      {block.caption && <p style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)', marginTop: '10px', fontStyle: 'italic' }}>{block.caption}</p>}
    </div>
  )
}

function CodeBlock({ code }) {
  const [copied, setCopied] = useState(false)
  return (
    <div style={{ background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', gap: '6px' }}>
          {['#FF5F57','#FFBD2E','#28CA41'].map(c => <div key={c} style={{ width: '10px', height: '10px', borderRadius: '50%', background: c, opacity: 0.6 }}/>)}
        </div>
        <button onClick={() => { navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1800) }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: '"DM Sans", sans-serif', fontSize: '0.72rem', color: copied ? '#00FF88' : 'rgba(255,255,255,0.35)', display: 'flex', alignItems: 'center', gap: '5px' }}>
          {copied ? 'Copied ✓' : 'Copy'}
        </button>
      </div>
      <pre style={{ margin: 0, padding: '18px', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.85rem', lineHeight: 1.7, color: 'rgba(255,255,255,0.88)', overflowX: 'auto' }}>
        <code>{code}</code>
      </pre>
    </div>
  )
}

function CalloutBlock({ text, variant }) {
  const s = { warning: { bg:'rgba(255,184,0,0.07)',border:'rgba(255,184,0,0.25)',color:'#FFB800',icon:'⚠' }, info:{bg:'rgba(0,245,255,0.06)',border:'rgba(0,245,255,0.2)',color:'#00F5FF',icon:'ℹ'}, tip:{bg:'rgba(0,255,136,0.06)',border:'rgba(0,255,136,0.2)',color:'#00FF88',icon:'→'} }[variant] || { bg:'rgba(0,245,255,0.06)',border:'rgba(0,245,255,0.2)',color:'#00F5FF',icon:'ℹ' }
  return (
    <div style={{ background: s.bg, border:`1px solid ${s.border}`, borderRadius:'12px', padding:'14px 16px', display:'flex', gap:'12px', alignItems:'flex-start' }}>
      <span style={{ fontSize:'0.9rem', color:s.color, flexShrink:0, marginTop:'1px' }}>{s.icon}</span>
      <p style={{ fontFamily:'"DM Sans", sans-serif', fontSize:'0.9rem', color:'rgba(255,255,255,0.7)', margin:0, lineHeight:1.6 }}>{text}</p>
    </div>
  )
}

function fmt(secs) {
  const m = Math.floor(secs / 60), s = secs % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

/* ─── Session Recording Card ────────────────────────────────────────
   Shown BEFORE the video loads. Matches the Scaler reference:
   left = video thumbnail preview, right = title + date + CTA button
   Clicking "Watch Recording" starts the session and loads the video.
──────────────────────────────────────────────────────────────────── */
function SessionRecordingCard({ title, accentColor, onWatch }) {
  const now = new Date()
  const dateStr = now.toLocaleDateString('en-US', { weekday:'short', day:'numeric', month:'short' })
  const timeStr = now.toLocaleTimeString('en-US', { hour:'numeric', minute:'2-digit' })

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
      style={{
        display: 'flex', alignItems: 'center', gap: '28px',
        background: 'linear-gradient(135deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.01) 100%)',
        border: `1px solid ${accentColor}22`,
        borderRadius: '20px',
        padding: '28px 32px',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Background glow */}
      <div style={{ position:'absolute', inset:0, background:`radial-gradient(ellipse 60% 80% at 20% 50%, ${accentColor}06, transparent)`, pointerEvents:'none' }}/>

      {/* Left: Video thumbnail */}
      <motion.div
        whileHover={{ scale: 1.02 }}
        style={{
          flexShrink: 0,
          width: '240px', height: '148px',
          borderRadius: '14px',
          background: `linear-gradient(135deg, ${accentColor}22, rgba(0,128,255,0.18))`,
          border: `1px solid ${accentColor}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          position: 'relative', overflow: 'hidden', cursor: 'pointer',
        }}
        onClick={onWatch}
      >
        {/* Simulated video preview lines */}
        <div style={{ position:'absolute', inset:0, backgroundImage:'repeating-linear-gradient(0deg, transparent, transparent 18px, rgba(255,255,255,0.025) 18px, rgba(255,255,255,0.025) 19px)', pointerEvents:'none' }}/>
        
        {/* Date badge */}
        <div style={{ position:'absolute', top:'12px', left:'12px', fontFamily:'"Inter", sans-serif', fontWeight:600, fontSize:'0.7rem', color:'rgba(255,255,255,0.7)', background:'rgba(0,0,0,0.45)', borderRadius:'6px', padding:'3px 8px' }}>
          {dateStr}
        </div>

        {/* Play button */}
        <motion.div
          whileHover={{ scale: 1.15 }}
          style={{ width:'52px', height:'52px', borderRadius:'50%', background:'rgba(255,255,255,0.18)', backdropFilter:'blur(8px)', border:'2px solid rgba(255,255,255,0.35)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1 }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff">
            <polygon points="5 3 19 12 5 21 5 3"/>
          </svg>
        </motion.div>

        {/* Title on thumbnail */}
        <div style={{ position:'absolute', bottom:'12px', left:'12px', right:'12px', fontFamily:'"Inter", sans-serif', fontWeight:700, fontSize:'0.8rem', color:'rgba(255,255,255,0.85)', lineHeight:1.3 }}>
          {title || 'Lecture'}
        </div>
      </motion.div>

      {/* Right: info + CTA */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {/* "Session Recording" badge */}
        <div style={{ display:'inline-flex', alignItems:'center', gap:'6px', background:'#FFB800', borderRadius:'6px 6px 6px 0', padding:'4px 12px', marginBottom:'14px' }}>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="#000"><circle cx="12" cy="12" r="8"/></svg>
          <span style={{ fontFamily:'"Inter", sans-serif', fontWeight:700, fontSize:'0.72rem', color:'#000', textTransform:'uppercase', letterSpacing:'0.04em' }}>
            Session Recording
          </span>
          {/* Arrow tip */}
          <div style={{ position:'absolute', marginLeft:'auto' }}/>
        </div>

        {/* Title */}
        <h2 style={{ fontFamily:'"Inter", sans-serif', fontWeight:800, fontSize:'1.4rem', color:'#fff', letterSpacing:'-0.03em', margin:'0 0 12px', lineHeight:1.2 }}>
          {title || 'Lecture'}
        </h2>

        {/* Date + time */}
        <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'24px' }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={accentColor} strokeWidth="2">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          <span style={{ fontFamily:'"DM Sans", sans-serif', fontSize:'0.88rem', color:'rgba(255,255,255,0.55)', fontWeight:500 }}>
            {timeStr} {dateStr}
          </span>
        </div>

        {/* Watch Recording CTA */}
        <motion.button
          whileHover={{ scale: 1.04, boxShadow:'0 8px 28px rgba(220,38,38,0.45)' }}
          whileTap={{ scale: 0.97 }}
          onClick={onWatch}
          style={{
            display: 'flex', alignItems: 'center', gap: '10px',
            padding: '13px 28px',
            background: '#DC2626',
            border: 'none', borderRadius: '12px',
            cursor: 'pointer',
            fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '0.95rem',
            color: '#fff',
            boxShadow: '0 4px 16px rgba(220,38,38,0.35)',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="5 3 19 12 5 21 5 3"/>
          </svg>
          Watch Recording
        </motion.button>
      </div>
    </motion.div>
  )
}

/* ─── Quiz Prompt Modal ─────────────────────────────────────────────
   Two modes:
   • LAUNCH MODE  — first time, shows "Launch Quiz" + "Skip"
   • REVIEW MODE  — already attempted, shows "View Submission" + "Skip"
   Rendered via portal → document.body (visible above fullscreen)
──────────────────────────────────────────────────────────────────── */
function QuizPromptModal({ quiz, quizIndex, accentColor, sessionAttempt, onLaunch, onViewSubmission, onSkip }) {
  const isReview = !!sessionAttempt

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{ position:'fixed', inset:0, zIndex:99999, display:'flex', alignItems:'center', justifyContent:'center', padding:'24px', background:'rgba(0,0,0,0.72)', backdropFilter:'blur(8px)', WebkitBackdropFilter:'blur(8px)' }}
    >
      <motion.div
        initial={{ scale:0.88, y:28, opacity:0 }}
        animate={{ scale:1, y:0, opacity:1 }}
        exit={{ scale:0.92, y:16, opacity:0 }}
        transition={{ duration:0.28, ease:[0.34,1.26,0.64,1] }}
        style={{ width:'100%', maxWidth:'420px', background:'#0F0F18', border:`1px solid ${accentColor}30`, borderRadius:'20px', overflow:'hidden', boxShadow:`0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px ${accentColor}12` }}
      >
        {/* Top accent line */}
        <div style={{ height:'3px', background:`linear-gradient(90deg, transparent, ${isReview ? '#8B5CF6' : accentColor}, transparent)` }}/>

        <div style={{ padding:'28px 26px 26px' }}>
          {/* Icon */}
          <div style={{ display:'flex', justifyContent:'center', marginBottom:'18px' }}>
            <motion.div
              animate={{ scale:[1,1.08,1] }} transition={{ duration:2, repeat:Infinity, ease:'easeInOut' }}
              style={{ width:'56px', height:'56px', borderRadius:'16px', background: isReview ? 'rgba(139,92,246,0.12)' : `${accentColor}12`, border:`1px solid ${isReview ? 'rgba(139,92,246,0.3)' : `${accentColor}30`}`, display:'flex', alignItems:'center', justifyContent:'center' }}
            >
              {isReview ? (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
                </svg>
              ) : (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={accentColor} strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>
                </svg>
              )}
            </motion.div>
          </div>

          {/* Title */}
          <h3 style={{ fontFamily:'"Inter", sans-serif', fontWeight:800, fontSize:'1.2rem', color:'#fff', letterSpacing:'-0.03em', textAlign:'center', margin:'0 0 5px' }}>
            {isReview ? 'Already Attempted' : 'Quiz Checkpoint!'}
          </h3>
          <p style={{ fontFamily:'"DM Sans", sans-serif', fontSize:'0.8rem', color:'rgba(255,255,255,0.38)', textAlign:'center', margin:'0 0 16px' }}>
            Quiz {quizIndex + 1} &middot; at {fmt(quiz.timestamp)}
            {isReview && <span style={{ color:'#8B5CF6', marginLeft:'6px' }}>· Already answered</span>}
          </p>

          {/* Question preview */}
          <div style={{ background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'12px', padding:'12px 16px', marginBottom:'22px' }}>
            <p style={{ fontFamily:'"DM Sans", sans-serif', fontWeight:500, fontSize:'0.88rem', color:'rgba(255,255,255,0.75)', lineHeight:1.55, margin:0, textAlign:'center' }}>
              "{quiz.question}"
            </p>
          </div>

          {/* Action buttons */}
          <div style={{ display:'flex', gap:'10px' }}>
            {/* Skip always available */}
            <motion.button whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }} onClick={onSkip}
              style={{ flex:1, padding:'11px 0', background:'transparent', border:'1px solid rgba(255,255,255,0.14)', borderRadius:'12px', cursor:'pointer', fontFamily:'"Inter", sans-serif', fontWeight:600, fontSize:'0.86rem', color:'rgba(255,255,255,0.45)', transition:'border-color 0.2s, color 0.2s' }}
              onMouseEnter={e=>{ e.currentTarget.style.borderColor='rgba(255,255,255,0.3)'; e.currentTarget.style.color='#fff' }}
              onMouseLeave={e=>{ e.currentTarget.style.borderColor='rgba(255,255,255,0.14)'; e.currentTarget.style.color='rgba(255,255,255,0.45)' }}>
              Skip
            </motion.button>

            {/* Primary action depends on mode */}
            {isReview ? (
              <motion.button
                whileHover={{ scale:1.03, boxShadow:'0 8px 24px rgba(139,92,246,0.4)' }}
                whileTap={{ scale:0.97 }} onClick={onViewSubmission}
                style={{ flex:2, padding:'11px 0', background:'linear-gradient(135deg, #8B5CF6, #6D28D9)', border:'none', borderRadius:'12px', cursor:'pointer', fontFamily:'"Inter", sans-serif', fontWeight:700, fontSize:'0.9rem', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', gap:'8px' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                View Submission
              </motion.button>
            ) : (
              <motion.button
                whileHover={{ scale:1.03, boxShadow:`0 8px 24px ${accentColor}40` }}
                whileTap={{ scale:0.97 }} onClick={onLaunch}
                style={{ flex:2, padding:'11px 0', background:`linear-gradient(135deg, ${accentColor}, #0080FF)`, border:'none', borderRadius:'12px', cursor:'pointer', fontFamily:'"Inter", sans-serif', fontWeight:700, fontSize:'0.9rem', color:'#000', display:'flex', alignItems:'center', justifyContent:'center', gap:'8px' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                Launch Quiz
              </motion.button>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>,
    document.body
  )
}

/* ─── View Submission Screen ────────────────────────────────────────
   Shows user's previous answers with correct/wrong highlights.
   Rendered via portal → always visible.
──────────────────────────────────────────────────────────────────── */
function ViewSubmissionModal({ quiz, attempt, onClose }) {
  // attempt = { selectedIndex, correctIndex, isCorrect, explanation }
  const correct = attempt.correctIndex
  const chosen  = attempt.selectedIndex

  return createPortal(
    <motion.div
      initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
      transition={{ duration:0.18 }}
      style={{ position:'fixed', inset:0, zIndex:99999, display:'flex', alignItems:'center', justifyContent:'center', padding:'24px', background:'rgba(0,0,0,0.7)', backdropFilter:'blur(10px)', WebkitBackdropFilter:'blur(10px)' }}
    >
      <motion.div
        initial={{ scale:0.92, y:24, opacity:0 }}
        animate={{ scale:1, y:0, opacity:1 }}
        exit={{ scale:0.95, y:12, opacity:0 }}
        transition={{ duration:0.26, ease:[0.4,0,0.2,1] }}
        style={{ width:'100%', maxWidth:'520px', background:'#fff', borderRadius:'18px', overflow:'hidden', boxShadow:'0 24px 72px rgba(0,0,0,0.4)' }}
      >
        {/* Header bar */}
        <div style={{ padding:'18px 24px 16px', borderBottom:'1px solid #F3F4F6', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div>
            <h3 style={{ fontFamily:'"Inter", sans-serif', fontWeight:800, fontSize:'1.1rem', color:'#111', letterSpacing:'-0.02em', margin:'0 0 2px' }}>
              Your Submission
            </h3>
            <p style={{ fontFamily:'"DM Sans", sans-serif', fontSize:'0.78rem', color:'#9CA3AF', margin:0 }}>
              Quiz at {fmt(quiz.timestamp)}
            </p>
          </div>
          {/* Result badge */}
          <div style={{ display:'inline-flex', alignItems:'center', gap:'6px', background: attempt.isCorrect ? '#F0FDF4' : '#FEF2F2', border:`1px solid ${attempt.isCorrect ? '#16A34A' : '#DC2626'}40`, borderRadius:'999px', padding:'5px 14px' }}>
            {attempt.isCorrect
              ? <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
              : <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>}
            <span style={{ fontFamily:'"Inter", sans-serif', fontWeight:700, fontSize:'0.75rem', color: attempt.isCorrect ? '#16A34A' : '#DC2626' }}>
              {attempt.isCorrect ? 'Correct' : 'Incorrect'}
            </span>
          </div>
        </div>

        <div style={{ padding:'20px 24px 24px' }}>
          {/* Question */}
          <p style={{ fontFamily:'"Inter", sans-serif', fontWeight:700, fontSize:'0.98rem', color:'#111', lineHeight:1.5, margin:'0 0 16px' }}>
            {quiz.question}
          </p>

          {/* Options with highlight */}
          <div style={{ display:'flex', flexDirection:'column', gap:'8px', marginBottom:'18px' }}>
            {quiz.options.map((opt, i) => {
              const isCorrectOption = i === correct
              const isChosenOption  = i === chosen
              const isWrongChosen   = isChosenOption && !isCorrectOption

              let bg = '#F9FAFB', border = '#E5E7EB', textColor = '#6B7280'
              let badgeBg = '#F3F4F6', badgeColor = '#9CA3AF'
              let icon = null
              let label = null

              if (isCorrectOption) {
                bg = '#F0FDF4'; border = '#16A34A'; textColor = '#14532D'
                badgeBg = '#16A34A'; badgeColor = '#fff'
                icon = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="2.5" style={{ flexShrink:0 }}><polyline points="20 6 9 17 4 12"/></svg>
                label = <span style={{ fontFamily:'"DM Sans", sans-serif', fontSize:'0.68rem', fontWeight:700, color:'#16A34A', marginLeft:'4px' }}>Correct answer</span>
              }
              if (isWrongChosen) {
                bg = '#FEF2F2'; border = '#DC2626'; textColor = '#7F1D1D'
                badgeBg = '#DC2626'; badgeColor = '#fff'
                icon = <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2.5" style={{ flexShrink:0 }}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                label = <span style={{ fontFamily:'"DM Sans", sans-serif', fontSize:'0.68rem', fontWeight:700, color:'#DC2626', marginLeft:'4px' }}>Your answer</span>
              }
              // If correct was chosen, show "Your answer" label on the green one too
              if (isCorrectOption && isChosenOption) {
                label = <span style={{ fontFamily:'"DM Sans", sans-serif', fontSize:'0.68rem', fontWeight:700, color:'#16A34A', marginLeft:'4px' }}>Your answer · Correct</span>
              }

              return (
                <div key={i} style={{ display:'flex', alignItems:'center', gap:'12px', padding:'11px 14px', background:bg, border:`1.5px solid ${border}`, borderRadius:'10px', transition:'all 0.15s' }}>
                  <div style={{ width:'28px', height:'28px', borderRadius:'7px', background:badgeBg, display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'"Inter", sans-serif', fontWeight:700, fontSize:'0.8rem', color:badgeColor, flexShrink:0 }}>
                    {String.fromCharCode(65 + i)}
                  </div>
                  <span style={{ flex:1, fontFamily:'"Inter", sans-serif', fontWeight:500, fontSize:'0.88rem', color:textColor }}>
                    {opt}
                  </span>
                  {label}
                  {icon}
                </div>
              )
            })}
          </div>

          {/* Explanation */}
          {attempt.explanation && (
            <div style={{ background:'#F9FAFB', borderRadius:'10px', padding:'12px 14px', marginBottom:'18px' }}>
              <p style={{ fontFamily:'"DM Sans", sans-serif', fontSize:'0.82rem', color:'#6B7280', lineHeight:1.6, margin:0 }}>
                💡 {attempt.explanation}
              </p>
            </div>
          )}

          {/* Close button */}
          <motion.button
            whileHover={{ scale:1.02, boxShadow:'0 6px 20px rgba(59,130,246,0.3)' }}
            whileTap={{ scale:0.98 }} onClick={onClose}
            style={{ width:'100%', padding:'12px', background:'linear-gradient(135deg, #3B82F6, #1D4ED8)', border:'none', borderRadius:'11px', cursor:'pointer', fontFamily:'"Inter", sans-serif', fontWeight:700, fontSize:'0.9rem', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', gap:'8px' }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            Resume Video
          </motion.button>
        </div>
      </motion.div>
    </motion.div>,
    document.body
  )
}

/* ─── LectureSection ────────────────────────────────────────────────
   Main export. Manages:
   • Session Recording Card (pre-video gate)
   • Video + timestamp quiz logic
   • Session-scoped attempt tracking (in-memory, resets on "Watch Recording")
──────────────────────────────────────────────────────────────────── */
export default function LectureSection({
  blocks, lectureVideo, accentColor,
  onComplete, upToBlock,
  subjectSlug, lectureId,
  lectureTitle,        // optional: title shown on the recording card
}) {
  const visibleBlocks = upToBlock !== undefined ? blocks.slice(0, upToBlock + 1) : blocks
  const allVisible    = visibleBlocks.length === blocks.length

  /* ── Session state ───────────────────────────────────────────── */
  // sessionStarted: whether the user has clicked "Watch Recording"
  // Resets to false when the component re-mounts (page reload) OR
  // when the user clicks "Watch Recording" again (explicit restart).
  const [sessionStarted, setSessionStarted] = useState(false)

  // In-memory session attempts — keyed by quizId
  // { [quizId]: { selectedIndex, correctIndex, isCorrect, explanation } }
  // Stored in a ref so it persists across renders but resets when
  // sessionAttempts is cleared (on "Watch Recording" click)
  const [sessionAttempts, setSessionAttempts] = useState({})

  /* ── Refs ────────────────────────────────────────────────────── */
  const videoRef     = useRef(null)
  const containerRef = useRef(null)
  // triggeredRef: quiz IDs that have been triggered this session
  // (prevents re-firing on seek-back). Resets on new session.
  const triggeredRef = useRef(new Set())

  /* ── Quiz list state ─────────────────────────────────────────── */
  const [tsQuizzes,  setTsQuizzes]  = useState([])
  const [doneIds,    setDoneIds]    = useState(new Set())  // DB-persisted attempts

  /* ── Modal state ─────────────────────────────────────────────── */
  const [promptQuiz,     setPromptQuiz]     = useState(null) // quiz shown in prompt
  const [activeQuiz,     setActiveQuiz]     = useState(null) // quiz being taken
  const [viewingQuiz,    setViewingQuiz]    = useState(null) // quiz being reviewed
  const [dimVideo,       setDimVideo]       = useState(false)

  /* ── Fetch timestamp quizzes from backend ─────────────────────── */
  useEffect(() => {
    if (!subjectSlug || !lectureId) return
    api.get(`/lecture-quiz/${subjectSlug}/${lectureId}`)
      .then(res => {
        const data = res.data.data || []
        setTsQuizzes(data)
        // Mark DB-persisted attempts — these are "done" across all sessions
        const done = new Set(data.filter(q => q.attempted).map(q => String(q._id)))
        setDoneIds(done)
        // DB-done quizzes are pre-triggered so they don't fire again
        done.forEach(id => triggeredRef.current.add(id))
      })
      .catch(() => {})
  }, [subjectSlug, lectureId])

  /* ── Start session (Watch Recording clicked) ──────────────────── */
  const handleStartSession = useCallback(() => {
    // Reset session state — fresh start
    setSessionStarted(true)
    setSessionAttempts({})
    triggeredRef.current = new Set()
    // Re-seed with DB-done quizzes (they still shouldn't re-trigger)
    doneIds.forEach(id => triggeredRef.current.add(id))
  }, [doneIds])

  /* ── onTimeUpdate ─────────────────────────────────────────────── */
  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current
    if (!video || promptQuiz || activeQuiz || viewingQuiz) return

    const t = Math.floor(video.currentTime)

    for (const quiz of tsQuizzes) {
      const qId = String(quiz._id)
      if (triggeredRef.current.has(qId)) continue

      if (t >= quiz.timestamp && t <= quiz.timestamp + 2) {
        // Mark triggered immediately (prevents double-fire)
        triggeredRef.current.add(qId)
        video.pause()
        setDimVideo(true)
        setPromptQuiz(quiz)
        return
      }
    }
  }, [tsQuizzes, promptQuiz, activeQuiz, viewingQuiz])

  /* ── Launch Quiz (first attempt) ─────────────────────────────── */
  const handleLaunchQuiz = useCallback(() => {
    const quiz = promptQuiz
    setPromptQuiz(null)
    setActiveQuiz(quiz)
  }, [promptQuiz])

  /* ── View Submission (already attempted this session) ─────────── */
  const handleViewSubmission = useCallback(() => {
    setViewingQuiz(promptQuiz)
    setPromptQuiz(null)
  }, [promptQuiz])

  /* ── Skip prompt ──────────────────────────────────────────────── */
  const handleSkip = useCallback(() => {
    setPromptQuiz(null)
    setDimVideo(false)
    videoRef.current?.play().catch(() => {})
  }, [])

  /* ── Quiz answered — save to session state ────────────────────── */
  const handleQuizComplete = useCallback((quizId, attemptData) => {
    setActiveQuiz(null)
    setDimVideo(false)
    if (quizId && attemptData) {
      setSessionAttempts(prev => ({ ...prev, [String(quizId)]: attemptData }))
      setDoneIds(prev => new Set([...prev, String(quizId)]))
    }
    setTimeout(() => videoRef.current?.play().catch(() => {}), 400)
  }, [])

  /* ── Close View Submission ────────────────────────────────────── */
  const handleCloseSubmission = useCallback(() => {
    setViewingQuiz(null)
    setDimVideo(false)
    videoRef.current?.play().catch(() => {})
  }, [])

  /* ── Jump to timestamp (nav bar chip) ─────────────────────────── */
  const jumpTo = useCallback((timestamp) => {
    const video = videoRef.current
    if (!video) return
    video.currentTime = Math.max(0, timestamp - 1)
    video.play().catch(() => {})
  }, [])

  /* ── Custom fullscreen — targets container, not <video> ──────── */
  const handleFullscreen = useCallback(() => {
    const el = containerRef.current
    if (!el) return
    if (!document.fullscreenElement) {
      ;(el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || function(){}).call(el)
    } else {
      ;(document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || function(){}).call(document)
    }
  }, [])

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'28px' }}>

      {/* ─── Session Recording Card OR Video ─────────────────────── */}
      {lectureVideo && (
        <AnimatePresence mode="wait">
          {!sessionStarted ? (
            /* Show recording card until user clicks "Watch Recording" */
            <SessionRecordingCard
              key="recording-card"
              title={lectureTitle || `Level ${lectureId}`}
              accentColor={accentColor}
              onWatch={handleStartSession}
            />
          ) : (
            /* Video player (shown after Watch Recording is clicked) */
            <motion.div
              key="video-player"
              initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }}
              transition={{ duration:0.4 }}
              style={{ background:'rgba(0,0,0,0.6)', border:`1px solid ${accentColor}25`, borderRadius:'16px', overflow:'hidden' }}
            >
              {/* Quiz nav bar */}
              {tsQuizzes.length > 0 && (
                <div style={{ padding:'10px 16px', background:'#18181f', borderBottom:'1px solid rgba(255,255,255,0.08)', display:'flex', alignItems:'center', gap:'10px', flexWrap:'wrap' }}>
                  <span style={{ fontFamily:'"Inter", sans-serif', fontWeight:600, fontSize:'0.78rem', color:'rgba(255,255,255,0.4)', flexShrink:0, paddingRight:'8px', borderRight:'1px solid rgba(255,255,255,0.12)' }}>
                    All Quizzes
                  </span>
                  {tsQuizzes.map((q, idx) => {
                    const done          = doneIds.has(String(q._id))
                    const sessionDone   = !!sessionAttempts[String(q._id)]
                    const showGreen     = done || sessionDone
                    return (
                      <motion.button key={q._id} whileHover={{ scale:1.05 }} whileTap={{ scale:0.96 }} onClick={() => jumpTo(q.timestamp)}
                        style={{ display:'flex', alignItems:'center', gap:'5px', padding:'5px 12px', background: showGreen ? 'rgba(22,163,74,0.12)' : 'rgba(255,255,255,0.07)', border:`1px solid ${showGreen ? 'rgba(22,163,74,0.35)' : 'rgba(255,255,255,0.14)'}`, borderRadius:'999px', cursor:'pointer', fontFamily:'"Inter", sans-serif', fontWeight:600, fontSize:'0.76rem', color: showGreen ? '#4ADE80' : 'rgba(255,255,255,0.75)', transition:'all 0.15s' }}>
                        {showGreen && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#4ADE80" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                        Quiz {idx + 1} ({fmt(q.timestamp)})
                      </motion.button>
                    )
                  })}
                </div>
              )}

              {/* Header */}
              <div style={{ display:'flex', alignItems:'center', gap:'10px', padding:'10px 16px', background:'rgba(255,255,255,0.03)', borderBottom:`1px solid ${accentColor}15` }}>
                <div style={{ width:'28px', height:'28px', borderRadius:'8px', background:`${accentColor}15`, border:`1px solid ${accentColor}30`, display:'flex', alignItems:'center', justifyContent:'center', color:accentColor, flexShrink:0 }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                </div>
                <span style={{ fontFamily:'"DM Sans", sans-serif', fontSize:'0.8rem', color:'rgba(255,255,255,0.55)', fontWeight:500 }}>
                  {lectureTitle || 'Lecture Video'}
                </span>
                {tsQuizzes.length > 0 && (
                  <span style={{ marginLeft:'auto', fontFamily:'"DM Sans", sans-serif', fontSize:'0.68rem', color:`${accentColor}80` }}>
                    {Object.keys(sessionAttempts).length}/{tsQuizzes.length} completed this session
                  </span>
                )}
                {/* Restart session button */}
                <motion.button whileHover={{ scale:1.05 }} whileTap={{ scale:0.95 }} onClick={handleStartSession} title="Restart session"
                  style={{ background:'none', border:'none', cursor:'pointer', color:'rgba(255,255,255,0.25)', display:'flex', alignItems:'center', gap:'4px', fontFamily:'"DM Sans", sans-serif', fontSize:'0.68rem', padding:'2px 6px' }}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.1"/></svg>
                  Restart
                </motion.button>
                {/* Fullscreen */}
                <motion.button whileHover={{ scale:1.1 }} whileTap={{ scale:0.9 }} onClick={handleFullscreen} title="Fullscreen"
                  style={{ background:'none', border:'none', cursor:'pointer', color:'rgba(255,255,255,0.35)', display:'flex', alignItems:'center', padding:'2px' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>
                  </svg>
                </motion.button>
              </div>

              {/* Video container — fullscreen target */}
              <div ref={containerRef} style={{ position:'relative', background:'#000' }}>
                {/* Dim overlay */}
                <AnimatePresence>
                  {dimVideo && (
                    <motion.div
                      initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
                      transition={{ duration:0.25 }}
                      style={{ position:'absolute', inset:0, zIndex:10, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(2px)', WebkitBackdropFilter:'blur(2px)', pointerEvents:'none' }}
                    />
                  )}
                </AnimatePresence>

                <video
                  ref={videoRef}
                  controls
                  onTimeUpdate={handleTimeUpdate}
                  style={{ width:'100%', display:'block', maxHeight:'420px', background:'#000' }}
                  src={lectureVideo}
                >
                  Your browser does not support the video tag.
                </video>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Content blocks */}
      {visibleBlocks.map((block, i) => (
        <motion.div key={i} custom={i} variants={blockVariants} initial="hidden" animate="show">
          {block.heading && <h2 style={{ fontFamily:'"Inter", sans-serif', fontWeight:700, fontSize:'clamp(1.1rem, 2vw, 1.3rem)', color:'#fff', letterSpacing:'-0.025em', marginBottom:'14px' }}>{block.heading}</h2>}
          {block.type === 'intro'   && <p style={{ fontFamily:'"DM Sans", sans-serif', fontSize:'1rem',    color:'rgba(255,255,255,0.7)',  lineHeight:1.75 }}>{block.body}</p>}
          {block.type === 'text'    && <p style={{ fontFamily:'"DM Sans", sans-serif', fontSize:'0.95rem', color:'rgba(255,255,255,0.65)', lineHeight:1.75 }}>{block.body}</p>}
          {block.type === 'diagram' && <div style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:'14px', padding:'20px' }}><DiagramBlock block={block} accentColor={accentColor}/></div>}
          {block.type === 'code'    && <CodeBlock code={block.code}/>}
          {block.type === 'callout' && <CalloutBlock text={block.text} variant={block.variant}/>}
        </motion.div>
      ))}

      {/* Continue button */}
      {allVisible && (
        <motion.div initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.3, duration:0.35 }} style={{ display:'flex', justifyContent:'flex-end', paddingTop:'8px' }}>
          <motion.button whileHover={{ scale:1.03, boxShadow:`0 8px 28px ${accentColor}40` }} whileTap={{ scale:0.97 }} onClick={onComplete}
            style={{ background:`linear-gradient(135deg, ${accentColor}, #0080FF)`, color:'#000', border:'none', borderRadius:'12px', padding:'13px 32px', fontFamily:'"Inter", sans-serif', fontWeight:700, fontSize:'0.95rem', cursor:'pointer', display:'flex', alignItems:'center', gap:'8px' }}>
            Continue to Notes
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </motion.button>
        </motion.div>
      )}

      {/* ─── Portals ──────────────────────────────────────────────── */}

      {/* Quiz prompt (Launch / Skip  OR  View Submission / Skip) */}
      <AnimatePresence>
        {promptQuiz && (
          <QuizPromptModal
            key={`prompt-${promptQuiz._id}`}
            quiz={promptQuiz}
            quizIndex={tsQuizzes.findIndex(q => String(q._id) === String(promptQuiz._id))}
            accentColor={accentColor}
            sessionAttempt={sessionAttempts[String(promptQuiz._id)] || null}
            onLaunch={handleLaunchQuiz}
            onViewSubmission={handleViewSubmission}
            onSkip={handleSkip}
          />
        )}
      </AnimatePresence>

      {/* Active quiz */}
      <AnimatePresence>
        {activeQuiz && (
          <LectureTimestampQuiz
            key={`quiz-${activeQuiz._id}`}
            quiz={activeQuiz}
            accentColor={accentColor}
            onClose={(attemptData) => handleQuizComplete(activeQuiz._id, attemptData)}
          />
        )}
      </AnimatePresence>

      {/* View Submission */}
      <AnimatePresence>
        {viewingQuiz && sessionAttempts[String(viewingQuiz._id)] && (
          <ViewSubmissionModal
            key={`view-${viewingQuiz._id}`}
            quiz={viewingQuiz}
            attempt={sessionAttempts[String(viewingQuiz._id)]}
            onClose={handleCloseSubmission}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
