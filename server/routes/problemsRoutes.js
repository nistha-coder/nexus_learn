import { Router } from 'express'
import {
  recordProblemSolve,
  getProblemProgress,
  getStreakCalendar,
  getXPHistory,
  getSolvedProblemIds,
} from '../controllers/problemsController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = Router()
router.use(protect)

// ── Problem solve tracking ────────────────────────────────
router.post('/problems/solve',            recordProblemSolve)
router.get('/problems/progress',          getProblemProgress)
router.get('/problems/streak-calendar',   getStreakCalendar)

// ── Solved IDs sync ──────────────────────────────────────
router.get('/problems/solved-ids',        getSolvedProblemIds)

// ── XP history graph ──────────────────────────────────────
router.get('/user/xp-history',            getXPHistory)

export default router
