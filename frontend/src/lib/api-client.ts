import axios from 'axios';
import { getToken } from './auth';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // 自动携带 Cookie（UC 设置的 uc_sid 等）
});

// 请求拦截器：从 sessionStorage 读取 Token 注入 X-Token 头
api.interceptors.request.use(config => {
  const token = getToken();
  if (token) {
    config.headers['X-Token'] = token;
  }
  return config;
});

// 响应拦截器：401 → 跳转到登录页
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      // 避免登录页本身进入死循环
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export default api;
