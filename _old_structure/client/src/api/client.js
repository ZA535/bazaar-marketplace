import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export const TOKEN_KEY = 'bazaar_token';

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(err);
  }
);

export const errMsg = (err, fallback = 'Something went wrong. Please try again.') =>
  err?.response?.data?.message || (err?.message === 'Network Error' ? 'Cannot reach the server.' : fallback);

/** Uploads up to 6 image files and returns their URLs. */
export async function uploadImages(files) {
  const form = new FormData();
  [...files].forEach((f) => form.append('images', f));
  const { data } = await api.post('/uploads', form);
  return data.urls;
}

export default api;
