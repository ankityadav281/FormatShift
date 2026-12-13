import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '/api';

/**
 * Returns or creates an anonymous session identifier stored strictly in sessionStorage.
 * This guarantees privacy and automatic termination when the browser tab/session closes.
 */
export function getAnonymousSessionId() {
  let sessionId = sessionStorage.getItem('formatshift_session_id');
  if (!sessionId) {
    sessionId = 'fs_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now();
    sessionStorage.setItem('formatshift_session_id', sessionId);
  }
  return sessionId;
}

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Attach anonymous session reference header
api.interceptors.request.use((config) => {
  config.headers['X-Session-ID'] = getAnonymousSessionId();
  return config;
});

// Centralized error interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Format error message cleanly for UI presentation
    const customMessage =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.message ||
      'An unexpected network error occurred.';
    error.userFriendlyMessage = customMessage;
    return Promise.reject(error);
  }
);

// Anonymous Conversion Services
export const conversionService = {
  async getHealth() {
    const res = await api.get('/health');
    return res.data;
  },

  async getSupported() {
    const res = await api.get('/conversions/supported');
    return res.data;
  },

  async uploadFile(file, onProgress) {
    const formData = new FormData();
    formData.append('file', file);

    const res = await api.post('/conversions/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      }
    });
    return res.data;
  },

  async convert(payload) {
    const res = await api.post('/conversions/convert', {
      ...payload,
      sessionReference: getAnonymousSessionId()
    });
    return res.data;
  },

  async getStatus(id) {
    const res = await api.get(`/conversions/${id}/status`);
    return res.data;
  },

  async deleteConversion(id) {
    const res = await api.delete(`/conversions/${id}`);
    return res.data;
  },

  getDownloadUrl(id) {
    return `${API_BASE}/conversions/${id}/download`;
  },

  getViewUrl(id) {
    return `${API_BASE}/conversions/${id}/view`;
  }
};

// Anonymous Session-Scoped History Service (backed by backend & sessionStorage)
export const sessionHistoryService = {
  // Local browser session storage helpers
  getLocalHistory() {
    try {
      const data = sessionStorage.getItem('formatshift_history');
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  },

  addLocalHistory(item) {
    try {
      const current = this.getLocalHistory();
      const updated = [item, ...current.filter((i) => i.id !== item.id && i.publicConversionId !== item.publicConversionId)].slice(0, 30);
      sessionStorage.setItem('formatshift_history', JSON.stringify(updated));
    } catch (e) {}
  },

  clearLocalHistory() {
    sessionStorage.removeItem('formatshift_history');
  },

  async getRecentFromServer() {
    try {
      const res = await api.get('/history/recent');
      return res.data?.data || [];
    } catch (e) {
      return [];
    }
  }
};

export default api;
