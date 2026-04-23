import mongoose from 'mongoose'

/**
 * LectureQuizAttempt — records whether a user has answered a lecture quiz.
 * Prevents re-triggering on video seek / refresh.
 */
const lectureQuizAttemptSchema = new mongoose.Schema(
  {
    user:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    quizId:       { type: mongoose.Schema.Types.ObjectId, ref: 'LectureQuiz', required: true },
    selectedIndex: { type: Number, required: true },
    isCorrect:    { type: Boolean, required: true },
    answeredAt:   { type: Date, default: Date.now },
  },
  { timestamps: false }
)

// One attempt per user per quiz
lectureQuizAttemptSchema.index({ user: 1, quizId: 1 }, { unique: true })

export default mongoose.model('LectureQuizAttempt', lectureQuizAttemptSchema)
