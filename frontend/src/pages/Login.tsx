import { useEffect, useState } from 'react';
import { initToken } from '../lib/auth';
import { login } from '../api/user';
import api from '../lib/api-client';

export default function Login() {
  const [ucLoginUrl, setUcLoginUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    // 先尝试从 URL 提取 token（UC 登录回调场景）
    const token = initToken();
    if (token) {
      // 有 token，跳回管理后台
      window.location.href = '/admin';
      return;
    }

    // 获取登录地址
    // 使用 passport/doLogin 接口，由后端构造完整的 OAuth2 URL
    const redirectUrl = window.location.origin + '/login';
    
    // 并行请求：获取登录 URL 和 Auth Info (用于获取 UC_BASE_URL)
    Promise.all([
      login({ redirect_uri: redirectUrl }),
      api.get('/passport/doLogin').catch(() => ({ data: {} })) // 允许 auth/info 失败
    ])
      .then(([loginRes, authRes]) => {
        // 处理登录 URL
        if (loginRes.data?.url) {
          setUcLoginUrl(loginRes.data.url);
          
          // 尝试从登录 URL 解析 UC_BASE_URL
          try {
            const urlObj = new URL(loginRes.data.url);
            sessionStorage.setItem('UC_BASE_URL', urlObj.origin);
          } catch (e) {
            console.error('Failed to parse UC_BASE_URL from login url', e);
          }
        } else {
          setErrorMsg('无法获取登录地址');
        }

        // 处理 Auth Info (作为备选的 UC_BASE_URL 来源)
        if (authRes.data?.uc_login_url) {
          try {
            const urlObj = new URL(authRes.data.uc_login_url);
            // 如果之前没存过，这里存一下
            if (!sessionStorage.getItem('UC_BASE_URL')) {
              sessionStorage.setItem('UC_BASE_URL', urlObj.origin);
            }
          } catch (e) {
            // ignore
          }
        }
      })
      .catch((err) => {
          console.error('Failed to init login:', err);
          setErrorMsg(err.message || '请求失败');
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-xl p-10 w-full max-w-sm text-center">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-2">产教融合系统</h1>
        <p className="text-sm text-gray-500 mb-8">请通过用户中心登录后访问</p>

        {loading ? (
          <div className="text-sm text-gray-400">正在获取登录地址…</div>
        ) : ucLoginUrl ? (
          <a
            href={ucLoginUrl}
            className="block w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
          >
            前往用户中心登录
          </a>
        ) : (
          <div className="text-sm text-red-500">
            无法获取登录地址，请检查 UC_BASE_URL 配置
            {errorMsg && <div className="mt-2 text-xs text-red-400">{errorMsg}</div>}
          </div>
        )}

        <p className="text-xs text-gray-400 mt-6">
          登录后将自动跳转回本系统
        </p>
      </div>
    </div>
  );
}
