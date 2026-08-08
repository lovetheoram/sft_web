/**
 * =============================================================================
 * 💰 FINANCE SERVICE — Income, Expense & Financial Summary Operations
 * =============================================================================
 */

import apiClient from './api';

export const financeService = {
  // ── Financial Summary ───────────────────────────────────────────────────────
  /**
   * GET /api/financialSummary/?year=N — fetch full financial summary for a year.
   * @param {number} year - Financial year start (e.g. 2023 = Apr 2023 – Mar 2024)
   */
  getSummary: async (year) => {
    const params = year ? { year: Number(year) } : {};
    const { data } = await apiClient.get('/financialSummary/', { params });
    return data;
  },

  // ── Income Operations ───────────────────────────────────────────────────────
  /** GET /api/income/ — list incomes (supports query params: scope, limit, offset, start_date, end_date, min_amount, max_amount) */
  getIncomes: async (params) => {
    const { data } = await apiClient.get('/income/', { params });
    return data;
  },

  /**
   * POST /api/income/ — submit a new income payment (supports JSON payload or FormData for proof upload).
   * @param {FormData|Object} payload - income payment data
   */
  createIncome: async (payload) => {
    const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData;
    const config = isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : {};
    const { data } = await apiClient.post('/income/', payload, config);
    return data;
  },

  /** POST /api/income/{id}/verify/ — building admin verifies a pending income */
  verifyIncome: async (id) => {
    const { data } = await apiClient.post(`/income/${id}/verify/`);
    return data;
  },

  /** POST /api/income/{id}/reject/ — building admin rejects income with optional reason */
  rejectIncome: async (id, reason = "") => {
    const { data } = await apiClient.post(`/income/${id}/reject/`, { reason });
    return data;
  },

  /** PATCH /api/income/{id}/ — update income record details */
  updateIncome: async (id, payload) => {
    const { data } = await apiClient.patch(`/income/${id}/`, payload);
    return data;
  },

  /** DELETE /api/income/{id}/ — remove income record (dispatches resident notification) */
  deleteIncome: async (id) => {
    await apiClient.delete(`/income/${id}/`);
  },

  // ── Expense Operations ──────────────────────────────────────────────────────
  /** GET /api/expense/ — list expenses (supports query params: limit, offset, category_id, start_date, end_date, min_amount, max_amount) */
  getExpenses: async (params) => {
    const { data } = await apiClient.get('/expense/', { params });
    return data;
  },

  /**
   * POST /api/expense/ — create a new expense record (multipart for bill attachment).
   * @param {FormData} formData - includes category_id, building_id, amount, date, bill_attachment
   */
  createExpense: async (formData) => {
    const { data } = await apiClient.post('/expense/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  /** DELETE /api/expense/{id}/ — remove an expense record */
  deleteExpense: async (id) => {
    await apiClient.delete(`/expense/${id}/`);
  },

  /** PATCH /api/expense/{id}/ — update an expense record (JSON or FormData) */
  updateExpense: async (id, payload) => {
    const isFormData = payload instanceof FormData;
    const headers = isFormData ? { 'Content-Type': 'multipart/form-data' } : {};
    const { data } = await apiClient.patch(`/expense/${id}/`, payload, { headers });
    return data;
  },

  /** GET /api/specialcharges/ — list special charges for current building */
  getSpecialCharges: async () => {
    const { data } = await apiClient.get('/specialcharges/');
    return data;
  },
  /** POST /api/clear-cache/ — purge system cache (admin only) */
  clearCache: async () => {
    const { data } = await apiClient.post('/clear-cache/');
    return data;
  },
};

export default financeService;
