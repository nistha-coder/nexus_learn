import mongoose from 'mongoose'

/**
 * LectureQuiz — stores timestamp-triggered quiz questions for lecture videos.
 *
 * One document per question. A lecture can have multiple questions at
 * different timestamps.
 */
const lectureQuizSchema = new mongoose.Schema(
  {
    lectureId:   { type: Number, required: true },  // matches Lecture.levelId
    subjectSlug: { type: String, required: true },  // matches Lecture.subjectSlug

    timestamp:     { type: Number, required: true },  // seconds into video
    question:      { type: String, required: true },
    options:       { type: [String], required: true, validate: v => v.length >= 2 },
    correctIndex:  { type: Number, required: true, min: 0 },
    explanation:   { type: String, default: '' },
    timerSeconds:  { type: Number, default: 20 },  // countdown timer
  },
  { timestamps: true }
)

lectureQuizSchema.index({ subjectSlug: 1, lectureId: 1 })

export default mongoose.model('LectureQuiz', lectureQuizSchema)
