import axios from "axios";
import toast from "react-hot-toast";
import BASE_URL from "../config.js";

export const api = axios.create({ baseURL: BASE_URL, withCredentials: true });

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const msg = err?.response?.data?.message || err.message || "Request failed";
    const isAdminRoute = window.location.pathname.startsWith("/admin");
    const isAdminRequest = String(err?.config?.url || "").includes("/api/admin/");

    if (err?.response?.status === 401 && isAdminRoute) {
      toast.error("Your admin session has expired. Please sign in again.");
      if (window.location.pathname !== "/admin/login") window.location.href = "/admin/login";
      return Promise.reject(err);
    }

    // Public sections intentionally have offline fallbacks and inline empty/error
    // states. Avoid stacking global error toasts when several content requests
    // fail together (for example, while previewing without the API server).
    if (isAdminRoute && isAdminRequest) toast.error(msg);
    return Promise.reject(err);
  },
);

export const logoutAdmin = async () => {
  try { await api.post("/api/admin/logout"); } catch { /* session may already be expired */ }
  window.location.href = "/admin/login";
};
