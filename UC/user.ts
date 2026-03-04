import api from '@/lib/api-client';

/**
 * 登录
 */
export const login = (params: any) => 
  api.get('/passport/doLogin', { params });

/**
 * 登出
 */
export const logout = (params: any) => 
  api.get('/passport/doLogout', { params });

/**
 * 注册
 */
export const reg = (params: any) => 
  api.get('/passport/doReg', { params });

/**
 * 切换机构
 */
export const changeOrg = (params: any) => 
  api.get('/passport/changeOrg', { params });

/**
 * 获取用户信息
 */
export const getUserInfo = (params: any) => 
  api.get('/passport/getUserInfo', { params });

/**
 * 个人中心
 */
export const toPersonal = (params: any) => 
  api.get('/passport/toPersonal', { params });

/**
 * 获取用户组列表
 * 注意：由于 api 实例已配置 baseURL: '/api'，
 * 如果此接口路径特殊，可以直接写完整路径
 */
export const getUserGroupList = (params: any) => 
  api.get('/Users/getUserGroupList', { params });

/**
 * 分支注册
 */
export const regBranch = (params: any) => 
  api.get('/passport/regBranch', { params });
