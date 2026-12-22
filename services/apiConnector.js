import axios from "axios";

export const axiosInstance = axios.create({ withCredentials: true });

function normalizeAuthorization(value) {
  if (typeof value !== "string") return null;
  const raw = value.replace(/^Bearer\s+/i, "").trim();
  if (!raw || raw === "undefined" || raw === "null") return null;
  return `Bearer ${raw}`;
}

export const apiConnector = (method, url, bodyData, headers, params) => {
  const mergedHeaders = {};

  try {
    if (typeof window !== "undefined") {
      const raw = localStorage.getItem("token");
      const stored = raw ? (raw.startsWith('"') ? JSON.parse(raw) : raw) : null;
      const authorization = normalizeAuthorization(stored);
      if (authorization) mergedHeaders.Authorization = authorization;
    }
  } catch {}

  if (headers) {
    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() === "authorization") {
        const authorization = normalizeAuthorization(value);
        if (authorization) mergedHeaders.Authorization = authorization;
      } else if (value !== undefined && value !== null) {
        mergedHeaders[key] = value;
      }
    }
  }

  return axiosInstance({
    method: `${method}`,
    url: `${url}`,
    data: bodyData ? bodyData : null,
    headers: mergedHeaders,
    params: params ? params : null,
    withCredentials: true,
  });
};

let handlingAuthExpired = false;

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const message = error?.response?.data?.message;
    const isTokenError =
      status === 401 &&
      typeof message === "string" &&
      message.toLowerCase().includes("token is missing or invalid");

    if (
      isTokenError &&
      typeof window !== "undefined" &&
      !handlingAuthExpired &&
      !window.location.pathname.startsWith("/login")
    ) {
      handlingAuthExpired = true;
      if (error.response?.data) {
        error.response.data.message = "Session expired. Please log in again.";
      }
      error.message = "Session expired. Please log in again.";
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("cart");
      localStorage.removeItem("total");
      localStorage.removeItem("totalItems");
      fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/login";
    }

    return Promise.reject(error);
  }
);
