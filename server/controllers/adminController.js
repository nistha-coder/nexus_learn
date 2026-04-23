import Subject      from '../models/Subject.js'
import Lecture      from '../models/Lecture.js'
import Notes        from '../models/Notes.js'
import Question     from '../models/Question.js'

// ── GET /api/admin/subjects ────────────────────────────────────────────
export const adminGetSubjects = async (req, res, next) => {
  try {
    const subjects = await Subject.find().sort({ order: 1 })
    res.status(200).json({ success: true, data: subjects })
  } catch (err) { next(err) }
}

// ── POST /api/admin/subjects ───────────────────────────────────────────
// Body: {
//   name, description, accentColor, totalCoins,
//   levels: [{
//     title, description, videoUrl,
//     xpReward, coinReward, normalPassPct, cumPassPct,
//     notes: ['...'],
//     questions: [{ questionText, options[], correctIndex, explanation, phase }]
//   }]
// }
export const adminCreateSubject = async (req, res, next) => {
  try {
    const { name, description, accentColor, totalCoins = 0, levels = [] } = req.body

    if (!name) return res.status(400).json({ message: 'Subject name is required' })

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

    const existing = await Subject.findOne({ slug })
    if (existing) return res.status(409).json({ message: 'A subject with this name already exists' })

    const count = await Subject.countDocuments()

    const subject = await Subject.create({
      name, slug,
      description:  description  || '',
      accentColor:  accentColor  || '#00F5FF',
      totalCoins:   Number(totalCoins) || 0,
      totalLevels:  levels.length,
      isPublished:  true,
      order:        count + 1,
    })

    // Create per-level content
    for (let i = 0; i < levels.length; i++) {
      const lvl     = levels[i]
      const levelId = i + 1
      const isFirst = levelId === 1   // level 1 never has cumulative test

      await Lecture.create({
        levelId,
        subjectSlug:   slug,
        videoUrl:      lvl.videoUrl      || '',
        heading:       lvl.title         || `Level ${levelId}`,
        body:          lvl.description   || '',
        xpReward:      Number(lvl.xpReward)      || 10,
        coinReward:    Number(lvl.coinReward)     || 0,
        normalPassPct: Number(lvl.normalPassPct)  || 70,
        cumPassPct:    Number(lvl.cumPassPct)      || 70,
      })

      if (lvl.notes && lvl.notes.length > 0) {
        await Notes.create({ levelId, subjectSlug: slug, points: lvl.notes })
      }

      if (lvl.questions && lvl.questions.length > 0) {
        // For level 1: strip out any cumulative questions — enforced here
        const validQuestions = lvl.questions.filter(q =>
          isFirst ? q.phase !== 'cumulative' : true
        )
        if (validQuestions.length > 0) {
          const docs = validQuestions.map(q => ({
            levelId,
            subjectSlug:  slug,
            phase:        q.phase || 'content_test',
            questionText: q.questionText || '',
            options:      q.options || [],
            correctIndex: q.correctIndex ?? 0,
            explanation:  q.explanation  || '',
            levelSource:  levelId,
          }))
          await Question.insertMany(docs)
        }
      }
    }

    res.status(201).json({ success: true, data: subject })
  } catch (err) { next(err) }
}

// ── PUT /api/admin/subjects/:slug ──────────────────────────────────────
export const adminUpdateSubject = async (req, res, next) => {
  try {
    const { slug } = req.params
    const { name, description, accentColor, totalCoins, isPublished } = req.body
    const subject = await Subject.findOneAndUpdate(
      { slug },
      { name, description, accentColor, totalCoins: Number(totalCoins) || 0, isPublished },
      { new: true, runValidators: true }
    )
    if (!subject) return res.status(404).json({ message: 'Subject not found' })
    res.status(200).json({ success: true, data: subject })
  } catch (err) { next(err) }
}

// ── DELETE /api/admin/subjects/:slug ───────────────────────────────────
export const adminDeleteSubject = async (req, res, next) => {
  try {
    const { slug } = req.params
    const subject = await Subject.findOneAndDelete({ slug })
    if (!subject) return res.status(404).json({ message: 'Subject not found' })
    await Promise.all([
      Lecture.deleteMany({ subjectSlug: slug }),
      Notes.deleteMany({ subjectSlug: slug }),
      Question.deleteMany({ subjectSlug: slug }),
    ])
    res.status(200).json({ success: true, message: 'Subject and all content deleted' })
  } catch (err) { next(err) }
}

// ── GET /api/admin/subjects/:slug/levels ──────────────────────────────
export const adminGetLevelContent = async (req, res, next) => {
  try {
    const { slug } = req.params
    const subject  = await Subject.findOne({ slug })
    if (!subject) return res.status(404).json({ message: 'Subject not found' })

    const totalLevels = subject.totalLevels || 10
    const levelData   = []

    for (let i = 1; i <= totalLevels; i++) {
      const [lecture, notes, ctQuestions, cumQuestions] = await Promise.all([
        Lecture.findOne({ subjectSlug: slug, levelId: i }),
        Notes.findOne({ subjectSlug: slug, levelId: i }),
        Question.find({ subjectSlug: slug, levelId: i, phase: 'content_test' }),
        Question.find({ subjectSlug: slug, levelId: i, phase: 'cumulative'   }),
      ])
      levelData.push({
        levelId: i,
        lecture: lecture ? lecture.toObject() : null,
        notes:   notes   ? notes.toObject()   : null,
        contentTestQuestions: ctQuestions,
        cumulativeQuestions:  cumQuestions,
      })
    }

    res.status(200).json({ success: true, data: { subject, levels: levelData } })
  } catch (err) { next(err) }
}

// ── PUT /api/admin/subjects/:slug/levels/:levelId ─────────────────────
// Upsert lecture metadata + notes + questions for a single level.
// Body: { title, description, videoUrl, xpReward, coinReward,
//         normalPassPct, cumPassPct, notes[], questions[] }
export const adminUpsertLevelContent = async (req, res, next) => {
  try {
    const { slug, levelId } = req.params
    const lvlNum  = parseInt(levelId)
    const isFirst = lvlNum === 1

    const {
      title, description, videoUrl,
      xpReward, coinReward, normalPassPct, cumPassPct,
      notes, questions,
    } = req.body

    await Lecture.findOneAndUpdate(
      { subjectSlug: slug, levelId: lvlNum },
      {
        videoUrl:      videoUrl      || '',
        heading:       title         || `Level ${lvlNum}`,
        body:          description   || '',
        xpReward:      Number(xpReward)      || 10,
        coinReward:    Number(coinReward)     || 0,
        normalPassPct: Number(normalPassPct)  || 70,
        cumPassPct:    Number(cumPassPct)      || 70,
      },
      { upsert: true, new: true }
    )

    if (notes !== undefined) {
      await Notes.findOneAndUpdate(
        { subjectSlug: slug, levelId: lvlNum },
        { points: Array.isArray(notes) ? notes : [] },
        { upsert: true, new: true }
      )
    }

    if (questions !== undefined) {
      // Delete all questions for this level then re-insert
      await Question.deleteMany({ subjectSlug: slug, levelId: lvlNum })
      if (questions.length > 0) {
        // Enforce: level 1 cannot have cumulative questions
        const validQ = questions.filter(q => isFirst ? q.phase !== 'cumulative' : true)
        if (validQ.length > 0) {
          const docs = validQ.map(q => ({
            levelId:      lvlNum,
            subjectSlug:  slug,
            phase:        q.phase        || 'content_test',
            questionText: q.questionText || '',
            options:      q.options      || [],
            correctIndex: q.correctIndex ?? 0,
            explanation:  q.explanation  || '',
            levelSource:  lvlNum,
          }))
          await Question.insertMany(docs)
        }
      }
    }

    res.status(200).json({ success: true, message: 'Level content updated' })
  } catch (err) { next(err) }
}
