import Question            from '../models/Question.js'
import LevelProgress       from '../models/LevelProgress.js'
import UserSubjectProgress from '../models/UserSubjectProgress.js'
import User                from '../models/User.js'
import XPHistory           from '../models/XPHistory.js'
import Subject             from '../models/Subject.js'
import Lecture             from '../models/Lecture.js'
import Notes               from '../models/Notes.js'

// ── Static fallback metadata (only used when subject is NOT in DB) ─────
const DSA_LEVEL_META = [
  { levelNumber:1,  title:'Arrays & Memory',    description:'Understand arrays in memory, index operations, time complexity.',       xpReward:10, coinReward:0,  normalPassPct:70, cumPassPct:70 },
  { levelNumber:2,  title:'Linked Lists',        description:'Build singly and doubly linked lists. Insertion, deletion, traversal.', xpReward:12, coinReward:0,  normalPassPct:70, cumPassPct:70 },
  { levelNumber:3,  title:'Stacks',              description:'Master LIFO. Implement stacks for expression evaluation.',               xpReward:12, coinReward:0,  normalPassPct:70, cumPassPct:70 },
  { levelNumber:4,  title:'Queues',              description:'FIFO semantics, circular queues, and dequeues.',                        xpReward:14, coinReward:0,  normalPassPct:70, cumPassPct:70 },
  { levelNumber:5,  title:'Hash Tables',         description:'Hash functions, collision handling. O(1) lookup.',                      xpReward:14, coinReward:0,  normalPassPct:70, cumPassPct:70 },
  { levelNumber:6,  title:'Binary Trees',        description:'Traverse, insert, delete. DFS, BFS, recursive patterns.',              xpReward:16, coinReward:0,  normalPassPct:70, cumPassPct:70 },
  { levelNumber:7,  title:'Heaps',               description:'Min/max heaps, priority queues, heap sort.',                           xpReward:16, coinReward:0,  normalPassPct:70, cumPassPct:70 },
  { levelNumber:8,  title:'Graphs',              description:'Adjacency lists/matrices. BFS, DFS, shortest path.',                   xpReward:18, coinReward:0,  normalPassPct:70, cumPassPct:70 },
  { levelNumber:9,  title:'Dynamic Programming', description:'Memoization, tabulation, classical DP problems.',                     xpReward:18, coinReward:0,  normalPassPct:70, cumPassPct:70 },
  { levelNumber:10, title:'Advanced DSA',        description:'Tries, segment trees, and disjoint sets. Pinnacle of the path.',       xpReward:20, coinReward:100, normalPassPct:70, cumPassPct:70 },
]

const SUBJECT_NAMES = {
  algorithms: 'Algorithms', databases: 'Databases',
  'operating-systems': 'Operating Systems', networks: 'Computer Networks', 'system-design': 'System Design',
}

function getGenericMeta(levelNumber, subjectName) {
  return {
    levelNumber, title: `${subjectName} — Level ${levelNumber}`,
    description: `Level ${levelNumber} of ${subjectName}.`,
    xpReward: 10 + levelNumber, coinReward: 0, normalPassPct: 70, cumPassPct: 70,
  }
}

function getStaticLevelMeta(subjectSlug, levelNumber) {
  if (subjectSlug === 'dsa' || subjectSlug === 'data-structures') {
    return DSA_LEVEL_META[levelNumber - 1] || getGenericMeta(levelNumber, 'Data Structures')
  }
  return getGenericMeta(levelNumber, SUBJECT_NAMES[subjectSlug] || subjectSlug)
}

// ── GET /api/levels/:id  (legacy) ─────────────────────────────────────
export const getLevelById = async (req, res, next) => {
  try {
    const meta = getStaticLevelMeta('data-structures', parseInt(req.params.id))
    res.status(200).json({ success: true, data: { ...meta, id: parseInt(req.params.id) } })
  } catch (err) { next(err) }
}

// ── GET /api/levels/questions/:levelId ────────────────────────────────
export const getQuestionsByLevel = async (req, res, next) => {
  try {
    const { levelId } = req.params
    const { phase, subjectSlug } = req.query
    const filter = { levelId: parseInt(levelId) }
    if (phase)       filter.phase       = phase
    if (subjectSlug) filter.subjectSlug = subjectSlug
    const questions = await Question.find(filter)  // correctIndex included for client-side feedback
    res.status(200).json({ success: true, data: questions })
  } catch (err) { next(err) }
}

// ── GET /api/levels/subject/:slug/questions/:levelNumber ──────────────
export const getQuestionsBySubjectLevel = async (req, res, next) => {
  try {
    const { slug, levelNumber } = req.params
    const { phase } = req.query
    const filter = { levelId: parseInt(levelNumber), subjectSlug: slug }
    if (phase) filter.phase = phase
    const questions = await Question.find(filter)  // correctIndex included for client-side feedback
    res.status(200).json({ success: true, data: questions })
  } catch (err) { next(err) }
}

// ── GET /api/levels/subject/:slug/:levelId/content ────────────────────
// Returns lecture + notes + passingScores for a level (for the LevelPage)
export const getLevelContent = async (req, res, next) => {
  try {
    const { slug, levelId } = req.params
    const lvlNum = parseInt(levelId)
    const isFirst = lvlNum === 1

    const [lecture, notes, subject] = await Promise.all([
      Lecture.findOne({ subjectSlug: slug, levelId: lvlNum }),
      Notes.findOne({ subjectSlug: slug, levelId: lvlNum }),
      Subject.findOne({ slug }),
    ])

    // Count cumulative questions — but level 1 never has cumulative regardless
    const hasCumulativeQuestions = isFirst ? 0 : await Question.countDocuments({
      subjectSlug: slug, levelId: lvlNum, phase: 'cumulative',
    })

    let meta
    if (subject) {
      meta = {
        levelNumber:   lvlNum,
        title:         lecture?.heading     || `Level ${lvlNum}`,
        description:   lecture?.body        || '',
        xpReward:      lecture?.xpReward    ?? 10,
        coinReward:    lecture?.coinReward   ?? 0,
        normalPassPct: lecture?.normalPassPct ?? 70,
        cumPassPct:    lecture?.cumPassPct    ?? 70,
        // Legacy alias used by LevelPage ScoreCard
        passingScore:  lecture?.normalPassPct ?? 70,
        subject:       subject.name,
        accentColor:   subject.accentColor || '#00F5FF',
        hasCumulative: !isFirst && hasCumulativeQuestions > 0,
      }
    } else {
      const fallback = getStaticLevelMeta(slug, lvlNum)
      meta = {
        ...fallback,
        passingScore:  fallback.normalPassPct,
        subject:       SUBJECT_NAMES[slug] || slug,
        accentColor:   '#00F5FF',
        hasCumulative: !isFirst && hasCumulativeQuestions > 0,
      }
    }

    res.status(200).json({
      success: true,
      data: {
        ...meta,
        lectureVideo:   lecture?.videoUrl || '',
        lectureHeading: lecture?.heading  || meta.title,
        lectureBody:    lecture?.body     || `Watch the lecture video for Level ${lvlNum}.`,
        notes:          notes?.points     || [],
      },
    })
  } catch (err) { next(err) }
}

// ── GET /api/levels/subject/:slug/progress ────────────────────────────
export const getSubjectLevelProgress = async (req, res, next) => {
  try {
    const { slug }  = req.params
    const userId    = req.user._id

    const [subjectProg, levelProgressList, subject, lectures] = await Promise.all([
      UserSubjectProgress.findOne({ user: userId, subjectSlug: slug }),
      LevelProgress.find({ user: userId, subjectSlug: slug }),
      Subject.findOne({ slug }),
      Lecture.find({ subjectSlug: slug }),
    ])

    const currentLevel = subjectProg?.level ?? 1
    const TOTAL        = subject?.totalLevels || 10

    const lpMap      = {}
    levelProgressList.forEach(lp => { lpMap[lp.levelId] = lp })
    const lectureMap = {}
    lectures.forEach(l => { lectureMap[l.levelId] = l })

    const colPattern = [1, 2, 1, 0, 1, 2, 1, 0, 1, 1, 1, 2, 1, 0, 1]

    const levels = []
    for (let i = 1; i <= TOTAL; i++) {
      const lec    = lectureMap[i]
      const fallback = getStaticLevelMeta(slug, i)

      const title       = lec?.heading      || fallback.title
      const description = lec?.body         || fallback.description
      const xpReward    = lec?.xpReward     ?? fallback.xpReward
      const coinReward  = lec?.coinReward    ?? fallback.coinReward
      const passingScore = lec?.normalPassPct ?? fallback.normalPassPct

      const lp    = lpMap[i]
      let state   = 'locked'
      if (lp?.passed || i < currentLevel) state = 'completed'
      else if (i === currentLevel)         state = 'active'

      levels.push({
        id: i, levelNumber: i,
        title, description, xpReward, coinReward, passingScore,
        state,
        col:  colPattern[(i - 1) % colPattern.length] ?? 1,
        row:  i - 1,
        connections: i < TOTAL ? [i + 1] : [],
        type: i === TOTAL ? 'boss' : 'standard',
        progress: lp ? {
          phase:               lp.phase,
          lectureCompleted:    lp.lectureCompleted    || false,
          notesCompleted:      lp.notesCompleted      || false,
          testCompleted:       lp.testCompleted       || false,
          cumulativeCompleted: lp.cumulativeCompleted || false,
          contentTestScore:    lp.contentTestScore,
          cumulativeScore:     lp.cumulativeScore,
          passed:              lp.passed,
        } : null,
      })
    }

    res.status(200).json({
      success: true,
      data: {
        levels, currentLevel,
        subjectProgress: {
          xpEarned:        subjectProg?.xpEarned        ?? 0,
          levelsCompleted: subjectProg?.levelsCompleted  ?? 0,
        },
      },
    })
  } catch (err) { next(err) }
}

// ── POST /api/levels/progress/update ─────────────────────────────────
export const updateContentProgress = async (req, res, next) => {
  try {
    const { levelId, subjectSlug, field } = req.body
    const userId = req.user._id

    let progress = await LevelProgress.findOne({ user: userId, levelId: parseInt(levelId), subjectSlug })
    if (!progress) progress = new LevelProgress({ user: userId, levelId: parseInt(levelId), subjectSlug })

    if (field === 'lectureCompleted') progress.lectureCompleted = true
    if (field === 'notesCompleted')   progress.notesCompleted   = true

    if (progress.lectureCompleted && progress.notesCompleted && !progress.testCompleted) {
      progress.phase = 'content_test'
    }

    await progress.save()
    res.status(200).json({ success: true, data: { lectureCompleted: progress.lectureCompleted, notesCompleted: progress.notesCompleted, phase: progress.phase } })
  } catch (err) { next(err) }
}

// ── POST /api/levels/complete ─────────────────────────────────────────
export const completeLevel = async (req, res, next) => {
  try {
    const { levelId, subjectSlug, phase, answers } = req.body
    const userId  = req.user._id
    const lvlNum  = parseInt(levelId)
    const isFirst = lvlNum === 1

    // Reject cumulative submission for level 1
    if (isFirst && phase === 'cumulative') {
      return res.status(400).json({ message: 'Level 1 does not have a cumulative test' })
    }

    const questions = await Question.find({ levelId: lvlNum, subjectSlug, phase }).sort({ _id: 1 })
    if (!questions.length) return res.status(404).json({ message: 'No questions found for this level/phase' })

    const correct = answers.filter((ans, i) => ans !== undefined && ans !== null && ans === questions[i]?.correctIndex).length
    const score   = Math.round((correct / questions.length) * 100)

    // Read passing score from Lecture document (DB-driven)
    const lecture = await Lecture.findOne({ subjectSlug, levelId: lvlNum })
    const normalPassPct = lecture?.normalPassPct ?? 70
    const cumPassPct    = lecture?.cumPassPct    ?? 70
    const passingScore  = phase === 'cumulative' ? cumPassPct : normalPassPct
    const passed        = score >= passingScore

    const xpReward   = lecture?.xpReward   ?? (10 + lvlNum)
    const coinReward  = lecture?.coinReward  ?? 0

    // Check if cumulative exists (only relevant for level > 1)
    const hasCumulative = !isFirst && await Question.countDocuments({ levelId: lvlNum, subjectSlug, phase: 'cumulative' }) > 0

    let progress = await LevelProgress.findOne({ user: userId, levelId: lvlNum, subjectSlug })
    if (!progress) progress = new LevelProgress({ user: userId, levelId: lvlNum, subjectSlug })

    progress.attempts += 1

    if (phase === 'content_test') {
      progress.contentTestScore = score
      progress.testCompleted    = true
      if (passed && !hasCumulative) {
        await _awardAndAdvance(userId, subjectSlug, lvlNum, { xpReward, coinReward }, progress)
      } else if (passed && hasCumulative) {
        progress.phase = 'cumulative'
      } else {
        progress.phase = 'content_test'
      }
    }

    if (phase === 'cumulative') {
      progress.cumulativeScore     = score
      progress.cumulativeCompleted = true
      if (passed) {
        await _awardAndAdvance(userId, subjectSlug, lvlNum, { xpReward, coinReward }, progress)
      }
    }

    await progress.save()

    // Return correctAnswers so frontend can highlight correct options
    // This is safe — answers have already been submitted and stored
    const correctAnswers = questions.map(q => q.correctIndex)

    res.status(200).json({
      success: true,
      data: {
        score, passed, correct, total: questions.length,
        phase, levelCompleted: progress.passed,
        passingScore,
        correctAnswers,   // array of correct option indexes per question
      },
    })
  } catch (err) { next(err) }
}

async function _awardAndAdvance(userId, subjectSlug, lvlNum, meta, progress) {
  const xpReward   = meta.xpReward  || 10
  const coinReward = meta.coinReward || 0
  const alreadyPassed = progress.passed

  progress.passed       = true
  progress.phase        = 'complete'
  progress.xpAwarded    = xpReward
  progress.coinsAwarded = coinReward
  progress.completedAt  = progress.completedAt || new Date()

  if (!alreadyPassed) {
    await User.findByIdAndUpdate(userId, { $inc: { xp: xpReward, coins: coinReward } })
    await UserSubjectProgress.findOneAndUpdate(
      { user: userId, subjectSlug },
      { $inc: { xpEarned: xpReward, levelsCompleted: 1 }, $max: { level: lvlNum + 1 } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
    await XPHistory.create({
      user: userId, amount: xpReward,
      event: `level_complete:${subjectSlug}:${lvlNum}`, earnedAt: new Date(),
    }).catch(() => {})
  } else {
    await UserSubjectProgress.findOneAndUpdate(
      { user: userId, subjectSlug },
      { $max: { level: lvlNum + 1 } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
  }
}

// ── POST /api/levels/seed  — idempotent DSA demo seed ─────────────────
export const seedDemoContent = async (req, res, next) => {
  try {
    const existing = await Question.countDocuments({ subjectSlug: 'data-structures' })
    if (existing > 0) return res.status(200).json({ success: true, message: 'Already seeded', count: existing })
    await seedDSAQuestions()
    const count = await Question.countDocuments({ subjectSlug: 'data-structures' })
    res.status(201).json({ success: true, message: 'DSA questions seeded', count })
  } catch (err) { next(err) }
}

export async function seedDSAQuestions() {
  const existing = await Question.countDocuments({ subjectSlug: 'data-structures' })
  if (existing > 0) return

  const lectureCount = await Lecture.countDocuments({ subjectSlug: 'data-structures' })
  if (lectureCount === 0) {
    await Lecture.insertMany([
      { levelId:1, subjectSlug:'data-structures', videoUrl:'/lectures/level-1.mp4', heading:'Arrays & Memory — Lecture Video',
        body:'Watch the lecture video above to learn about arrays, contiguous memory, indexing, and time complexity.',
        xpReward:10, coinReward:0, normalPassPct:70, cumPassPct:70 },
      { levelId:2, subjectSlug:'data-structures', videoUrl:'/lectures/level-2.mp4', heading:'Linked Lists — Lecture Video',
        body:'Watch the lecture video above to learn about linked list nodes, pointer-based insertion, singly vs doubly linked lists, and time complexity trade-offs.',
        xpReward:12, coinReward:0, normalPassPct:70, cumPassPct:70 },
    ])
  }

  const notesCount = await Notes.countDocuments({ subjectSlug: 'data-structures' })
  if (notesCount === 0) {
    await Notes.insertMany([
      { levelId:1, subjectSlug:'data-structures', points:[
        'An array stores elements at contiguous memory locations. Address formula: address = base + (index × element_size).',
        "Random access is O(1) — the CPU computes any element's address in one arithmetic step, regardless of array size.",
        'Insertion or deletion in the middle of an array is O(n) — every subsequent element must be shifted.',
        'Arrays are zero-indexed in most modern languages: the first element is arr[0], not arr[1].',
        'Memory layout example: if A[0] is at 0x100 and each element is 4 bytes, then A[3] is at 0x100 + 3×4 = 0x10C.',
        'Static arrays allocate memory once at declaration. Dynamic arrays grow by allocating a new block and copying.',
        'Code: const arr = [10, 20, 30]; — arr[0] gives 10 in O(1). Iterating with a for loop is O(n).',
        'Key trade-off: arrays win on O(1) random access but lose on O(n) mid-insertions. Linked lists flip this.',
      ]},
      { levelId:2, subjectSlug:'data-structures', points:[
        "A linked list node stores its data value AND a pointer (reference) to the next node. The last node's pointer is null.",
        'Inserting at the HEAD is O(1) — create a new node, set its next to the current head, update head.',
        'Accessing the k-th element requires traversing k nodes from head — O(k), effectively O(n).',
        'A doubly linked list adds a "prev" pointer to each node, enabling O(1) deletion when you have a direct reference to the node.',
        'No shifting needed for insertions/deletions — just rewire the next/prev pointers of neighbouring nodes.',
        'Arrays vs Linked Lists: Arrays win on O(1) random access; linked lists win on O(1) head insertion and pointer-based deletion.',
        'JS implementation: class Node { constructor(data) { this.data = data; this.next = null; } }',
        'Deleting the tail of a singly linked list (no tail pointer) is O(n) — you must traverse to find the second-to-last node.',
      ]},
    ])
  }

  await Question.insertMany([
    // Level 1 — content_test only (NO cumulative for level 1)
    { levelId:1, subjectSlug:'data-structures', phase:'content_test', levelSource:1, questionText:'What is the time complexity for accessing an element in an array by index?', options:['O(n)','O(log n)','O(1)','O(n²)'], correctIndex:2, explanation:'Arrays store elements contiguously — computed in O(1).', difficulty:'easy', points:10 },
    { levelId:1, subjectSlug:'data-structures', phase:'content_test', levelSource:1, questionText:'What is the time complexity of deleting the first element of an array?', options:['O(1)','O(log n)','O(n)','O(n²)'], correctIndex:2, explanation:'Every subsequent element must shift left — O(n).', difficulty:'easy', points:10 },
    { levelId:1, subjectSlug:'data-structures', phase:'content_test', levelSource:1, questionText:'An integer array starts at address 0x200; each integer is 4 bytes. What is the address of index 3?', options:['0x203','0x20B','0x20C','0x210'], correctIndex:2, explanation:'0x200 + 3×4 = 0x20C.', difficulty:'medium', points:15 },
    { levelId:1, subjectSlug:'data-structures', phase:'content_test', levelSource:1, questionText:'Which array operation is NOT O(1)?', options:['Read element at index 5','Update element at index 2','Insert at the middle','Read the last element'], correctIndex:2, explanation:'Inserting in the middle requires shifting — O(n).', difficulty:'easy', points:10 },
    { levelId:1, subjectSlug:'data-structures', phase:'content_test', levelSource:1, questionText:'Why do arrays offer O(1) random access?', options:['Elements are sorted','A hash table maps each index','Address = base + index × element_size','The OS caches the first element'], correctIndex:2, explanation:'Contiguous storage — one arithmetic operation.', difficulty:'medium', points:10 },
    // Level 2 — content_test
    { levelId:2, subjectSlug:'data-structures', phase:'content_test', levelSource:2, questionText:'What is the time complexity of inserting a node at the HEAD of a singly linked list?', options:['O(n)','O(log n)','O(1)','O(n²)'], correctIndex:2, explanation:'Prepending only updates the head pointer — O(1).', difficulty:'easy', points:10 },
    { levelId:2, subjectSlug:'data-structures', phase:'content_test', levelSource:2, questionText:'What is the time complexity of accessing the k-th node in a singly linked list?', options:['O(1)','O(k)','O(log k)','O(n log n)'], correctIndex:1, explanation:'Must traverse k nodes from head.', difficulty:'easy', points:10 },
    { levelId:2, subjectSlug:'data-structures', phase:'content_test', levelSource:2, questionText:'What does each node in a singly linked list store?', options:['Only its data value','Data and a pointer to the NEXT node','Data and pointers to NEXT and PREV','Only a pointer to next'], correctIndex:1, explanation:'Singly linked list: value + next pointer.', difficulty:'easy', points:10 },
    { levelId:2, subjectSlug:'data-structures', phase:'content_test', levelSource:2, questionText:'Which linked list operation requires O(n) time (singly linked, no tail pointer)?', options:['Insert at head','Delete head node','Find and reach the tail node','Read head value'], correctIndex:2, explanation:'Must traverse all n nodes to reach the tail.', difficulty:'medium', points:15 },
    { levelId:2, subjectSlug:'data-structures', phase:'content_test', levelSource:2, questionText:'Main advantage of a linked list over an array for mid-list insertions?', options:['O(1) random access','Less memory per element','No shifting of elements required','Better CPU cache performance'], correctIndex:2, explanation:'Only pointer rewires needed — no shifting.', difficulty:'medium', points:10 },
    // Level 2 — cumulative (L1 + L2)
    { levelId:2, subjectSlug:'data-structures', phase:'cumulative', levelSource:1, questionText:'[L1] Time complexity of reading element at index 7 from an array of 1000 integers?', options:['O(1)','O(7)','O(1000)','O(log 1000)'], correctIndex:0, explanation:'Array index access is always O(1).', difficulty:'easy', points:10 },
    { levelId:2, subjectSlug:'data-structures', phase:'cumulative', levelSource:1, questionText:'[L1] Which formula calculates the memory address of array element at index i?', options:['base + i','base × i × element_size','base + i × element_size','base - i × element_size'], correctIndex:2, explanation:'Address = base + i × element_size.', difficulty:'medium', points:10 },
    { levelId:2, subjectSlug:'data-structures', phase:'cumulative', levelSource:2, questionText:'[L2] In a doubly linked list, what extra pointer does each node store?', options:['A pointer to the head','A pointer to the previous node','A pointer to a random node','Two next pointers'], correctIndex:1, explanation:'Doubly linked list adds a prev pointer.', difficulty:'easy', points:10 },
    { levelId:2, subjectSlug:'data-structures', phase:'cumulative', levelSource:2, questionText:'[L2] Time complexity of deleting the TAIL node of a singly linked list (no tail pointer)?', options:['O(1)','O(log n)','O(n)','O(n²)'], correctIndex:2, explanation:'Must traverse to second-to-last node — O(n).', difficulty:'medium', points:15 },
    { levelId:2, subjectSlug:'data-structures', phase:'cumulative', levelSource:1, questionText:'[L1 vs L2] Which data structure supports O(1) random access by index?', options:['Singly linked list','Doubly linked list','Array','Both'], correctIndex:2, explanation:'Only arrays offer O(1) random access.', difficulty:'easy', points:10 },
    { levelId:2, subjectSlug:'data-structures', phase:'cumulative', levelSource:2, questionText:'[L2] Given a pointer to a node, inserting a new node AFTER it takes:', options:['O(n)','O(log n)','O(1)','O(n²)'], correctIndex:2, explanation:'Only two pointer updates needed — O(1).', difficulty:'medium', points:10 },
  ])
}
