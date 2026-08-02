import React, { useState, useMemo } from "react";

/**
 * DataTable — Reusable Excel-style data table with sorting, search, and export.
 *
 * Props:
 *   columns      — Array of { key, label, render?, align?, sortable? }
 *   data         — Array of row objects
 *   searchable   — boolean (default true)
 *   searchKeys   — Array of keys to search against (default: all column keys)
 *   sortable     — boolean (default true)
 *   emptyIcon    — emoji for empty state (default "📋")
 *   emptyMessage — string for empty state
 *   footerRow    — optional object with same keys as data rows (renders bold footer)
 *   stickyHeader — boolean (default true)
 *   compact      — boolean for denser padding
 */
const DataTable = ({
  columns = [],
  data = [],
  searchable = true,
  searchKeys,
  sortable = true,
  emptyIcon = "📋",
  emptyMessage = "No records found.",
  footerRow,
  stickyHeader = true,
  compact = false,
}) => {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState("asc");

  const effectiveSearchKeys = searchKeys || columns.map((c) => c.key);

  const filtered = useMemo(() => {
    if (!search.trim()) return data;
    const q = search.toLowerCase();
    return data.filter((row) =>
      effectiveSearchKeys.some((key) => {
        const val = row[key];
        return val !== null && val !== undefined && String(val).toLowerCase().includes(q);
      })
    );
  }, [data, search, effectiveSearchKeys]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const col = columns.find((c) => c.key === sortKey);
    if (!col || col.sortable === false) return filtered;

    return [...filtered].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];

      if ((aVal === null || aVal === undefined) && (bVal === null || bVal === undefined)) return 0;
      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;

      const aNum = Number(aVal);
      const bNum = Number(bVal);

      if (!isNaN(aNum) && !isNaN(bNum)) {
        return sortDir === "asc" ? aNum - bNum : bNum - aNum;
      }

      const aStr = String(aVal).toLowerCase();
      const bStr = String(bVal).toLowerCase();
      if (aStr < bStr) return sortDir === "asc" ? -1 : 1;
      if (aStr > bStr) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [filtered, sortKey, sortDir, columns]);

  const handleSort = (key) => {
    if (!sortable) return;
    const col = columns.find((c) => c.key === key);
    if (col?.sortable === false) return;

    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const cellPad = compact ? "px-3 py-2" : "px-4 py-3";

  const renderSortIcon = (key) => {
    if (!sortable) return null;
    const col = columns.find((c) => c.key === key);
    if (col?.sortable === false) return null;

    if (sortKey !== key) {
      return <span className="ml-1 text-slate-400 opacity-0 group-hover:opacity-60 text-[10px]">↕</span>;
    }
    return (
      <span className="ml-1 text-sky-600 text-[10px] font-bold">
        {sortDir === "asc" ? "↑" : "↓"}
      </span>
    );
  };

  return (
    <div className="space-y-3">
      {/* Search Bar */}
      {searchable && (
        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">🔍</span>
            <input
              type="text"
              placeholder="Search records..."
              className="w-full bg-white border border-slate-300 rounded-lg pl-9 pr-4 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-200 transition"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="text-xs text-slate-500 font-medium">
            {sorted.length} of {data.length} records
          </span>
        </div>
      )}

      {/* Table */}
      {sorted.length === 0 ? (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <div className="text-3xl">{emptyIcon}</div>
          <p className="text-slate-500 text-sm font-medium">{emptyMessage}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className={`bg-sky-50 text-slate-700 font-semibold text-xs uppercase tracking-wider border-b border-slate-200 ${stickyHeader ? "sticky top-0 z-10" : ""}`}>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`${cellPad} ${col.align === "right" ? "text-right" : "text-left"} ${sortable && col.sortable !== false ? "cursor-pointer select-none group hover:bg-sky-100/60 transition" : ""}`}
                    onClick={() => handleSort(col.key)}
                  >
                    <span className="inline-flex items-center">
                      {col.label}
                      {renderSortIcon(col.key)}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sorted.map((row, rowIdx) => (
                <tr key={row.id ?? row.key ?? rowIdx} className={`transition ${rowIdx % 2 === 0 ? "bg-white" : "bg-slate-50/60"} hover:bg-sky-50/50`}>
                  {columns.map((col) => (
                    <td key={col.key} className={`${cellPad} ${col.align === "right" ? "text-right" : "text-left"} text-slate-700`}>
                      {col.render ? col.render(row[col.key], row) : (row[col.key] ?? "—")}
                    </td>
                  ))}
                </tr>
              ))}

              {/* Optional Footer/Totals Row */}
              {footerRow && (
                <tr className="bg-sky-50 font-bold text-slate-900 border-t-2 border-sky-200">
                  {columns.map((col) => (
                    <td key={col.key} className={`${cellPad} ${col.align === "right" ? "text-right" : "text-left"}`}>
                      {col.render ? col.render(footerRow[col.key], footerRow) : (footerRow[col.key] ?? "")}
                    </td>
                  ))}
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default DataTable;
