import LectureQuiz        from '../models/LectureQuiz.js'
import LectureQuizAttempt from '../models/LectureQuizAttempt.js'

// ── GET /api/lecture-quiz/:subjectSlug/:lectureId ────────────────
// Returns all quiz questions for a lecture, annotated with whether
// the current user has already answered each one.
export const getLectureQuizzes = async (req, res, next) => {
  try {
    const { subjectSlug, lectureId } = req.params
    const userId = req.user._id

    const quizzes = await LectureQuiz.find({
      subjectSlug,
      lectureId: parseInt(lectureId),
    }).sort({ timestamp: 1 })

    if (!quizzes.length) return res.status(200).json({ success: true, data: [] })

    const quizIds = quizzes.map(q => q._id)
    const attempts = await LectureQuizAttempt.find({
      user:   userId,
      quizId: { $in: quizIds },
    })

    const attemptMap = {}
    for (const a of attempts) {
      attemptMap[a.quizId.toString()] = a
    }

    const data = quizzes.map(q => {
      const attempt = attemptMap[q._id.toString()]
      return {
        _id:          q._id,
        timestamp:    q.timestamp,
        question:     q.question,
        options:      q.options,
        timerSeconds: q.timerSeconds,
        correctIndex: attempt ? q.correctIndex : undefined,  // reveal only if answered
        explanation:  attempt ? q.explanation  : undefined,
        attempted:    !!attempt,
        isCorrect:    attempt ? attempt.isCorrect      : undefined,
        selectedIndex: attempt ? attempt.selectedIndex : undefined,
      }
    })

    res.status(200).json({ success: true, data })
  } catch (err) { next(err) }
}

// ── POST /api/lecture-quiz/submit ────────────────────────────────
// Body: { quizId, selectedIndex }
export const submitLectureQuiz = async (req, res, next) => {
  try {
    const userId = req.user._id
    const { quizId, selectedIndex } = req.body

    if (selectedIndex === undefined || selectedIndex === null) {
      return res.status(400).json({ message: 'selectedIndex is required' })
    }

    const quiz = await LectureQuiz.findById(quizId)
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' })

    // Idempotent — if already attempted return the stored result
    const existing = await LectureQuizAttempt.findOne({ user: userId, quizId })
    if (existing) {
      return res.status(200).json({
        success: true,
        data: {
          isCorrect:    existing.isCorrect,
          correctIndex: quiz.correctIndex,
          explanation:  quiz.explanation,
          alreadyAnswered: true,
        },
      })
    }

    const isCorrect = Number(selectedIndex) === quiz.correctIndex

    await LectureQuizAttempt.create({
      user: userId,
      quizId,
      selectedIndex: Number(selectedIndex),
      isCorrect,
    })

    res.status(200).json({
      success: true,
      data: {
        isCorrect,
        correctIndex: quiz.correctIndex,
        explanation:  quiz.explanation,
        alreadyAnswered: false,
      },
    })
  } catch (err) { next(err) }
}

// ── Admin: GET /api/admin/lecture-quiz/:subjectSlug/:lectureId ───
export const adminGetLectureQuizzes = async (req, res, next) => {
  try {
    const { subjectSlug, lectureId } = req.params
    const quizzes = await LectureQuiz.find({
      subjectSlug,
      lectureId: parseInt(lectureId),
    }).sort({ timestamp: 1 })
    res.status(200).json({ success: true, data: quizzes })
  } catch (err) { next(err) }
}

// ── Admin: POST /api/admin/lecture-quiz ─────────────────────────
// Body: { subjectSlug, lectureId, timestamp, question, options[], correctIndex, explanation, timerSeconds }
export const adminCreateLectureQuiz = async (req, res, next) => {
  try {
    const { subjectSlug, lectureId, timestamp, question, options, correctIndex, explanation, timerSeconds } = req.body

    if (!subjectSlug || !lectureId || timestamp === undefined || !question || !options || correctIndex === undefined) {
      return res.status(400).json({ message: 'subjectSlug, lectureId, timestamp, question, options, and correctIndex are all required' })
    }
    if (!Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ message: 'options must be an array with at least 2 items' })
    }
    if (Number(correctIndex) >= options.length) {
      return res.status(400).json({ message: 'correctIndex out of range' })
    }

    const quiz = await LectureQuiz.create({
      subjectSlug,
      lectureId:    parseInt(lectureId),
      timestamp:    Number(timestamp),
      question,
      options,
      correctIndex: Number(correctIndex),
      explanation:  explanation || '',
      timerSeconds: Number(timerSeconds) || 20,
    })

    res.status(201).json({ success: true, data: quiz })
  } catch (err) { next(err) }
}

// ── Admin: PUT /api/admin/lecture-quiz/:id ──────────────────────
export const adminUpdateLectureQuiz = async (req, res, next) => {
  try {
    const { id } = req.params
    const { timestamp, question, options, correctIndex, explanation, timerSeconds } = req.body

    if (options && (correctIndex === undefined || Number(correctIndex) >= options.length)) {
      return res.status(400).json({ message: 'correctIndex required and must be in range' })
    }

    const quiz = await LectureQuiz.findByIdAndUpdate(
      id,
      { timestamp, question, options, correctIndex: Number(correctIndex), explanation, timerSeconds: Number(timerSeconds) || 20 },
      { new: true, runValidators: true }
    )
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' })
    res.status(200).json({ success: true, data: quiz })
  } catch (err) { next(err) }
}

// ── Admin: DELETE /api/admin/lecture-quiz/:id ───────────────────
export const adminDeleteLectureQuiz = async (req, res, next) => {
  try {
    const { id } = req.params
    const quiz = await LectureQuiz.findByIdAndDelete(id)
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' })
    // Clean up attempts
    await LectureQuizAttempt.deleteMany({ quizId: id })
    res.status(200).json({ success: true, message: 'Deleted' })
  } catch (err) { next(err) }
}
