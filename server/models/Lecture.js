import mongoose from 'mongoose'

const lectureSchema = new mongoose.Schema(
  {
    levelId:        { type: Number, required: true, index: true },
    subjectSlug:    { type: String, required: true, index: true },
    videoUrl:       { type: String, default: '' },
    heading:        { type: String, default: '' },
    body:           { type: String, default: '' },
    // Per-level admin-controlled values
    xpReward:       { type: Number, default: 10 },
    coinReward:     { type: Number, default: 0  },
    normalPassPct:  { type: Number, default: 70 },  // passing % for content test
    cumPassPct:     { type: Number, default: 70 },  // passing % for cumulative test
  },
  { timestamps: true }
)

lectureSchema.index({ subjectSlug: 1, levelId: 1 }, { unique: true })

const Lecture = mongoose.model('Lecture', lectureSchema)
export default Lecture
