import React, { useEffect, useState } from "react";
import axios from "axios";
import { utils, writeFile } from "xlsx";
import { API_BASE_URL } from "../api";

const API_URL = `${API_BASE_URL}/api/financialSummary/`;

const FinancialSummary = () => {
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const authHeader = {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
    },
  };

  useEffect(() => {
    fetchSummary(year);
  }, [year]);

  const fetchSummary = async (selectedYear) => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}?year=${selectedYear}`, authHeader);
      setData(response.data);
    } catch (err) {
      console.error("Failed to fetch financial summary:", err);
    } finally {
      setLoading(false);
    }
  };

  const getSpecialTitles = () => {
    const titlesSet = new Set();
    data?.members?.forEach((m) => {
      Object.keys(m.special_income || {}).forEach((title) => titlesSet.add(title));
    });
    return Array.from(titlesSet);
  };

  const handleExport = () => {
    if (!data) return;

    const months = data.months || [];
    const specialTitles = getSpecialTitles();

    const memberSheetData = data.members.map((m) => ({
      Name: m.name,
      Flat: m.flat,
      ...m.monthly,
      ...m.special_income,
      Total: m.total,
    }));

    const memberMonthlyTotalRow = {
      Name: "Total",
      Flat: "",
      Total: data.total_row.total || 0,
    };

    months.forEach((month) => {
      memberMonthlyTotalRow[month] = data.total_row.monthly?.[month] || 0;
    });

    specialTitles.forEach((title) => {
      memberMonthlyTotalRow[title] = data.total_row.special_income?.[title] || 0;
    });

    memberSheetData.push(memberMonthlyTotalRow);

    const wb = utils.book_new();
    utils.book_append_sheet(wb, utils.json_to_sheet(memberSheetData), "Member Contributions");

    // Expenses Sheet
    const expenseData = data.expenses?.categories?.map((cat) => ({
      Category: cat.category,
      ...cat.monthly_expenses,
      Total: cat.total_spent,
    })) || [];

    const expenseTotalRow = {
      Category: "Total",
      Total: data.expenses?.total_expense || 0,
    };

    months.forEach((month) => {
      expenseTotalRow[month] = data.expenses?.total_monthly_expense?.[month] || 0;
    });

    expenseData.push(expenseTotalRow);
    utils.book_append_sheet(wb, utils.json_to_sheet(expenseData), "Expenses");

    writeFile(wb, `Financial_Summary_${year}.xlsx`);
  };

  const months = data?.months || [];
  const specialTitles = getSpecialTitles();

  return (
    <div className="p-6 text-sm text-gray-800">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-blue-800">Financial Summary - {year}</h1>
        <div className="space-x-2">
          <select
            className="border border-gray-300 px-3 py-1 rounded-md shadow-sm"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {[...Array(10)].map((_, i) => {
              const startYear = new Date().getFullYear() - i;
              const endYear = startYear + 1;
              return (
                <option key={startYear} value={startYear}>
                  {`${startYear}-${endYear}`}
                </option>
              );
            })}
          </select>
          <button
            onClick={handleExport}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-1 rounded-md shadow"
          >
            Export to Excel
          </button>
        </div>
      </div>

      {loading && <p className="text-gray-500">Loading...</p>}

      {data && (
        <>
          {/* Summary Boxes */}
          <div className="mb-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center text-base font-medium text-gray-700">
            <div className="bg-blue-50 p-3 rounded-md shadow-sm">Opening Balance: ₹{data.opening_balance}</div>
            <div className="bg-green-50 p-3 rounded-md shadow-sm">Total Income: ₹{data.total_row.total}</div>
            <div className="bg-red-50 p-3 rounded-md shadow-sm">Total Expense: ₹{data.expenses?.total_expense || 0}</div>
            <div className="bg-yellow-50 p-3 rounded-md shadow-sm">
              Closing Balance: ₹
              {(data.opening_balance || 0) +
                (data.total_row?.total || 0) -
                (data.expenses?.total_expense || 0)}
            </div>
          </div>

          {/* Member Contributions Table */}
          <h2 className="text-xl font-semibold mt-6 mb-3 text-blue-700">Member Contributions</h2>
          <div className="overflow-auto rounded-md shadow ring-1 ring-gray-200">
            <table className="min-w-full border border-gray-300 border-collapse text-xs">
              <thead className="bg-gray-100 sticky top-0 z-10">
                <tr>
                  <th className="border px-3 py-2 text-left">Name</th>
                  <th className="border px-3 py-2 text-left">Flat</th>
                  {months.map((m) => (
                    <th key={m} className="border px-3 py-2">{m}</th>
                  ))}
                  {specialTitles.map((title) => (
                    <th key={title} className="border px-3 py-2 text-left">{title}</th>
                  ))}
                  <th className="border px-3 py-2">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.members.map((m, idx) => (
                  <tr key={idx} className="even:bg-gray-50 hover:bg-blue-50 transition">
                    <td className="border px-3 py-2">{m.name}</td>
                    <td className="border px-3 py-2">{m.flat}</td>
                    {months.map((mon) => (
                      <td key={mon} className="border px-3 py-2 text-right">{m.monthly?.[mon] || 0}</td>
                    ))}
                    {specialTitles.map((title) => (
                      <td key={title} className="border px-3 py-2 text-right">{m.special_income?.[title] || 0}</td>
                    ))}
                    <td className="border px-3 py-2 text-right font-semibold text-green-700">{m.total}</td>
                  </tr>
                ))}
                <tr className="bg-gray-200 font-semibold text-right">
                  <td colSpan={2} className="border px-3 py-2">Total</td>
                  {months.map((mon) => (
                    <td key={mon} className="border px-3 py-2">{data.total_row.monthly?.[mon] || 0}</td>
                  ))}
                  {specialTitles.map((title) => (
                    <td key={title} className="border px-3 py-2">{data.total_row.special_income?.[title] || 0}</td>
                  ))}
                  <td className="border px-3 py-2 text-green-800">{data.total_row.total}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Expense Table */}
          <h2 className="text-xl font-semibold mt-10 mb-3 text-red-700">Expenses by Category</h2>
          <div className="overflow-auto rounded-md shadow ring-1 ring-gray-200">
            <table className="min-w-full border border-gray-300 border-collapse text-xs">
              <thead className="bg-gray-100 sticky top-0 z-10">
                <tr>
                  <th className="border px-3 py-2 text-left">Category</th>
                  {months.map((m) => (
                    <th key={m} className="border px-3 py-2">{m}</th>
                  ))}
                  <th className="border px-3 py-2">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.expenses?.categories.map((c, idx) => (
                  <tr key={idx} className="even:bg-gray-50 hover:bg-red-50 transition">
                    <td className="border px-3 py-2">{c.category}</td>
                    {months.map((mon) => (
                      <td key={mon} className="border px-3 py-2 text-right">{c.monthly_expenses?.[mon] || 0}</td>
                    ))}
                    <td className="border px-3 py-2 text-right font-semibold text-red-700">{c.total_spent}</td>
                  </tr>
                ))}
                <tr className="bg-gray-200 font-semibold text-right">
                  <td className="border px-3 py-2">Total</td>
                  {months.map((mon) => (
                    <td key={mon} className="border px-3 py-2">{data.expenses?.total_monthly_expense?.[mon] || 0}</td>
                  ))}
                  <td className="border px-3 py-2 text-red-800">{data.expenses?.total_expense || 0}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default FinancialSummary;
