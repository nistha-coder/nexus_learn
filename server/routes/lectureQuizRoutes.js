import express from 'express'
import { protect, restrictTo } from '../middleware/authMiddleware.js'
import {
  getLectureQuizzes,
  submitLectureQuiz,
  adminGetLectureQuizzes,
  adminCreateLectureQuiz,
  adminUpdateLectureQuiz,
  adminDeleteLectureQuiz,
} from '../controllers/lectureQuizController.js'

const router = express.Router()

// ── User routes ─────────────────────────────────────────────────
// GET  /api/lecture-quiz/:subjectSlug/:lectureId
router.get('/:subjectSlug/:lectureId', protect, getLectureQuizzes)

// POST /api/lecture-quiz/submit
router.post('/submit', protect, submitLectureQuiz)

// ── Admin routes ────────────────────────────────────────────────
// GET  /api/lecture-quiz/admin/:subjectSlug/:lectureId
router.get('/admin/:subjectSlug/:lectureId', protect, restrictTo('admin'), adminGetLectureQuizzes)

// POST /api/lecture-quiz/admin
router.post('/admin', protect, restrictTo('admin'), adminCreateLectureQuiz)

// PUT  /api/lecture-quiz/admin/:id
router.put('/admin/:id', protect, restrictTo('admin'), adminUpdateLectureQuiz)

// DELETE /api/lecture-quiz/admin/:id
router.delete('/admin/:id', protect, restrictTo('admin'), adminDeleteLectureQuiz)

export default router
