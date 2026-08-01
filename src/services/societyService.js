/**
 * =============================================================================
 * 🏘️ SOCIETY SERVICE — Announcements, Complaints, Documents, Notifications
 * =============================================================================
 */

import apiClient from './api';

export const societyService = {
  // ── Announcements ───────────────────────────────────────────────────────────
  /** GET /api/announcements/ — list all announcements for user's building */
  getAnnouncements: async () => {
    const { data } = await apiClient.get('/announcements/');
    return data;
  },

  /** POST /api/announcements/ — create a new announcement (admin only) */
  createAnnouncement: async (announcementData) => {
    const { data } = await apiClient.post('/announcements/', announcementData);
    return data;
  },

  /** DELETE /api/announcements/{id}/ — remove an announcement */
  deleteAnnouncement: async (id) => {
    await apiClient.delete(`/announcements/${id}/`);
  },

  // ── Complaints ──────────────────────────────────────────────────────────────
  /** GET /api/complaints/ — list complaints (role-scoped by backend) */
  getComplaints: async () => {
    const { data } = await apiClient.get('/complaints/');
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

  /** DELETE /api/complaints/{id}/ — remove a complaint */
  deleteComplaint: async (id) => {
    await apiClient.delete(`/complaints/${id}/`);
  },

  // ── Documents ───────────────────────────────────────────────────────────────
  /** GET /api/documents/ — list society documents */
  getDocuments: async () => {
    const { data } = await apiClient.get('/documents/');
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
   * GET /api/notifications/ — list notifications with optional filters.
   * @param {{seen?: boolean, ordering?: string}} params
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
