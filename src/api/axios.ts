// src/api/axios.ts
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_BASE ?? 'http://localhost:8080',
  withCredentials: false,
});

api.interceptors.request.use((config) => {
  const t = localStorage.getItem('accessToken');
  if (t) {
    config.headers = config.headers ?? {};
    (config.headers as any).Authorization = `Bearer ${t}`;
  }
  return config;
});

// 응답 로깅
api.interceptors.response.use(
  (res) => {
    try {
      console.log(
        `[API OK] ${res.config.method?.toUpperCase()} ${res.config.url} ${res.status}\n` +
          JSON.stringify(res.data, null, 2)
      );
    } catch {}
    return res;
  },
  (err) => {
    console.error(
      `[API ERR] ${err.config?.method?.toUpperCase()} ${err.config?.url} ${err.response?.status}`,
      err.response?.data || err.message
    );
    return Promise.reject(err);
  }
);

export default api;
