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
  /** GET /api/income/ — list incomes (role-filtered by backend) */
  getIncomes: async () => {
    const { data } = await apiClient.get('/income/');
    return data;
  },

  /**
   * POST /api/income/ — submit a new income payment (multipart form for proof upload).
   * @param {FormData} formData - includes amount, date, description, payment_proof
   */
  createIncome: async (formData) => {
    const { data } = await apiClient.post('/income/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  /** POST /api/income/{id}/verify/ — building admin verifies a pending income */
  verifyIncome: async (id) => {
    const { data } = await apiClient.post(`/income/${id}/verify/`);
    return data;
  },

  /** POST /api/income/{id}/reject/ — building admin rejects income as fraud */
  rejectIncome: async (id) => {
    const { data } = await apiClient.post(`/income/${id}/reject/`);
    return data;
  },

  // ── Expense Operations ──────────────────────────────────────────────────────
  /** GET /api/expense/ — list expenses (admin-scoped by backend) */
  getExpenses: async () => {
    const { data } = await apiClient.get('/expense/');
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
