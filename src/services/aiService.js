/**
 * =============================================================================
 * 🤖 AI SERVICE — Chat & Financial Report Generation
 * =============================================================================
 * BUGFIX: Backend expects {query} field, NOT {message}. Fixed here.
 * Session ID is persisted in localStorage for conversation continuity.
 * =============================================================================
 */

import apiClient from './api';

// Generate or retrieve a persistent session ID per browser session
const getSessionId = () => {
  let sessionId = sessionStorage.getItem('ai_session_id');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    sessionStorage.setItem('ai_session_id', sessionId);
  }
  return sessionId;
};

export const aiService = {
  /**
   * POST /api/ai/chat/ — send a chat message to the LangGraph AI agent.
   * @param {string} query - The user's message/question
   * @returns {Promise<{answer: string}>}
   */
  sendChatMessage: async (query) => {
    const { data } = await apiClient.post('/ai/chat/', {
      query,                      // ✅ correct field name (was 'message' — BUGFIX)
      session_id: getSessionId(), // enables memory continuity across messages
    });
    return data;
  },

  /**
   * POST /api/ai/financial-report/ — generate an AI financial summary report.
   * @returns {Promise<{report: string}>}
   */
  getFinancialReport: async () => {
    const { data } = await apiClient.post('/ai/financial-report/');
    return data;
  },

  /**
   * Reset the current AI session (generates a new session ID).
   * Useful for "New Chat" button functionality.
   */
  resetSession: () => {
    sessionStorage.removeItem('ai_session_id');
  },
};

export default aiService;
