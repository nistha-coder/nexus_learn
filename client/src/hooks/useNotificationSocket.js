/**
 * useNotificationSocket.js
 *
 * Connects to the /notifications Socket.IO namespace.
 * - Receives real-time notification:new events → prepends to list + increments unread
 * - Calls loadNotifs() via ref when server acks a refresh request
 * - Gracefully handles connect errors (REST fallback still works)
 */

import { useEffect, useRef, useCallback } from 'react'
import { io } from 'socket.io-client'

// Resolve server base URL: strip /api suffix from VITE_API_URL if present
function getServerUrl() {
  const base = import.meta.env.VITE_API_URL || ''
  if (base) return base.replace(/\/api\/?$/, '')
  // In dev with Vite proxy, socket connects directly to the backend port
  return 'http://localhost:5000'
}

/**
 * @param {string|null} token         — JWT token; pass null to skip connecting
 * @param {Array}       notifs        — current notifs array (used for dedup check)
 * @param {Function}    setNotifs     — state setter for notifs
 * @param {Ref}         loadNotifsRef — ref to the loadNotifs() async function
 */
export function useNotificationSocket(token, notifs, setNotifs, loadNotifsRef) {
  const socketRef = useRef(null)

  // Stable prepend function — avoids re-creating the effect on every render
  const prependNotif = useCallback((newNotif) => {
    setNotifs(prev => {
      // Deduplicate by id
      if (prev.some(n => n.id === newNotif.id)) return prev
      return [newNotif, ...prev]
    })
  }, [setNotifs])

  useEffect(() => {
    if (!token) return

    const SERVER_URL = getServerUrl()

    const socket = io(`${SERVER_URL}/notifications`, {
      auth:                { token },
      transports:          ['websocket', 'polling'],
      reconnectionAttempts: 8,
      reconnectionDelay:   1500,
      timeout:             10000,
    })

    socketRef.current = socket

    socket.on('connect', () => {
      // On reconnect, ask server to ack so we can re-fetch latest state
      socket.emit('notifications:refresh')
    })

    // New real-time notification from backend (e.g. friend request, fight invite)
    socket.on('notification:new', (notif) => {
      prependNotif(notif)
      // Also trigger a full REST reload to sync any we may have missed
      if (loadNotifsRef?.current) {
        loadNotifsRef.current()
      }
    })

    // Server acknowledged refresh request → re-fetch via REST to get full list
    socket.on('notifications:refresh_ack', () => {
      if (loadNotifsRef?.current) {
        loadNotifsRef.current()
      }
    })

    socket.on('connect_error', (err) => {
      // Non-fatal — REST polling fallback is not needed since we have initial load
      console.warn('[NotifSocket] connection error:', err.message)
    })

    socket.on('disconnect', (reason) => {
      if (reason === 'io server disconnect') {
        // Server intentionally disconnected (e.g. token expired) — don't reconnect
        socket.off()
      }
    })

    return () => {
      socket.off()
      socket.disconnect()
      socketRef.current = null
    }
  }, [token, prependNotif]) // loadNotifsRef is a ref, stable across renders

  return socketRef
}
