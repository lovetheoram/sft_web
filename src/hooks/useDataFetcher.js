/**
 * =============================================================================
 * 🔄 useDataFetcher — Centralized Lazy Fetch + Pagination Hook
 * =============================================================================
 * Usage:
 *   const { data, loading, error, hasMore, total, filters, setFilter,
 *           fetchData, loadMore, resetAndFetch } =
 *     useDataFetcher(fetchFn, { limit: 10, autoFetch: false, initialFilters: {} });
 *
 * fetchFn must accept a params object and return:
 *   { count, results, has_more }   — paginated response
 *   OR an array                    — non-paginated response (legacy)
 *
 * Options:
 *   limit        — items per page (default 10)
 *   autoFetch    — fetch on mount (default false = lazy, user must click "Load")
 *   initialFilters — initial filter values
 * =============================================================================
 */

import { useState, useCallback, useRef, useEffect } from 'react';

const useDataFetcher = (fetchFn, options = {}) => {
  const {
    limit = 10,
    autoFetch = false,
    initialFilters = {},
  } = options;

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [filters, setFilters] = useState(initialFilters);
  const [fetched, setFetched] = useState(false); // tracks if user has ever triggered a load

  // Stable ref to avoid stale closures in callbacks
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  /**
   * Core fetch — appends results if append=true (Load More), replaces if false
   */
  const _fetch = useCallback(async (currentOffset, currentFilters, append = false) => {
    setLoading(true);
    setError(null);
    try {
      const params = { limit, offset: currentOffset, ...currentFilters };
      const response = await fetchFn(params);

      // Handle both paginated { count, results, has_more } and plain array responses
      if (response && typeof response === 'object' && !Array.isArray(response) && 'results' in response) {
        const { results, count, has_more } = response;
        setData(prev => append ? [...prev, ...results] : results);
        setTotal(count ?? results.length);
        setHasMore(has_more ?? false);
        setOffset(currentOffset + results.length);
      } else {
        // Legacy plain array
        const arr = Array.isArray(response) ? response : [];
        setData(prev => append ? [...prev, ...arr] : arr);
        setTotal(arr.length);
        setHasMore(false);
        setOffset(0);
      }
      setFetched(true);
    } catch (err) {
      console.error('[useDataFetcher] fetch error:', err);
      setError(err?.response?.data?.detail || err?.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  }, [fetchFn, limit]);

  /**
   * fetchData — first load (or reload). Resets offset to 0.
   */
  const fetchData = useCallback((overrideFilters) => {
    const activeFilters = overrideFilters ?? filtersRef.current;
    setData([]);
    setOffset(0);
    setHasMore(false);
    _fetch(0, activeFilters, false);
  }, [_fetch]);

  /**
   * loadMore — append next page of results
   */
  const loadMore = useCallback(() => {
    if (!hasMore || loading) return;
    _fetch(offset, filtersRef.current, true);
  }, [_fetch, hasMore, loading, offset]);

  /**
   * setFilter — update a single filter key and re-fetch from start
   */
  const setFilter = useCallback((key, value) => {
    const updated = { ...filtersRef.current, [key]: value };
    setFilters(updated);
    filtersRef.current = updated;
    // Auto re-fetch when filter changes (only if already fetched once)
    if (fetched) {
      setData([]);
      setOffset(0);
      setHasMore(false);
      _fetch(0, updated, false);
    }
  }, [_fetch, fetched]);

  /**
   * resetAndFetch — bulk update filters and reset
   */
  const resetAndFetch = useCallback((newFilters = {}) => {
    setFilters(newFilters);
    filtersRef.current = newFilters;
    setData([]);
    setOffset(0);
    setHasMore(false);
    _fetch(0, newFilters, false);
  }, [_fetch]);

  // Auto-fetch on mount if requested — use useEffect, never render-time side effects
  useEffect(() => {
    if (autoFetch) fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // mount-only intentionally


  return {
    data,
    loading,
    error,
    hasMore,
    total,
    filters,
    fetched,
    fetchData,
    loadMore,
    setFilter,
    resetAndFetch,
  };
};

export default useDataFetcher;
