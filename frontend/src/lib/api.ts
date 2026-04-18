import axios from 'axios';
import { parseCookies, setCookie, destroyCookie } from 'nookies';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const cookies = parseCookies();
  const token = cookies['crm.token'];
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const setToken = (token: string) => {
  setCookie(null, 'crm.token', token, {
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  });
};

export const removeToken = () => {
  destroyCookie(null, 'crm.token', { path: '/' });
};

export function getToken(): string | null {
  const cookies = parseCookies();
  return cookies['crm.token'] || null;
}
