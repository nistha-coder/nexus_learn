import mongoose from 'mongoose'
import crypto from 'crypto'

const customContestSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },

    // ── Creator (host, does NOT participate) ─────────────
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // ── Problems selected from the global problem bank ───
    // We store problem IDs as strings (matching the problemsData format)
    problemIds: [{ type: String, required: true }],

    // ── Timing ───────────────────────────────────────────
    duration:  { type: Number, required: true, min: 60 }, // seconds
    startTime: { type: Date, default: null },
    endTime:   { type: Date, default: null },

    // ── Lifecycle ────────────────────────────────────────
    // draft   → created, generating join code
    // waiting → join code issued, accepting participants, waiting for host to start
    // active  → host clicked Start, timer running
    // ended   → timer expired or host ended manually
    status: {
      type: String,
      enum: ['draft', 'waiting', 'active', 'ended'],
      default: 'draft',
    },

    // ── Join mechanics ───────────────────────────────────
    joinCode: { type: String, unique: true, sparse: true },

    // ── Participants and request queue ───────────────────
    participants:   [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    pendingRequests:[{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    rejectedUsers:  [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
)

// ── Indexes ──────────────────────────────────────────────
customContestSchema.index({ createdBy: 1 })
customContestSchema.index({ joinCode: 1 })
customContestSchema.index({ status: 1 })

// ── Generate a unique join code ───────────────────────────
customContestSchema.statics.generateJoinCode = function () {
  return crypto.randomBytes(4).toString('hex').toUpperCase() // e.g. "A3F9D2B1"
}

const CustomContest = mongoose.model('CustomContest', customContestSchema)
export default CustomContest
