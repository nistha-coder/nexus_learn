import { useState, useEffect } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import useAuthStore from '@store/authStore'
import api from '@services/api'

// ── Tiny reusable card ────────────────────────────────────
function StatCard({ label, value, color }) {
  return (
    <div style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${color}25`, borderRadius: '16px', padding: '20px 24px', flex: 1, minWidth: '140px' }}>
      <div style={{ fontFamily: '"Inter", sans-serif', fontWeight: 800, fontSize: '1.8rem', color }}>{value}</div>
      <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)', marginTop: '4px' }}>{label}</div>
    </div>
  )
}

// ── Subject row ────────────────────────────────────────────
function SubjectRow({ subject, onEdit, onDelete }) {
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${subject.name}" and all its content?`)) return
    setDeleting(true)
    try {
      await api.delete(`/admin/subjects/${subject.slug}`)
      onDelete(subject.slug)
    } catch (e) {
      alert(e.response?.data?.message || 'Delete failed')
      setDeleting(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px 20px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '14px', transition: 'border-color 0.2s' }}
      whileHover={{ borderColor: `${subject.accentColor}40` }}
    >
      {/* Colour dot */}
      <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: subject.accentColor || '#00F5FF', flexShrink: 0, boxShadow: `0 0 8px ${subject.accentColor || '#00F5FF'}` }} />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '1rem', color: '#fff', marginBottom: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{subject.name}</div>
        <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: '0.78rem', color: 'rgba(255,255,255,0.35)' }}>
          {subject.totalLevels} levels · {subject.isPublished ? 'Published' : 'Draft'} · /{subject.slug}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
        <motion.button
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={() => onEdit(subject)}
          style={{ padding: '7px 16px', background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.3)', borderRadius: '8px', cursor: 'pointer', fontFamily: '"DM Sans", sans-serif', fontSize: '0.82rem', fontWeight: 600, color: '#8B5CF6' }}
        >
          Edit
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={handleDelete}
          disabled={deleting}
          style={{ padding: '7px 16px', background: 'rgba(255,80,80,0.08)', border: '1px solid rgba(255,80,80,0.2)', borderRadius: '8px', cursor: 'pointer', fontFamily: '"DM Sans", sans-serif', fontSize: '0.82rem', fontWeight: 600, color: '#FF6B6B', opacity: deleting ? 0.5 : 1 }}
        >
          {deleting ? '...' : 'Delete'}
        </motion.button>
      </div>
    </motion.div>
  )
}

// ─────────────────────────────────────────────────────────
// AdminDashboard
// ─────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const { user, isAuthenticated } = useAuthStore()
  const navigate = useNavigate()

  const [subjects, setSubjects] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState(null)

  // Guard: only admin
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (user?.role !== 'admin') return <Navigate to="/dashboard" replace />

  useEffect(() => {
    api.get('/admin/subjects')
      .then(r => setSubjects(r.data.data || []))
      .catch(e => setError(e.response?.data?.message || 'Failed to load subjects'))
      .finally(() => setLoading(false))
  }, [])

  const handleDelete = (slug) => {
    setSubjects(prev => prev.filter(s => s.slug !== slug))
  }

  const handleEdit = (subject) => {
    navigate(`/admin/subjects/${subject.slug}/edit`)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0F0F14', fontFamily: '"DM Sans", sans-serif' }}>
      {/* Ambient */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse 60% 30% at 50% 0%, rgba(139,92,246,0.06) 0%, transparent 60%)' }} />

      {/* Top bar */}
      <div style={{ position: 'sticky', top: 0, zIndex: 100, background: 'rgba(15,15,20,0.9)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '0 32px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'linear-gradient(135deg, #8B5CF6, #6D28D9)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" /></svg>
          </div>
          <span style={{ fontFamily: '"Inter", sans-serif', fontWeight: 800, fontSize: '1rem', color: '#fff' }}>NexusLearn Admin</span>
          <span style={{ padding: '2px 8px', background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.3)', borderRadius: '20px', fontSize: '0.7rem', fontWeight: 600, color: '#8B5CF6' }}>ADMIN</span>
        </div>
        <motion.button
          whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          onClick={() => navigate('/dashboard')}
          style={{ padding: '7px 16px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 500, color: 'rgba(255,255,255,0.6)' }}
        >
          ← User Dashboard
        </motion.button>
      </div>

      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '40px 24px', position: 'relative', zIndex: 1 }}>

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: '32px' }}>
          <h1 style={{ fontFamily: '"Inter", sans-serif', fontWeight: 800, fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', color: '#fff', letterSpacing: '-0.03em', margin: '0 0 6px' }}>
            Subject Management
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.9rem', margin: 0 }}>
            Create, edit, and manage all learning subjects and their content.
          </p>
        </motion.div>

        {/* Stats */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.1 } }}
          style={{ display: 'flex', gap: '12px', marginBottom: '32px', flexWrap: 'wrap' }}>
          <StatCard label="Total Subjects"  value={subjects.length}                                        color="#00F5FF" />
          <StatCard label="Published"       value={subjects.filter(s => s.isPublished).length}             color="#00FF88" />
          <StatCard label="Total Levels"    value={subjects.reduce((a, s) => a + (s.totalLevels || 0), 0)} color="#8B5CF6" />
        </motion.div>

        {/* Create button */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.15 } }}
          style={{ marginBottom: '24px', display: 'flex', justifyContent: 'flex-end' }}>
          <motion.button
            whileHover={{ scale: 1.04, boxShadow: '0 8px 24px rgba(0,245,255,0.25)' }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate('/admin/subjects/new')}
            style={{ padding: '11px 24px', background: 'linear-gradient(135deg, #00F5FF, #0080FF)', border: 'none', borderRadius: '12px', cursor: 'pointer', fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '0.9rem', color: '#000', display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            Create New Subject
          </motion.button>
        </motion.div>

        {/* Subject list */}
        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[1,2,3].map(i => (
              <div key={i} style={{ height: '70px', background: 'rgba(255,255,255,0.03)', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.06)' }} />
            ))}
          </div>
        )}

        {error && (
          <div style={{ padding: '20px', background: 'rgba(255,80,80,0.08)', border: '1px solid rgba(255,80,80,0.2)', borderRadius: '12px', color: '#FF6B6B', fontSize: '0.9rem' }}>
            {error}
          </div>
        )}

        {!loading && !error && subjects.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{ textAlign: 'center', padding: '60px 24px', background: 'rgba(255,255,255,0.02)', border: '1px dashed rgba(255,255,255,0.08)', borderRadius: '20px' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📚</div>
            <h3 style={{ fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '1.1rem', color: '#fff', marginBottom: '8px' }}>No subjects yet</h3>
            <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.875rem', marginBottom: '20px' }}>Create your first subject to get started.</p>
            <motion.button
              whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
              onClick={() => navigate('/admin/subjects/new')}
              style={{ padding: '11px 24px', background: 'linear-gradient(135deg, #00F5FF, #0080FF)', border: 'none', borderRadius: '12px', cursor: 'pointer', fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '0.9rem', color: '#000' }}
            >
              Create New Subject
            </motion.button>
          </motion.div>
        )}

        {!loading && !error && subjects.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.2 } }}
            style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <AnimatePresence>
              {subjects.map((s, i) => (
                <motion.div key={s._id || s.slug}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }}
                  exit={{ opacity: 0, x: -20 }}>
                  <SubjectRow subject={s} onEdit={handleEdit} onDelete={handleDelete} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

      </div>
    </div>
  )
}
