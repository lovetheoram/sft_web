// src/api.js
const isProd = import.meta.env.PROD;

export const API_BASE_URL = isProd
  ? "https://sanjeevpratap99209920.pythonanywhere.com"  
  : "http://localhost:8000";
