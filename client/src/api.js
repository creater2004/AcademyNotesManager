import axios from "axios";

const configuredBaseUrl = import.meta.env.VITE_API_URL?.trim();
const defaultBaseUrl = import.meta.env.DEV ? "http://localhost:5000" : "";
const baseURL = (configuredBaseUrl || defaultBaseUrl)
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

if (!baseURL) {
  throw new Error("VITE_API_URL must be configured for production.");
}

export const api = axios.create({
  baseURL,
  withCredentials: true,
});
