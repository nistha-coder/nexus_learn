import mongoose from 'mongoose'

const notesSchema = new mongoose.Schema(
  {
    levelId:     { type: Number, required: true, index: true },
    subjectSlug: { type: String, required: true, index: true },
    points:      [{ type: String }],   // array of bullet-point strings
  },
  { timestamps: true }
)

notesSchema.index({ subjectSlug: 1, levelId: 1 }, { unique: true })

const Notes = mongoose.model('Notes', notesSchema)
export default Notes
