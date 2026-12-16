const RAW_API_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_BACKEND_URL ||
  'https://zura-hack-stockpile.onrender.com/api';

// All backend routes live under /api. Normalize the configured base URL so a
// value like "https://my-backend.onrender.com" (missing the /api suffix) still
// reaches the API instead of 404ing at the site root.
const API_URL = `${RAW_API_URL.trim().replace(/\/+$/, '').replace(/\/api$/, '')}/api`;

/**
 * A central wrapper around fetch that automatically includes the JWT token
 * in the Authorization header for all authenticated requests.
 */
export const apiClient = async (endpoint, options = {}) => {
  const token = localStorage.getItem('token');
  
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (headers.Authorization) {
    // Purpose-bound OTP recovery tokens override the normal access token.
  } else if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(`${API_URL}${endpoint}`, config);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('token');
      }
      const fallbackMessage =
        response.status === 404
          ? 'Not found (404). Check that VITE_API_URL or VITE_BACKEND_URL points to the correct backend and includes /api.'
          : `API request failed (${response.status})`;
      const error = new Error(data.error || data.message || fallbackMessage);
      error.status = response.status;
      if (data.retryAfterSec) error.retryAfterSec = data.retryAfterSec;
      const retryAfterHeader = response.headers?.get?.('retry-after');
      if (retryAfterHeader) error.retryAfterSec = parseInt(retryAfterHeader, 10) || error.retryAfterSec;
      throw error;
    }

    return data;
  } catch (error) {
    console.error(`API Error on ${endpoint}:`, error);
    throw error;
  }
};

export default apiClient;
