import api from '@/lib/api-client';

/**
 * 辅助函数：获取 UC_BASE_URL
 * 优先从 sessionStorage 获取，如果没有则返回空字符串（或默认值）
 * 注意：UC_BASE_URL 应在应用初始化或登录页加载时设置
 */
const getUcBaseUrl = () => {
  return sessionStorage.getItem('UC_BASE_URL') || '';
};

/**
 * 登录 (获取 UC 登录跳转 URL)
 */
export const login = (params?: any) => 
  api.get('/passport/doLogin', { params });

/**
 * 登出 (获取 UC 登出跳转 URL)
 */
export const logout = (params?: any) => 
  api.get('/passport/doLogout', { params });

/**
 * 注册 (获取 UC 注册跳转 URL)
 */
export const reg = (params?: any) => 
  api.get('/passport/doReg', { params });

/**
 * 切换机构 (获取跳转 URL)
 */
export const changeOrg = (params?: any) => 
  api.get('/passport/changeOrg', { params });

/**
 * 获取用户信息 (强制刷新)
 */
export const getUserInfo = (params?: any) => 
  api.get('/passport/getUserInfo', { params });

/**
 * 跳转个人中心 (获取 URL)
 */
export const toPersonal = (params?: any) => 
  api.get('/passport/toPersonal', { params });

/**
 * 获取用户组列表 (直接请求 UC)
 */
export const getUserGroupList = (params?: any) => {
  const baseUrl = getUcBaseUrl();
  if (!baseUrl) {
    console.warn('UC_BASE_URL not found in sessionStorage');
    return Promise.reject(new Error('UC_BASE_URL not configured'));
  }
  // 使用 axios 的 baseURL 覆盖特性，传入完整 URL
  return api.get(`${baseUrl}/api/Users/getUserGroupList`, { params });
};

/**
 * 分支注册/加入 (获取跳转 URL)
 */
export const regBranch = (params?: any) => 
  api.get('/passport/regBranch', { params });

/**
 * 创建机构 (获取跳转 URL)
 */
export const createOrg = (params?: any) => 
  api.get('/passport/createOrg', { params });

/**
 * 加入机构 (获取跳转 URL)
 */
export const joinBranch = (params?: any) => 
  api.get('/passport/doJoinBranch', { params });

/**
 * 彻底销毁 Token (获取跳转 URL)
 */
export const rmToken = (params?: any) => 
  api.get('/passport/doRmToken', { params });
