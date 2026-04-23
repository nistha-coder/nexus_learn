import { Router } from 'express'
import {
  createContest,
  startContest,
  activateContest,
  requestJoin,
  approveUser,
  getContest,
  getStandings,
  submitAnswer,
  endContest,
  myContests,
  mySubmissions,
} from '../controllers/customContestController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = Router()

// All custom-contest routes require authentication
router.use(protect)

router.get('/my',                    myContests)
router.post('/create',               createContest)
router.post('/start/:id',            startContest)    // draft → waiting (generates join code)
router.post('/activate/:id',         activateContest) // waiting → active (timer starts)
router.post('/join/:code',           requestJoin)
router.post('/approve',              approveUser)
router.get('/:id',                   getContest)
router.get('/:id/standings',         getStandings)
router.post('/:id/submit',           submitAnswer)
router.post('/:id/end',              endContest)
router.get('/:id/my-submissions',    mySubmissions)

export default router
