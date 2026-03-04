import api from '../lib/api-client';

// ---- Interfaces ----
export interface Module {
  id: number;
  title: string;
  subtitle: string;
  icon_url: string;
  target_url: string;
  sort_order: number;
  section_id: number;
  status: 'draft' | 'published';
  tags?: string[];
}

export interface Section {
  id: number;
  title: string;
  subtitle: string;
  sort_order: number;
  status: 'draft' | 'published';
  page_type?: 'home' | 'ai_education' | 'major';
  modules: Module[];
}

export interface StatItem {
  id: number;
  pgroup_id: string;
  label: string;
  value: string;
  unit: string;
  icon: string;
  sort_order: number;
  status: 'active' | 'inactive';
}

export interface Product {
  id: number;
  pgroup_id: string;
  title: string;
  subtitle: string;
  description: string;
  icon_url: string;
  cover_url: string;
  target_url: string;
  features: string[];
  target_org_ids: string[];
  sort_order: number;
  status: 'draft' | 'published';
  template_id?: number;
  template_config?: string;
}

export interface SystemConfig {
  id: number;
  platform_name: string;
  logo_url: string;
  user_name: string;
  user_avatar: string;
  banner_url: string;
}

export interface Banner {
  id: number;
  title: string;
  image_url: string;
  link_url: string;
  button_text?: string;
  position: string;
  sort_order: number;
  status: 'active' | 'inactive';
}

export interface OrgSummary {
  pgroup_id: string;
  user_count: number;
  last_active_at: number;
  uc_info?: Record<string, unknown>; // UC 返回的组织详情（含 name 等）
}

export interface CurrentUser {
  uid: number;
  openid: string;
  username: string;
  truename: string;
  mobile: string;
  email: string;
  avatar: string;
  roles: string[];
  group_id: string;
  pgroup_id: string;
  group_info: Record<string, unknown>;
  is_demo: number;
  visit_status: number;
  is_author: number;
}

export interface Template {
  id: number;
  name: string;
  type: string;
  config: string;
  status: 'active' | 'inactive';
  created_at?: string;
  updated_at?: string;
}

// 共同体模板模块
export interface CommunityModule {
  id: number;
  name: string;
  icon_url: string;
  description: string;
  target_url: string;
}

/**
 * 获取所有版块
 */
export const getSections = (params?: any) => 
  api.get('/sections', { params });

/**
 * 新增版块
 */
export const createSection = (data: Partial<Section>) => 
  api.post('/sections', data);

/**
 * 更新版块
 */
export const updateSection = (id: number, data: Partial<Section>) => 
  api.put(`/sections/${id}`, data);

/**
 * 删除版块
 */
export const deleteSection = (id: number) => 
  api.delete(`/sections/${id}`);

/**
 * 新增模块
 */
export const createModule = (data: Partial<Module>) => 
  api.post('/modules', data);

/**
 * 更新模块
 */
export const updateModule = (id: number, data: Partial<Module>) => 
  api.put(`/modules/${id}`, data);

/**
 * 删除模块
 */
export const deleteModule = (id: number) => 
  api.delete(`/modules/${id}`);

/**
 * 获取系统配置
 */
export const getConfig = () => 
  api.get('/config');

/**
 * 更新系统配置
 */
export const updateConfig = (data: Partial<SystemConfig>) => 
  api.put('/config', data);

/**
 * 获取 Banner 列表
 */
export const getBanners = (params?: any) => 
  api.get('/banners', { params });

/**
 * 新增 Banner
 */
export const createBanner = (data: Partial<Banner>) => 
  api.post('/banners', data);

/**
 * 更新 Banner
 */
export const updateBanner = (id: number, data: Partial<Banner>) => 
  api.put(`/banners/${id}`, data);

/**
 * 删除 Banner
 */
export const deleteBanner = (id: number) => 
  api.delete(`/banners/${id}`);

/**
 * 获取组织列表
 */
export const getOrganizations = () => 
  api.get('/organizations');

/**
 * 获取当前用户信息
 */
export const getMe = () => 
  api.get('/passport/getUserInfo');

/**
 * 退出登录
 */
export const logout = () => 
  api.post('/auth/logout');

/**
 * 获取认证信息 (公开)
 */
export const getAuthInfo = () =>
  api.get('/auth/info');

// ---- StatItem API ----

export const getStatItems = (params?: any) =>
  api.get('/stat-items', { params });

export const createStatItem = (data: Partial<StatItem>) =>
  api.post('/stat-items', data);

export const updateStatItem = (id: number, data: Partial<StatItem>) =>
  api.put(`/stat-items/${id}`, data);

export const deleteStatItem = (id: number) =>
  api.delete(`/stat-items/${id}`);

// ---- ProductEntry API ----

export const getProducts = (params?: any) =>
  api.get('/products', { params });

export const createProduct = (data: Partial<Product>) =>
  api.post('/products', data);

export const updateProduct = (id: number, data: Partial<Product>) =>
  api.put(`/products/${id}`, data);

export const deleteProduct = (id: number) =>
  api.delete(`/products/${id}`);

// ---- AppToolCategory API ----

export interface AppToolCategory {
  id: number;
  name: string;
  description: string;
  icon_url: string;
  sort_order: number;
  status: 'active' | 'inactive';
  tools?: AppTool[];
}

export interface AppTool {
  id: number;
  category_id: number;
  name: string;
  description: string;
  link_url: string;
  icon_url: string;
  sort_order: number;
  status: 'draft' | 'published';
}

export const getAppToolCategories = (params?: any) =>
  api.get('/app-tool-categories', { params });

export const createAppToolCategory = (data: Partial<AppToolCategory>) =>
  api.post('/app-tool-categories', data);

export const updateAppToolCategory = (id: number, data: Partial<AppToolCategory>) =>
  api.put(`/app-tool-categories/${id}`, data);

export const deleteAppToolCategory = (id: number) =>
  api.delete(`/app-tool-categories/${id}`);

export const getAppTools = (params?: any) =>
  api.get('/app-tools', { params });

export const createAppTool = (data: Partial<AppTool>) =>
  api.post('/app-tools', data);

export const updateAppTool = (id: number, data: Partial<AppTool>) =>
  api.put(`/app-tools/${id}`, data);

export const deleteAppTool = (id: number) =>
  api.delete(`/app-tools/${id}`);

// ---- Template API ----

export const getTemplates = (params?: any) =>
  api.get('/templates', { params });

export const getTemplate = (id: number) =>
  api.get(`/templates/${id}`);

export const createTemplate = (data: Partial<Template>) =>
  api.post('/templates', data);

export const updateTemplate = (id: number, data: Partial<Template>) =>
  api.put(`/templates/${id}`, data);

export const deleteTemplate = (id: number) =>
  api.delete(`/templates/${id}`);
