import mongoose from 'mongoose'

const customContestSubmissionSchema = new mongoose.Schema(
  {
    userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    contestId: { type: mongoose.Schema.Types.ObjectId, ref: 'CustomContest', required: true },
    problemId: { type: String, required: true },

    // ── Result ────────────────────────────────────────────
    selectedIndex: { type: Number, required: true },
    isCorrect:     { type: Boolean, required: true },
    timeTaken:     { type: Number, default: 0 }, // seconds since contest start

    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
)

// One submission per user per problem per contest
customContestSubmissionSchema.index(
  { contestId: 1, userId: 1, problemId: 1 },
  { unique: true }
)
customContestSubmissionSchema.index({ contestId: 1, userId: 1 })

const CustomContestSubmission = mongoose.model(
  'CustomContestSubmission',
  customContestSubmissionSchema
)
export default CustomContestSubmission
