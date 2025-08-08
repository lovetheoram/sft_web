// src/api.js
const isProd = import.meta.env.PROD;

export const API_BASE_URL = isProd
  ? "https://sanjeevpratap99209920.pythonanywhere.com"  // 🔁 Replace with your actual backend domain
  : "http://localhost:8000";
