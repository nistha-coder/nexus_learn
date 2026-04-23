import CustomContest from '../models/CustomContest.js'
import CustomContestSubmission from '../models/CustomContestSubmission.js'
import User from '../models/User.js'

// ── Helpers ───────────────────────────────────────────────

function computeStandings(participants, submissions) {
  const map = {}
  for (const uid of participants) {
    map[uid.toString()] = { userId: uid, solved: 0, penalty: 0 }
  }
  for (const sub of submissions) {
    const key = sub.userId.toString()
    if (!map[key]) continue
    if (sub.isCorrect) {
      map[key].solved += 1
      map[key].penalty += sub.timeTaken
    }
  }
  const standings = Object.values(map).sort((a, b) => {
    if (b.solved !== a.solved) return b.solved - a.solved
    return a.penalty - b.penalty
  })
  return standings.map((s, i) => ({ ...s, rank: i + 1 }))
}

// ─────────────────────────────────────────────────────────
// POST /api/custom-contests/create
// Body: { title, problemIds[], duration }
// ─────────────────────────────────────────────────────────
export const createContest = async (req, res, next) => {
  try {
    const { title, problemIds, duration } = req.body
    const createdBy = req.user._id

    if (!title || !problemIds?.length || !duration) {
      return res.status(400).json({ message: 'title, problemIds, and duration are required' })
    }
    if (problemIds.length < 1 || problemIds.length > 20) {
      return res.status(400).json({ message: 'Select between 1 and 20 problems' })
    }
    if (duration < 60 || duration > 18000) {
      return res.status(400).json({ message: 'Duration must be between 1 minute and 5 hours' })
    }

    const contest = await CustomContest.create({
      title,
      createdBy,
      problemIds,
      duration,
      status: 'draft',
    })

    res.status(201).json({ success: true, data: contest })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// POST /api/custom-contests/start/:id
// Moves contest from draft → waiting and generates the join code.
// This is called immediately after creation so the host can share
// the link and approve participants BEFORE the timer starts.
// ─────────────────────────────────────────────────────────
export const startContest = async (req, res, next) => {
  try {
    const contest = await CustomContest.findById(req.params.id)
    if (!contest) return res.status(404).json({ message: 'Contest not found' })
    if (contest.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the creator can do this' })
    }
    if (contest.status !== 'draft') {
      return res.status(400).json({ message: 'Contest already opened or ended' })
    }

    // Generate a unique join code
    let joinCode
    let attempts = 0
    do {
      joinCode = CustomContest.generateJoinCode()
      const exists = await CustomContest.findOne({ joinCode })
      if (!exists) break
      attempts++
    } while (attempts < 10)

    // Move to waiting — NOT active. Timer has NOT started yet.
    contest.status   = 'waiting'
    contest.joinCode = joinCode
    // startTime / endTime remain null until host clicks "Start Contest"
    await contest.save()

    res.status(200).json({ success: true, data: contest })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// POST /api/custom-contests/activate/:id
// Host explicitly starts the contest: waiting → active.
// This is when the timer begins.
// ─────────────────────────────────────────────────────────
export const activateContest = async (req, res, next) => {
  try {
    const contest = await CustomContest.findById(req.params.id)
    if (!contest) return res.status(404).json({ message: 'Contest not found' })
    if (contest.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the creator can start this contest' })
    }
    if (contest.status !== 'waiting') {
      return res.status(400).json({ message: 'Contest must be in waiting state to start' })
    }
    if (contest.participants.length === 0) {
      return res.status(400).json({ message: 'Approve at least 1 participant before starting' })
    }

    const startTime = new Date()
    const endTime   = new Date(startTime.getTime() + contest.duration * 1000)

    contest.status    = 'active'
    contest.startTime = startTime
    contest.endTime   = endTime
    await contest.save()

    res.status(200).json({ success: true, data: contest })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// POST /api/custom-contests/join/:code
// ─────────────────────────────────────────────────────────
export const requestJoin = async (req, res, next) => {
  try {
    const contest = await CustomContest.findOne({ joinCode: req.params.code })
    if (!contest) return res.status(404).json({ message: 'Contest not found — check your join code' })
    if (contest.status !== 'waiting' && contest.status !== 'active') {
      return res.status(400).json({ message: 'This contest is not accepting join requests' })
    }

    const userId = req.user._id
    const uid    = userId.toString()

    // Creator cannot join
    if (contest.createdBy.toString() === uid) {
      return res.status(400).json({ message: 'Contest creator cannot participate' })
    }

    // Already a participant
    if (contest.participants.some(p => p.toString() === uid)) {
      return res.status(200).json({ success: true, status: 'approved', data: contest })
    }

    // Already pending
    if (contest.pendingRequests.some(p => p.toString() === uid)) {
      return res.status(200).json({ success: true, status: 'pending' })
    }

    // Was rejected
    if (contest.rejectedUsers.some(p => p.toString() === uid)) {
      return res.status(403).json({ message: 'Your join request was rejected' })
    }

    // Add to pending
    contest.pendingRequests.push(userId)
    await contest.save()

    res.status(200).json({ success: true, status: 'pending' })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// POST /api/custom-contests/approve
// Body: { contestId, userId, approve: true/false }
// ─────────────────────────────────────────────────────────
export const approveUser = async (req, res, next) => {
  try {
    const { contestId, userId, approve } = req.body
    const contest = await CustomContest.findById(contestId)
    if (!contest) return res.status(404).json({ message: 'Contest not found' })
    if (contest.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the creator can approve users' })
    }

    // Remove from pending
    contest.pendingRequests = contest.pendingRequests.filter(
      p => p.toString() !== userId.toString()
    )

    if (approve) {
      if (!contest.participants.some(p => p.toString() === userId.toString())) {
        contest.participants.push(userId)
      }
    } else {
      if (!contest.rejectedUsers.some(p => p.toString() === userId.toString())) {
        contest.rejectedUsers.push(userId)
      }
    }

    await contest.save()
    res.status(200).json({ success: true, data: { approved: approve } })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// GET /api/custom-contests/:id
// ─────────────────────────────────────────────────────────
export const getContest = async (req, res, next) => {
  try {
    const contest = await CustomContest.findById(req.params.id)
      .populate('createdBy', 'username avatar')
      .populate('participants', 'username avatar level')
      .populate('pendingRequests', 'username avatar')

    if (!contest) return res.status(404).json({ message: 'Contest not found' })

    // Only creator and approved participants can see full details
    const uid = req.user._id.toString()
    const isCreator     = contest.createdBy._id.toString() === uid
    const isParticipant = contest.participants.some(p => p._id.toString() === uid)

    if (!isCreator && !isParticipant) {
      // Return limited info so they can see it exists
      return res.status(200).json({
        success: true,
        data: {
          _id: contest._id,
          title: contest.title,
          status: contest.status,
          joinCode: contest.joinCode,
          duration: contest.duration,
          problemCount: contest.problemIds.length,
          createdBy: contest.createdBy,
        },
        accessLevel: 'limited',
      })
    }

    // Auto-end if past endTime (only relevant when active)
    if (contest.status === 'active' && contest.endTime && new Date() > contest.endTime) {
      contest.status = 'ended'
      await contest.save()
    }

    res.status(200).json({ success: true, data: contest, accessLevel: isCreator ? 'creator' : 'participant' })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// GET /api/custom-contests/:id/standings
// ─────────────────────────────────────────────────────────
export const getStandings = async (req, res, next) => {
  try {
    const contest = await CustomContest.findById(req.params.id)
      .populate('participants', 'username avatar level')

    if (!contest) return res.status(404).json({ message: 'Contest not found' })

    const uid = req.user._id.toString()
    const isCreator     = contest.createdBy.toString() === uid
    const isParticipant = contest.participants.some(p => p._id.toString() === uid)

    if (!isCreator && !isParticipant) {
      return res.status(403).json({ message: 'Access denied' })
    }

    const submissions = await CustomContestSubmission.find({ contestId: contest._id })

    const rawStandings = computeStandings(
      contest.participants.map(p => p._id),
      submissions
    )

    // Enrich with user info
    const participantMap = {}
    for (const p of contest.participants) {
      participantMap[p._id.toString()] = p
    }

    const enriched = rawStandings.map(s => {
      const user = participantMap[s.userId.toString()]
      return {
        rank:     s.rank,
        userId:   s.userId,
        username: user?.username || 'Unknown',
        avatar:   user?.avatar || 'default',
        level:    user?.level || 1,
        solved:   s.solved,
        penalty:  s.penalty,
        total:    contest.problemIds.length,
      }
    })

    // Contest meta for timer
    res.status(200).json({
      success: true,
      data: enriched,
      meta: {
        status:       contest.status,
        startTime:    contest.startTime,
        endTime:      contest.endTime,
        duration:     contest.duration,
        totalProblems: contest.problemIds.length,
      },
    })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// POST /api/custom-contests/:id/submit
// Body: { problemId, selectedIndex, timeTaken }
// ─────────────────────────────────────────────────────────
export const submitAnswer = async (req, res, next) => {
  try {
    const { problemId, selectedIndex, timeTaken, correctIndex } = req.body
    const userId = req.user._id

    const contest = await CustomContest.findById(req.params.id)
    if (!contest) return res.status(404).json({ message: 'Contest not found' })

    if (contest.status !== 'active') {
      return res.status(400).json({ message: 'Contest is not active' })
    }
    if (contest.endTime && new Date() > contest.endTime) {
      contest.status = 'ended'
      await contest.save()
      return res.status(400).json({ message: 'Contest has ended' })
    }

    const uid = userId.toString()
    const isParticipant = contest.participants.some(p => p.toString() === uid)
    if (!isParticipant) {
      return res.status(403).json({ message: 'You are not a participant in this contest' })
    }

    if (!contest.problemIds.includes(problemId)) {
      return res.status(400).json({ message: 'Problem is not part of this contest' })
    }

    // Check for duplicate submission
    const existing = await CustomContestSubmission.findOne({
      contestId: contest._id, userId, problemId,
    })
    if (existing) {
      return res.status(409).json({ message: 'Already submitted for this problem' })
    }

    // correctIndex is passed from the frontend (since problems live in frontend data)
    const isCorrect = typeof correctIndex === 'number' && selectedIndex === correctIndex

    await CustomContestSubmission.create({
      userId,
      contestId: contest._id,
      problemId,
      selectedIndex,
      isCorrect,
      timeTaken: timeTaken || 0,
    })

    res.status(200).json({ success: true, data: { isCorrect } })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// POST /api/custom-contests/:id/end
// ─────────────────────────────────────────────────────────
export const endContest = async (req, res, next) => {
  try {
    const contest = await CustomContest.findById(req.params.id)
    if (!contest) return res.status(404).json({ message: 'Contest not found' })
    if (contest.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the creator can end this contest' })
    }
    if (contest.status === 'ended') {
      return res.status(200).json({ success: true, message: 'Contest already ended' })
    }

    contest.status  = 'ended'
    contest.endTime = new Date()
    await contest.save()

    res.status(200).json({ success: true, data: contest })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// GET /api/custom-contests/my
// Returns contests created by or participated in by the user
// ─────────────────────────────────────────────────────────
export const myContests = async (req, res, next) => {
  try {
    const userId = req.user._id
    const contests = await CustomContest.find({
      $or: [{ createdBy: userId }, { participants: userId }],
    })
      .populate('createdBy', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(20)

    res.status(200).json({ success: true, data: contests })
  } catch (err) { next(err) }
}

// ─────────────────────────────────────────────────────────
// GET /api/custom-contests/:id/my-submissions
// Returns the calling user's submissions for a contest
// ─────────────────────────────────────────────────────────
export const mySubmissions = async (req, res, next) => {
  try {
    const subs = await CustomContestSubmission.find({
      contestId: req.params.id,
      userId: req.user._id,
    })
    res.status(200).json({ success: true, data: subs })
  } catch (err) { next(err) }
}
