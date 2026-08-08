/**
 * =============================================================================
 * 🏘️ SOCIETY SERVICE — Announcements, Complaints, Documents, Notifications
 * =============================================================================
 * All methods use the shared apiClient (auto-injects token + handles 401 refresh).
 * List methods accept a params object: { limit, offset, ...filters }
 * =============================================================================
 */

import apiClient from './api';

export const societyService = {
  // ── Announcements ───────────────────────────────────────────────────────────
  /** GET /api/announcements/ — paginated list for user's building
   *  @param {{ limit?: number, offset?: number }} params
   */
  getAnnouncements: async (params = {}) => {
    const { data } = await apiClient.get('/announcements/', { params });
    return data;
  },

  /** POST /api/announcements/ — create announcement (admin only) */
  createAnnouncement: async (announcementData) => {
    const { data } = await apiClient.post('/announcements/', announcementData);
    return data;
  },

  /** PUT /api/announcements/{id}/ — update an announcement (admin only) */
  updateAnnouncement: async (id, announcementData) => {
    const { data } = await apiClient.put(`/announcements/${id}/`, announcementData);
    return data;
  },

  /** DELETE /api/announcements/{id}/ — remove an announcement */
  deleteAnnouncement: async (id) => {
    await apiClient.delete(`/announcements/${id}/`);
  },

  // ── Complaints ──────────────────────────────────────────────────────────────
  /** GET /api/complaints/ — paginated list (role-scoped by backend)
   *  @param {{ limit?: number, offset?: number, status?: string }} params
   */
  getComplaints: async (params = {}) => {
    const { data } = await apiClient.get('/complaints/', { params });
    return data;
  },

  /** POST /api/complaints/ — submit a new complaint */
  createComplaint: async (complaintData) => {
    const { data } = await apiClient.post('/complaints/', complaintData);
    return data;
  },

  /**
   * PATCH /api/complaints/{id}/ — update complaint status (admin only).
   * @param {number} id - complaint ID
   * @param {'open'|'in_progress'|'resolved'} newStatus
   */
  updateComplaintStatus: async (id, newStatus) => {
    const { data } = await apiClient.patch(`/complaints/${id}/`, {
      status: newStatus,
    });
    return data;
  },

  updateComplaint: async (id, payload) => {
    const { data } = await apiClient.patch(`/complaints/${id}/`, payload);
    return data;
  },

  addComplaintComment: async (commentData) => {
    const { data } = await apiClient.post('/complaint-comments/', commentData);
    return data;
  },

  /** DELETE /api/complaints/{id}/ — remove a complaint */
  deleteComplaint: async (id) => {
    await apiClient.delete(`/complaints/${id}/`);
  },

  // ── Documents ───────────────────────────────────────────────────────────────
  /** GET /api/documents/ — paginated list of society documents
   *  @param {{ limit?: number, offset?: number }} params
   */
  getDocuments: async (params = {}) => {
    const { data } = await apiClient.get('/documents/', { params });
    return data;
  },

  /** POST /api/documents/ — upload a society document (multipart) */
  uploadDocument: async (formData) => {
    const { data } = await apiClient.post('/documents/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  /** DELETE /api/documents/{id}/ — remove a document */
  deleteDocument: async (id) => {
    await apiClient.delete(`/documents/${id}/`);
  },

  // ── Notifications ───────────────────────────────────────────────────────────
  /**
   * GET /api/notifications/ — paginated notifications with optional filters.
   * @param {{ limit?: number, offset?: number, seen?: boolean, income__status?: string }} params
   */
  getNotifications: async (params = {}) => {
    const { data } = await apiClient.get('/notifications/', { params });
    return data;
  },

  /**
   * GET /api/notifications/{id}/ — fetch a single notification (marks as seen on backend).
   * @param {number} id
   */
  getNotification: async (id) => {
    const { data } = await apiClient.get(`/notifications/${id}/`);
    return data;
  },

  /**
   * PATCH /api/notifications/{id}/ — explicitly mark a notification as seen.
   * @param {number} id
   */
  markNotificationSeen: async (id) => {
    const { data } = await apiClient.patch(`/notifications/${id}/`, { seen: true });
    return data;
  },
};

export default societyService;

