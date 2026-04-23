import api from '@services/api'

const BASE = '/custom-contests'

export const customContestApi = {
  // Create a new contest (draft)
  create: (data) => api.post(`${BASE}/create`, data),

  // Start a draft contest → moves to 'waiting', generates join code
  start: (id) => api.post(`${BASE}/start/${id}`),

  // Host activates contest: waiting → active, timer begins
  activate: (id) => api.post(`${BASE}/activate/${id}`),

  // Request to join via code
  join: (code) => api.post(`${BASE}/join/${code}`),

  // Creator approves/rejects a pending user
  approve: (contestId, userId, approve) =>
    api.post(`${BASE}/approve`, { contestId, userId, approve }),

  // Get contest details
  get: (id) => api.get(`${BASE}/${id}`),

  // Get live standings
  getStandings: (id) => api.get(`${BASE}/${id}/standings`),

  // Submit an answer
  submit: (id, payload) => api.post(`${BASE}/${id}/submit`, payload),

  // End a contest manually
  end: (id) => api.post(`${BASE}/${id}/end`),

  // Get my contests (created + participated)
  myContests: () => api.get(`${BASE}/my`),

  // Get my submissions for a contest
  mySubmissions: (id) => api.get(`${BASE}/${id}/my-submissions`),
}
