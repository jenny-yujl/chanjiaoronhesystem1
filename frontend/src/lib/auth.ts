import Cookies from 'js-cookie';

const TOKEN_KEY = '_SKILLBOX_SID_DEV';


/** 获取当前 Token（Cookie 中） */
export function getToken(): string | null {
  return Cookies.get(TOKEN_KEY) || null;
}

/** 获取当前 Token（Cookie 中） */
export function setToken(token: string): void {
  Cookies.set(TOKEN_KEY, token);
}

/** 清除 Token（退出登录时调用） */
export function clearToken(): void {
  Cookies.remove(TOKEN_KEY, { path: '/' });
}

/** 初始化：优先从 URL 提取，再读缓存 */
export function initToken(): string | null {
  return getToken();
}
