import { Router } from 'express'
import {
  adminGetSubjects,
  adminCreateSubject,
  adminUpdateSubject,
  adminDeleteSubject,
  adminGetLevelContent,
  adminUpsertLevelContent,
} from '../controllers/adminController.js'
import { protect, restrictTo } from '../middleware/authMiddleware.js'

const router = Router()

// All admin routes require auth + admin role
router.use(protect, restrictTo('admin'))

router.get('/subjects',                          adminGetSubjects)
router.post('/subjects',                         adminCreateSubject)
router.put('/subjects/:slug',                    adminUpdateSubject)
router.delete('/subjects/:slug',                 adminDeleteSubject)
router.get('/subjects/:slug/levels',             adminGetLevelContent)
router.put('/subjects/:slug/levels/:levelId',    adminUpsertLevelContent)

export default router
