const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 
  "https://bnb-gym.ethiodeploy.app/api"
).replace(/\/+$/, "");
const TOKEN_KEY = "bnb-token";

// Product uploads are served by Laravel from its public storage disk. Keep
// those requests on the API origin even if APP_URL differs from the frontend.
export function resolveApiAssetUrl(value) {
  if (!value) return "";

  try {
    const apiOrigin = new URL(API_BASE_URL, window.location.origin).origin;
    const asset = new URL(value, apiOrigin);

    if (asset.pathname.startsWith("/storage/")) {
      asset.protocol = new URL(apiOrigin).protocol;
      asset.host = new URL(apiOrigin).host;
    }

    return asset.href;
  } catch {
    return value;
  }
}

// Read the saved Sanctum token; ignore the browser's storage if it is blocked.
export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Saving is optional; the session just won't survive a refresh.
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Nothing to do if the browser blocks it.
  }
}

// A thin wrapper around fetch: adds the base URL, JSON headers, the bearer
// token when present, and turns a non-2xx response into a thrown error.
export async function apiFetch(path, { body, ...options } = {}) {
  const token = getToken();
  const isFormData = body instanceof FormData;

  const headers = {
    Accept: "application/json",
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      body: isFormData
        ? body
        : body !== undefined
          ? JSON.stringify(body)
          : undefined,
    });
  } catch (error) {
    if (error instanceof TypeError) {
      const networkError = new Error(
        "Could not connect to the server. Make sure the API is running.",
        { cause: error }
      );
      networkError.code = "NETWORK_ERROR";
      throw networkError;
    }
    throw error;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(
      response.status === 502
        ? "The API server is unavailable."
        : data?.message || `Request failed (${response.status})`
    );
    error.status = response.status;
    error.errors = data?.errors ?? null;
    error.accountStatus = data?.status ?? null;
    if (response.status === 502) error.code = "API_UNAVAILABLE";
    throw error;
  }

  return data;
}

export async function apiBlob(path) {
  const token = getToken();
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        Accept: "*/*",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Could not connect to the server", { cause: error });
    }
    throw error;
  }

  if (!response.ok) {
    throw new Error("Could not load the receipt");
  }

  return response.blob();
}
