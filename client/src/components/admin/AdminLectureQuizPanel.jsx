import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '@services/api'

const inputStyle = {
  width: '100%',
  background: 'rgba(255,255,255,0.05)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: '10px',
  padding: '10px 14px',
  color: '#fff',
  fontFamily: '"DM Sans", sans-serif',
  fontSize: '0.88rem',
  outline: 'none',
  boxSizing: 'border-box',
}

const labelStyle = {
  display: 'block',
  fontFamily: '"DM Sans", sans-serif',
  fontSize: '0.75rem',
  fontWeight: 600,
  color: 'rgba(255,255,255,0.45)',
  marginBottom: '5px',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
}

function emptyQuiz() {
  return {
    timestamp:    '',
    question:     '',
    options:      ['', '', '', ''],
    correctIndex: 0,
    explanation:  '',
    timerSeconds: 20,
  }
}

/**
 * AdminLectureQuizPanel
 *
 * Embedded inside the admin level editor to manage timestamp quizzes
 * for a specific lecture.
 *
 * Props:
 *   subjectSlug — string
 *   lectureId   — number
 *   accentColor — string
 */
export default function AdminLectureQuizPanel({ subjectSlug, lectureId, accentColor = '#00F5FF' }) {
  const [quizzes, setQuizzes] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editTarget, setEditTarget] = useState(null)  // quiz._id if editing
  const [form, setForm] = useState(emptyQuiz())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get(`/lecture-quiz/admin/${subjectSlug}/${lectureId}`)
      setQuizzes(res.data.data || [])
    } catch {
      setQuizzes([])
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [subjectSlug, lectureId]) // eslint-disable-line

  const openNew = () => {
    setEditTarget(null)
    setForm(emptyQuiz())
    setError(null)
    setShowForm(true)
  }

  const openEdit = (q) => {
    setEditTarget(q._id)
    setForm({
      timestamp:    q.timestamp,
      question:     q.question,
      options:      [...q.options],
      correctIndex: q.correctIndex,
      explanation:  q.explanation || '',
      timerSeconds: q.timerSeconds || 20,
    })
    setError(null)
    setShowForm(true)
  }

  const handleSave = async () => {
    // Validate
    if (!form.question.trim()) return setError('Question is required')
    if (form.options.some(o => !o.trim())) return setError('All option fields are required')
    if (form.timestamp === '' || isNaN(Number(form.timestamp))) return setError('Valid timestamp (seconds) is required')

    setSaving(true)
    setError(null)
    try {
      if (editTarget) {
        await api.put(`/lecture-quiz/admin/${editTarget}`, {
          ...form,
          timestamp: Number(form.timestamp),
          correctIndex: Number(form.correctIndex),
          timerSeconds: Number(form.timerSeconds) || 20,
        })
      } else {
        await api.post('/lecture-quiz/admin', {
          subjectSlug,
          lectureId,
          ...form,
          timestamp: Number(form.timestamp),
          correctIndex: Number(form.correctIndex),
          timerSeconds: Number(form.timerSeconds) || 20,
        })
      }
      setShowForm(false)
      await load()
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed')
    } finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    setDeletingId(id)
    try {
      await api.delete(`/lecture-quiz/admin/${id}`)
      await load()
    } catch {
      // Silently fail
    } finally { setDeletingId(null) }
  }

  const updOpt = (i, v) => {
    const opts = [...form.options]
    opts[i] = v
    setForm(f => ({ ...f, options: opts }))
  }

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}:${String(s).padStart(2, '0')}`
  }

  return (
    <div style={{ marginTop: '20px', padding: '18px', background: 'rgba(0,245,255,0.03)', border: `1px solid ${accentColor}20`, borderRadius: '14px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={accentColor} strokeWidth="2">
            <polygon points="5 3 19 12 5 21 5 3"/>
          </svg>
          <span style={{ fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '0.85rem', color: '#fff', letterSpacing: '-0.01em' }}>
            Lecture Timestamp Quizzes
          </span>
          {quizzes.length > 0 && (
            <span style={{ background: `${accentColor}18`, border: `1px solid ${accentColor}30`, borderRadius: '6px', padding: '1px 8px', fontFamily: '"DM Sans", sans-serif', fontSize: '0.7rem', fontWeight: 700, color: accentColor }}>
              {quizzes.length}
            </span>
          )}
        </div>
        <motion.button
          whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
          onClick={openNew}
          style={{ padding: '6px 14px', background: `${accentColor}12`, border: `1px solid ${accentColor}30`, borderRadius: '8px', cursor: 'pointer', fontFamily: '"DM Sans", sans-serif', fontWeight: 700, fontSize: '0.78rem', color: accentColor }}
        >
          + Add Quiz
        </motion.button>
      </div>

      {/* Quiz list */}
      {loading ? (
        <div style={{ padding: '12px', color: 'rgba(255,255,255,0.3)', fontFamily: '"DM Sans", sans-serif', fontSize: '0.82rem' }}>Loading…</div>
      ) : quizzes.length === 0 ? (
        <div style={{ padding: '16px', textAlign: 'center', color: 'rgba(255,255,255,0.25)', fontFamily: '"DM Sans", sans-serif', fontSize: '0.82rem', fontStyle: 'italic' }}>
          No timestamp quizzes yet. Click "+ Add Quiz" to create one.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {quizzes.map((q) => (
            <div key={q._id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '10px' }}>
              <div style={{ background: `${accentColor}14`, border: `1px solid ${accentColor}28`, borderRadius: '7px', padding: '4px 10px', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.75rem', fontWeight: 700, color: accentColor, flexShrink: 0 }}>
                {formatTime(q.timestamp)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '0.82rem', color: 'rgba(255,255,255,0.8)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {q.question}
                </div>
                <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '0.7rem', color: 'rgba(255,255,255,0.3)', marginTop: '2px' }}>
                  {q.options.length} options · {q.timerSeconds}s timer · Answer: {String.fromCharCode(65 + q.correctIndex)}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                <motion.button
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={() => openEdit(q)}
                  style={{ padding: '4px 10px', background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.25)', borderRadius: '6px', cursor: 'pointer', fontFamily: '"DM Sans", sans-serif', fontSize: '0.72rem', fontWeight: 700, color: '#8B5CF6' }}
                >
                  Edit
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={() => handleDelete(q._id)}
                  disabled={deletingId === q._id}
                  style={{ padding: '4px 10px', background: 'rgba(255,80,80,0.08)', border: '1px solid rgba(255,80,80,0.2)', borderRadius: '6px', cursor: 'pointer', fontFamily: '"DM Sans", sans-serif', fontSize: '0.72rem', fontWeight: 700, color: '#FF6B6B' }}
                >
                  {deletingId === q._id ? '…' : 'Delete'}
                </motion.button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{ marginTop: '16px', padding: '18px', background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '0.88rem', color: '#fff', letterSpacing: '-0.01em' }}>
                {editTarget ? 'Edit Timestamp Quiz' : 'New Timestamp Quiz'}
              </div>

              {/* Timestamp + Timer row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Timestamp (seconds) *</label>
                  <input
                    type="number" min="0" value={form.timestamp}
                    onChange={e => setForm(f => ({ ...f, timestamp: e.target.value }))}
                    placeholder="e.g. 120 (= 2:00)"
                    style={inputStyle}
                  />
                  <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '0.68rem', color: 'rgba(255,255,255,0.25)', marginTop: '4px' }}>
                    {form.timestamp !== '' && !isNaN(Number(form.timestamp)) ? `= ${formatTime(Number(form.timestamp))}` : ''}
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>Timer (seconds)</label>
                  <input
                    type="number" min="5" max="120" value={form.timerSeconds}
                    onChange={e => setForm(f => ({ ...f, timerSeconds: e.target.value }))}
                    placeholder="20"
                    style={inputStyle}
                  />
                </div>
              </div>

              {/* Question */}
              <div>
                <label style={labelStyle}>Question *</label>
                <textarea
                  value={form.question}
                  onChange={e => setForm(f => ({ ...f, question: e.target.value }))}
                  placeholder="What is the time complexity of…"
                  rows={2}
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>

              {/* Options */}
              <div>
                <label style={labelStyle}>Answer Options * (select correct answer)</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  {form.options.map((opt, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="radio"
                        name={`lq-correct-${subjectSlug}-${lectureId}`}
                        checked={form.correctIndex === i}
                        onChange={() => setForm(f => ({ ...f, correctIndex: Number(i) }))}
                        style={{ accentColor: '#00FF88', flexShrink: 0 }}
                      />
                      <input
                        value={opt}
                        onChange={e => updOpt(i, e.target.value)}
                        placeholder={`Option ${String.fromCharCode(65 + i)}`}
                        style={{
                          ...inputStyle,
                          borderColor: form.correctIndex === i ? 'rgba(0,255,136,0.4)' : undefined,
                          flex: 1,
                        }}
                      />
                      <span style={{ fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '0.75rem', color: form.correctIndex === i ? '#00FF88' : 'rgba(255,255,255,0.2)', width: '20px', flexShrink: 0 }}>
                        {String.fromCharCode(65 + i)}
                      </span>
                      {form.correctIndex === i && (
                        <span style={{ fontSize: '0.68rem', color: '#00FF88', fontFamily: '"DM Sans", sans-serif', fontWeight: 700, flexShrink: 0 }}>✓ Correct</span>
                      )}
                    </div>
                  ))}
                </div>
                <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '0.72rem', color: 'rgba(255,255,255,0.3)', marginTop: '6px' }}>
                  Select the radio button next to the correct answer.
                </div>
              </div>

              {/* Explanation */}
              <div>
                <label style={labelStyle}>Explanation (shown after answer)</label>
                <input
                  value={form.explanation}
                  onChange={e => setForm(f => ({ ...f, explanation: e.target.value }))}
                  placeholder="Optional — explain why the answer is correct"
                  style={inputStyle}
                />
              </div>

              {error && (
                <div style={{ padding: '10px 14px', background: 'rgba(255,80,80,0.08)', border: '1px solid rgba(255,80,80,0.2)', borderRadius: '9px', fontFamily: '"DM Sans", sans-serif', fontSize: '0.8rem', color: '#FF6B6B' }}>
                  {error}
                </div>
              )}

              {/* Actions */}
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <motion.button
                  whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                  onClick={() => { setShowForm(false); setError(null) }}
                  style={{ padding: '8px 16px', background: 'transparent', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '9px', cursor: 'pointer', fontFamily: '"DM Sans", sans-serif', fontWeight: 600, fontSize: '0.82rem', color: 'rgba(255,255,255,0.5)' }}
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                  onClick={handleSave}
                  disabled={saving}
                  style={{ padding: '8px 20px', background: `linear-gradient(135deg, ${accentColor}, #0080FF)`, border: 'none', borderRadius: '9px', cursor: saving ? 'not-allowed' : 'pointer', fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '0.82rem', color: '#000' }}
                >
                  {saving ? 'Saving…' : (editTarget ? 'Update Quiz' : 'Add Quiz')}
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
