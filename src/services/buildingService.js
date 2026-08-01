/**
 * =============================================================================
 * 🏗️ BUILDING SERVICE — Buildings, Flats, Categories, Special Charges CRUD
 * =============================================================================
 */

import apiClient from './api';

export const buildingService = {
  // ── Buildings ───────────────────────────────────────────────────────────────
  /** GET /api/building/ — list all buildings (public endpoint) */
  getBuildings: async () => {
    const { data } = await apiClient.get('/building/');
    return data;
  },

  /** GET /api/building/my_building/ — get the current user's building */
  getMyBuilding: async () => {
    const { data } = await apiClient.get('/building/my_building/');
    return data;
  },

  /** POST /api/building/ — create a new building (SuperAdmin only) */
  createBuilding: async (buildingData) => {
    const { data } = await apiClient.post('/building/', buildingData);
    return data;
  },

  /** PUT /api/building/{id}/ — update a building (SuperAdmin only) */
  updateBuilding: async (id, buildingData) => {
    const { data } = await apiClient.put(`/building/${id}/`, buildingData);
    return data;
  },

  /** DELETE /api/building/{id}/ — remove a building (SuperAdmin only) */
  deleteBuilding: async (id) => {
    await apiClient.delete(`/building/${id}/`);
  },

  // ── Flats ───────────────────────────────────────────────────────────────────
  /**
   * GET /api/flat/ — list flats, optionally filtered by building.
   * @param {number|null} buildingId - filter by building ID
   */
  getFlats: async (buildingId = null) => {
    const url = buildingId ? `/flat/?building_id=${buildingId}` : '/flat/';
    const { data } = await apiClient.get(url);
    return data;
  },

  /** POST /api/flat/ — create a new flat */
  createFlat: async (flatData) => {
    const { data } = await apiClient.post('/flat/', flatData);
    return data;
  },

  /** PUT /api/flat/{id}/ — update a flat */
  updateFlat: async (id, flatData) => {
    const { data } = await apiClient.put(`/flat/${id}/`, flatData);
    return data;
  },

  /** DELETE /api/flat/{id}/ — remove a flat */
  deleteFlat: async (id) => {
    await apiClient.delete(`/flat/${id}/`);
  },

  // ── Categories ──────────────────────────────────────────────────────────────
  /** GET /api/categories/ — list expense categories */
  getCategories: async () => {
    const { data } = await apiClient.get('/categories/');
    return data;
  },

  /** POST /api/categories/ — create an expense category */
  createCategory: async (categoryData) => {
    const { data } = await apiClient.post('/categories/', categoryData);
    return data;
  },

  /** DELETE /api/categories/{id}/ — remove a category */
  deleteCategory: async (id) => {
    await apiClient.delete(`/categories/${id}/`);
  },

  // ── Special Charges ─────────────────────────────────────────────────────────
  /** GET /api/specialcharges/ — list special charges */
  getSpecialCharges: async () => {
    const { data } = await apiClient.get('/specialcharges/');
    return data;
  },

  /** POST /api/specialcharges/ — create a special charge */
  createSpecialCharge: async (chargeData) => {
    const { data } = await apiClient.post('/specialcharges/', chargeData);
    return data;
  },

  /** PUT /api/specialcharges/{id}/ — update a special charge */
  updateSpecialCharge: async (id, chargeData) => {
    const { data } = await apiClient.put(`/specialcharges/${id}/`, chargeData);
    return data;
  },

  /** DELETE /api/specialcharges/{id}/ — remove a special charge */
  deleteSpecialCharge: async (id) => {
    await apiClient.delete(`/specialcharges/${id}/`);
  },
};

export default buildingService;
