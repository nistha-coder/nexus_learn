import jwt from 'jsonwebtoken'

/**
 * notificationSocket.js
 * 
 * Manages the /notifications Socket.IO namespace.
 * - Authenticates users via JWT on connect
 * - Maps userId -> Set of socket IDs for multi-tab support
 * - Exposes emitToUser(userId, event, data) for backend use
 */

// In-memory map: userId (string) -> Set<socketId>
const userSockets = new Map()

/**
 * Register a socket ID for a user.
 */
function addSocket(userId, socketId) {
  if (!userSockets.has(userId)) userSockets.set(userId, new Set())
  userSockets.get(userId).add(socketId)
}

/**
 * Remove a socket ID when it disconnects.
 */
function removeSocket(userId, socketId) {
  const set = userSockets.get(userId)
  if (!set) return
  set.delete(socketId)
  if (set.size === 0) userSockets.delete(userId)
}

/**
 * Emit a notification event to all sockets belonging to a user.
 * Called from controllers/routes after creating notifications.
 * 
 * @param {string} userId
 * @param {string} event  - e.g. 'notification:new'
 * @param {object} data
 */
export function emitToUser(userId, event, data) {
  const ns = global._notificationNamespace
  if (!ns) return
  const set = userSockets.get(String(userId))
  if (!set || set.size === 0) return
  for (const socketId of set) {
    ns.to(socketId).emit(event, data)
  }
}

/**
 * Register the /notifications namespace with Socket.IO.
 * Called once from server.js.
 */
export function registerNotificationHandlers(io) {
  const notifNS = io.of('/notifications')

  // Store namespace reference globally so emitToUser can access it
  global._notificationNamespace = notifNS

  // ── Auth middleware ─────────────────────────────────────────
  notifNS.use((socket, next) => {
    const token = socket.handshake.auth?.token
    if (!token) return next(new Error('Authentication required'))
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      socket.userId = String(decoded.id)
      next()
    } catch {
      next(new Error('Invalid token'))
    }
  })

  // ── Connection handler ──────────────────────────────────────
  notifNS.on('connection', (socket) => {
    const userId = socket.userId
    addSocket(userId, socket.id)

    // Client can request a refresh of current notifications
    socket.on('notifications:refresh', () => {
      // Emit an ack so client knows it can re-fetch via REST
      socket.emit('notifications:refresh_ack')
    })

    socket.on('disconnect', () => {
      removeSocket(userId, socket.id)
    })
  })
}
