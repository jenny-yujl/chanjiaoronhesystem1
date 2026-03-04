import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { initToken, clearToken } from '../lib/auth';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ImageUpload } from '../components/ui/ImageUpload';
import {
  getSections,
  createSection,
  updateSection,
  deleteSection,
  createModule,
  updateModule,
  deleteModule,
  getConfig,
  updateConfig,
  getBanners,
  createBanner,
  updateBanner,
  deleteBanner,
  getOrganizations,
  getMe,
  logout,
  getStatItems,
  createStatItem,
  updateStatItem,
  deleteStatItem,
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getAppToolCategories,
  createAppToolCategory,
  updateAppToolCategory,
  deleteAppToolCategory,
  getAppTools,
  createAppTool,
  updateAppTool,
  deleteAppTool,
  getTemplates,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  type Section,
  type Module,
  type SystemConfig,
  type Banner,
  type StatItem,
  type Product,
  type AppToolCategory,
  type AppTool,
  type OrgSummary,
  type CurrentUser,
  type Template,
  type CommunityModule
} from '../api/admin';

// ---- Helpers ----
const ROLE_LABELS: Record<string, string> = {
  ROLE_USER: '普通用户',
  ROLE_SUPER_ADMIN: '超级管理员',
  ROLE_ORG_ADMIN: '组织管理员',
  ROLE_TEACHER: '组织教师',
};

function formatTimestamp(ts: number): string {
  if (!ts) return '-';
  const d = new Date(ts * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// ---- Component ----
export default function Admin() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const activeTab = (searchParams.get('tab') as 'content' | 'ai_education' | 'settings' | 'marketing' | 'organizations' | 'account' | 'major_platform' | 'app_tools' | 'templates') || 'content';

  const setActiveTab = (tab: 'content' | 'ai_education' | 'settings' | 'marketing' | 'organizations' | 'account' | 'major_platform' | 'app_tools' | 'templates') => {
    setSearchParams(prev => {
      const newParams = new URLSearchParams(prev);
      newParams.set('tab', tab);
      if (tab === 'content') {
        newParams.set('page_type', 'home');
      } else if (tab === 'ai_education') {
        newParams.set('page_type', 'ai_education');
      }
      return newParams;
    });
  };

  const [sections, setSections] = useState<Section[]>([]);
  const [systemConfig, setSystemConfig] = useState<SystemConfig | null>(null);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [organizations, setOrganizations] = useState<OrgSummary[]>([]);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);

  // 模板管理状态
  const [templates, setTemplates] = useState<Template[]>([]);

  // 大平台管理状态
  const [statItems, setStatItems] = useState<StatItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [majorSections, setMajorSections] = useState<Section[]>([]);
  const [majorSubTab, setMajorSubTab] = useState<'major_banner' | 'major_stats' | 'major_products' | 'major_content'>('major_banner');
  const [isEditingStatItem, setIsEditingStatItem] = useState(false);
  const [currentStatItem, setCurrentStatItem] = useState<Partial<StatItem>>({});
  const [isEditingProduct, setIsEditingProduct] = useState(false);
  const [currentProduct, setCurrentProduct] = useState<Partial<Product>>({});
  const [featureInput, setFeatureInput] = useState('');
  // 组织多选状态 (Set for easier handling)
  const [selectedOrgIds, setSelectedOrgIds] = useState<Set<string>>(new Set());

  // 应用工具管理状态
  const [appToolCategories, setAppToolCategories] = useState<AppToolCategory[]>([]);
  const [appTools, setAppTools] = useState<AppTool[]>([]);
  const [appToolSubTab, setAppToolSubTab] = useState<'categories' | 'tools'>('categories');
  const [isEditingAppToolCat, setIsEditingAppToolCat] = useState(false);
  const [currentAppToolCat, setCurrentAppToolCat] = useState<Partial<AppToolCategory>>({});
  const [isEditingAppTool, setIsEditingAppTool] = useState(false);
  const [currentAppTool, setCurrentAppTool] = useState<Partial<AppTool>>({});

  // Page Type State for Content Tab
  const pageType = (searchParams.get('page_type') as 'home' | 'ai_education') || (activeTab === 'ai_education' ? 'ai_education' : 'home');
  const setPageType = (type: 'home' | 'ai_education') => {
    setSearchParams(prev => {
      const newParams = new URLSearchParams(prev);
      newParams.set('page_type', type);
      return newParams;
    });
  };

  // Dropdown
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Section Edit State
  const [isEditingSection, setIsEditingSection] = useState(false);
  const [currentSection, setCurrentSection] = useState<Partial<Section>>({});

  // Module Edit State
  const [isEditingModule, setIsEditingModule] = useState(false);
  const [currentModule, setCurrentModule] = useState<Partial<Module>>({});

  // Config Edit State
  const [currentConfig, setCurrentConfig] = useState<Partial<SystemConfig>>({});

  // Banner Edit State
  const [isEditingBanner, setIsEditingBanner] = useState(false);
  const [currentBanner, setCurrentBanner] = useState<Partial<Banner>>({});

  // Tag Input State
  const [tagInput, setTagInput] = useState('');

  // Mobile Sidebar State
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Click-outside to close user menu
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    // 管理后台入口立即初始化 token（从 URL ?token= 提取并存入 sessionStorage）
    initToken();
    // fetchConfig();
    // fetchBanners();
    fetchMe();
  }, []);

  useEffect(() => {
    if (activeTab === 'organizations') fetchOrganizations();
    if (activeTab === 'major_platform') {
      fetchMajorBanners();
      fetchStatItems();
      fetchProducts();
      fetchTemplates();
      fetchOrganizations();
    }
    if (activeTab === 'app_tools') {
      fetchAppToolCategories();
      fetchAppTools();
    }
    if (activeTab === 'templates') {
      fetchTemplates().then(async (res: any) => {
        const communityTemplates = res?.data?.filter((t: any) => t.type === 'community') || [];
        
        // 自动清理重复项（只保留第一个）
        if (communityTemplates.length > 1) {
          try {
            // 保留第一个（通常是 ID 最小或最早创建的，取决于后端排序，这里简单保留数组第一个）
            const [keep, ...duplicates] = communityTemplates;
            console.log(`Keeping template ${keep.id}, removing ${duplicates.length} duplicates.`);
            
            for (const t of duplicates) {
              await deleteTemplate(t.id);
            }
            // 清理完成后刷新列表
            fetchTemplates();
          } catch (e) {
            console.error('Failed to cleanup duplicate templates', e);
          }
        }
      });
    }
  }, [activeTab]);

  const fetchSections = async () => {
    try {
      const res = await getSections({ scope: 'admin', page_type: pageType });
      setSections(res.data || []);
    } catch (error) {
      console.error('Failed to fetch sections', error);
    }
  };

  useEffect(() => {
    if (activeTab === 'content' || activeTab === 'ai_education') fetchSections();
  }, [pageType, activeTab]);

  const fetchConfig = async () => {
    try {
      const res = await getConfig();
      setSystemConfig(res.data);
      setCurrentConfig(res.data || {});
    } catch (error) {
      console.error('Failed to fetch config', error);
    }
  };

  const fetchBanners = async () => {
    try {
      const res = await getBanners();
      setBanners(res.data || []);
    } catch (error) {
      console.error('Failed to fetch banners', error);
    }
  };

  const fetchMajorBanners = async () => {
    try {
      const res = await getBanners({ position: 'major_hero' });
      setBanners(res.data || []);
    } catch (error) {
      console.error('Failed to fetch major banners', error);
    }
  };

  const fetchStatItems = async () => {
    try {
      const res = await getStatItems({ scope: 'admin' });
      setStatItems(res.data || []);
    } catch (error) {
      console.error('Failed to fetch stat items', error);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await getProducts({ scope: 'admin' });
      setProducts(res.data || []);
    } catch (error) {
      console.error('Failed to fetch products', error);
    }
  };

  const fetchMajorSections = async () => {
    try {
      const res = await getSections({ scope: 'admin', page_type: 'major' });
      setMajorSections(res.data || []);
    } catch (error) {
      console.error('Failed to fetch major sections', error);
    }
  };

  const fetchOrganizations = async () => {
    try {
      const res = await getOrganizations();
      setOrganizations(res.data || []);
    } catch (error) {
      console.error('Failed to fetch organizations', error);
    }
  };

  const fetchMe = async () => {
    try {
      const res = await getMe();
      setCurrentUser(res.data);
    } catch (error) {
      console.error('Failed to fetch me', error);
    }
  };

  // 退出登录：清除本地 token + 通知后端清除 Session + 跳转 UC 登出
  const handleLogout = async () => {
    try {
      const res = await logout();
      clearToken();
      const ucLogoutUrl = res.data?.uc_logout_url;
      if (ucLogoutUrl) {
        window.location.href = ucLogoutUrl;
      } else {
        window.location.href = '/login';
      }
    } catch {
      clearToken();
      window.location.href = '/login';
    }
  };

  const fetchTemplates = async () => {
    try {
      const res = await getTemplates();
      setTemplates(res.data || []);
    } catch (err) { console.error(err); }
  };

  // --- Banner Handlers ---
  const handleSaveBanner = async () => {
    try {
      if (currentBanner.id) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { created_at, updated_at, ...updateData } = currentBanner as any;
        await updateBanner(currentBanner.id, updateData);
      } else {
        await createBanner(currentBanner);
      }
      setIsEditingBanner(false);
      setCurrentBanner({});
      fetchBanners();
    } catch (error) {
      console.error(error);
      alert('保存失败');
    }
  };

  const handleDeleteBanner = async (id: number) => {
    if (confirm('确定要删除吗？')) {
      await deleteBanner(id);
      if (activeTab === 'major_platform') {
        fetchMajorBanners();
      } else {
        fetchBanners();
      }
    }
  };

  // --- StatItem Handlers ---
  const handleSaveStatItem = async () => {
    try {
      if (currentStatItem.id) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { created_at, updated_at, ...updateData } = currentStatItem as any;
        await updateStatItem(currentStatItem.id, updateData);
      } else {
        await createStatItem(currentStatItem);
      }
      setIsEditingStatItem(false);
      setCurrentStatItem({});
      fetchStatItems();
    } catch (error: any) {
      console.error(error);
      const msg = error.response?.data?.error || error.message || '保存失败';
      alert(`保存失败: ${msg}`);
    }
  };

  const handleDeleteStatItem = async (id: number) => {
    if (confirm('确定要删除该统计项吗？')) {
      await deleteStatItem(id);
      fetchStatItems();
    }
  };

  // --- Product Handlers ---
  const handleSaveProduct = async () => {
    if (!currentProduct.template_id) {
      alert('请选择关联的产教大平台模板');
      return;
    }

    try {
      const entryData = {
        ...currentProduct,
        target_org_ids: Array.from(selectedOrgIds), // Ensure this is set
      };

      if (currentProduct.id) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { created_at, updated_at, ...updateData } = entryData as any;
        await updateProduct(currentProduct.id, updateData);
      } else {
        await createProduct(entryData);
      }
      setIsEditingProduct(false);
      setCurrentProduct({});
      setFeatureInput('');
      setSelectedOrgIds(new Set());
      fetchProducts();
    } catch (error: any) {
      console.error(error);
      const msg = error.response?.data?.error || error.message || '保存失败';
      alert(`保存失败: ${msg}`);
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (confirm('确定要删除该产品入口吗？')) {
      await deleteProduct(id);
      fetchProducts();
    }
  };

  // --- AppTool Handlers ---
  const fetchAppToolCategories = async () => {
    try {
      const res = await getAppToolCategories({ scope: 'admin' });
      setAppToolCategories(res.data || []);
    } catch (err) { console.error(err); }
  };

  const fetchAppTools = async () => {
    try {
      const res = await getAppTools({ scope: 'admin' });
      setAppTools(res.data || []);
    } catch (err) { console.error(err); }
  };

  const handleSaveAppToolCat = async () => {
    try {
      if (currentAppToolCat.id) {
        await updateAppToolCategory(currentAppToolCat.id, currentAppToolCat);
      } else {
        await createAppToolCategory(currentAppToolCat);
      }
      setIsEditingAppToolCat(false);
      setCurrentAppToolCat({});
      fetchAppToolCategories();
    } catch (err) { console.error(err); alert('保存失败'); }
  };

  const handleDeleteAppToolCat = async (id: number) => {
    if (confirm('删除分类将同时删除该分类下所有工具，确定继续？')) {
      await deleteAppToolCategory(id);
      fetchAppToolCategories();
      fetchAppTools();
    }
  };

  const handleSaveAppTool = async () => {
    try {
      if (currentAppTool.id) {
        await updateAppTool(currentAppTool.id, currentAppTool);
      } else {
        await createAppTool(currentAppTool);
      }
      setIsEditingAppTool(false);
      setCurrentAppTool({});
      fetchAppTools();
    } catch (err) { console.error(err); alert('保存失败'); }
  };

  const handleDeleteAppTool = async (id: number) => {
    if (confirm('确定要删除该工具吗？')) {
      await deleteAppTool(id);
      fetchAppTools();
    }
  };

  // --- Config Handlers ---
  const handleSaveConfig = async () => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { created_at, updated_at, ...updateData } = currentConfig as any;
      const res = await updateConfig(updateData);
      setSystemConfig(res.data);
      alert('保存成功');
    } catch (error) {
      console.error(error);
      alert('保存失败');
    }
  };

  // --- Section Handlers ---
  const handleSaveSection = async () => {
    try {
      if (currentSection.id) {
        const { modules, ...rest } = currentSection;
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { created_at, updated_at, ...updateData } = rest as any;
        await updateSection(currentSection.id, updateData);
      } else {
        await createSection({ ...currentSection, page_type: currentSection.page_type || pageType });
      }
      setIsEditingSection(false);
      setCurrentSection({});
      if (activeTab === 'major_platform') {
        fetchMajorSections();
      } else {
        fetchSections();
      }
    } catch (error) {
      console.error(error);
      alert('保存失败');
    }
  };

  const handleToggleSectionStatus = async (section: Section) => {
    try {
      const newStatus = section.status === 'published' ? 'draft' : 'published';
      const { modules, ...rest } = section;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { created_at, updated_at, ...updateData } = rest as any;
      await updateSection(section.id, { ...updateData, status: newStatus });
      if (activeTab === 'major_platform') {
        fetchMajorSections();
      } else {
        fetchSections();
      }
    } catch (error) {
      console.error(error);
      alert('状态更新失败');
    }
  };

  const handleDeleteSection = async (id: number) => {
    const confirmMsg = activeTab === 'content' 
      ? '删除专业群将同时删除其下所有模块，确定吗？'
      : '删除版块将同时删除其下所有内容，确定吗？';
    if (confirm(confirmMsg)) {
      await deleteSection(id);
      fetchSections();
    }
  };

  // --- Module Handlers ---
  const handleAddModule = (sectionId: number) => {
    setCurrentModule({ section_id: sectionId });
    setIsEditingModule(true);
  };

  const handleSaveModule = async () => {
    try {
      if (currentModule.id) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { created_at, updated_at, ...updateData } = currentModule as any;
        await updateModule(currentModule.id, updateData);
      } else {
        await createModule(currentModule);
      }
      setIsEditingModule(false);
      setCurrentModule({});
      if (activeTab === 'major_platform') {
        fetchMajorSections();
      } else {
        fetchSections();
      }
    } catch (error) {
      console.error(error);
      alert('保存失败');
    }
  };

  const handleToggleModuleStatus = async (module: Module) => {
    try {
      const newStatus = module.status === 'published' ? 'draft' : 'published';
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { created_at, updated_at, ...updateData } = module as any;
      await updateModule(module.id, { ...updateData, status: newStatus });
      if (activeTab === 'major_platform') {
        fetchMajorSections();
      } else {
        fetchSections();
      }
    } catch (error) {
      console.error(error);
      alert('状态更新失败');
    }
  };

  const handleDeleteModule = async (id: number) => {
    if (confirm('确定要删除吗？')) {
      await deleteModule(id);
      if (activeTab === 'major_platform') {
        fetchMajorSections();
      } else {
        fetchSections();
      }
    }
  };

  // ---- Sub-components ----
  const StatusBadge = ({ status }: { status: 'draft' | 'published' }) => (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
      status === 'published'
        ? 'bg-green-100 text-green-800'
        : 'bg-yellow-100 text-yellow-800'
    }`}>
      {status === 'published' ? '已发布' : '草稿'}
    </span>
  );

  const displayName = currentUser?.truename || currentUser?.username || systemConfig?.user_name || '管理员';
  const displayAvatar = currentUser?.avatar || systemConfig?.user_avatar;

  return (
    <div className="flex min-h-screen bg-gray-50 relative">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 flex flex-col transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0
      `}>
        <div className="p-6 border-b border-gray-100">
          <h1 className="text-xl font-bold text-gray-800">管理后台</h1>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          <button
            onClick={() => setActiveTab('content')}
            className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
              activeTab === 'content' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <span className="mr-3">📦</span>专业群管理
          </button>
          <button
            onClick={() => setActiveTab('ai_education')}
            className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
              activeTab === 'ai_education' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <span className="mr-3">🤖</span>AI+职业教育
          </button>
          <button
            onClick={() => setActiveTab('marketing')}
            className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
              activeTab === 'marketing' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <span className="mr-3">📢</span>营销管理
          </button>
          <button
            onClick={() => setActiveTab('organizations')}
            className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
              activeTab === 'organizations' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <span className="mr-3">🏢</span>组织列表
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
              activeTab === 'settings' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <span className="mr-3">⚙️</span>平台设置
          </button>
          {/* 产教融合大平台管理：仅超级管理员可见 */}
          {currentUser?.group_id === '0' && (
            <>
              <div className="mt-4 mb-1 px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">大平台管理</div>
              <button
                onClick={() => setActiveTab('major_platform')}
                className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                  activeTab === 'major_platform' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <span className="mr-3">🏛️</span>产教融合大平台管理
              </button>
              <button
                onClick={() => setActiveTab('app_tools')}
                className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                  activeTab === 'app_tools' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <span className="mr-3">🔧</span>应用工具管理
              </button>
              <button
                onClick={() => setActiveTab('templates')}
                className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                  activeTab === 'templates' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <span className="mr-3">📄</span>模板管理
              </button>
            </>
          )}
        </nav>

        {/* Avatar area with dropdown */}
        <div className="p-4 border-t border-gray-100 relative" ref={userMenuRef}>
          <button
            onClick={() => setShowUserMenu(v => !v)}
            className="w-full flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left"
          >
            {displayAvatar ? (
              <img src={displayAvatar} className="w-8 h-8 rounded-full bg-gray-100 object-cover flex-shrink-0" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-bold flex-shrink-0">
                {displayName[0] || 'A'}
              </div>
            )}
            <span className="text-sm font-medium text-gray-700 flex-1 truncate">{displayName}</span>
            <svg className={`w-4 h-4 text-gray-400 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* Dropdown menu */}
          {showUserMenu && (
            <div className="absolute bottom-full left-4 right-4 mb-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden z-10">
              <button
                onClick={() => { setActiveTab('account'); setShowUserMenu(false); }}
                className="w-full flex items-center gap-2 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <span>👤</span>账号管理
              </button>
              <div className="border-t border-gray-100" />
              <button
                onClick={() => { setShowUserMenu(false); handleLogout(); }}
                className="w-full flex items-center gap-2 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                <span>🚪</span>退出登录
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 p-4 lg:p-8 transition-all duration-300 w-full min-w-0">
        {/* Mobile Header */}
        <div className="lg:hidden flex items-center justify-between mb-6">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 rounded-lg text-gray-600 hover:bg-gray-100"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h1 className="text-lg font-bold text-gray-800">管理后台</h1>
          <div className="w-10" /> {/* Spacer */}
        </div>

        {/* ---- Content Tab (Home & AI Education) ---- */}
        {(activeTab === 'content' || activeTab === 'ai_education') && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">{activeTab === 'content' ? '专业群管理' : 'AI+职业教育管理'}</h2>
                <p className="text-sm text-gray-500 mt-1">{activeTab === 'content' ? '管理首页展示的专业群及其包含的模块内容' : '管理 AI+职业教育 页面展示的模型和内容'}</p>
              </div>
              <div className="flex items-center gap-4">
                <Button onClick={() => { setIsEditingSection(true); setCurrentSection({}); }} className="shadow-sm">
                  + {activeTab === 'content' ? '新建专业群' : '新建版块'}
                </Button>
              </div>
            </div>

            <div className="space-y-8">
              {sections.map(section => (
                <div key={section.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                  <div className="bg-gray-50/50 px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-xl font-bold text-gray-800">{section.title}</h2>
                          <StatusBadge status={section.status} />
                        </div>
                        <p className="text-sm text-gray-500 mt-1">{section.subtitle}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant={section.status === 'published' ? 'outline' : 'default'}
                        size="sm"
                        onClick={() => handleToggleSectionStatus(section)}
                        className={section.status === 'published' ? 'text-yellow-600 border-yellow-200 hover:bg-yellow-50' : 'bg-green-600 hover:bg-green-700 text-white'}
                      >
                        {section.status === 'published' ? '下架' : '发布'}
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => { setCurrentSection(section); setIsEditingSection(true); }}>编辑</Button>
                      <Button variant="destructive" size="sm" onClick={() => handleDeleteSection(section.id)}>删除</Button>
                    </div>
                  </div>

                  <div className="p-6">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">包含的模块</h3>
                      <Button size="sm" variant="ghost" className="text-blue-600 hover:text-blue-700 hover:bg-blue-50" onClick={() => handleAddModule(section.id)}>
                        + 添加模块
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      {section.modules && section.modules.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="min-w-full divide-y divide-gray-100">
                          <thead>
                            <tr className="text-left text-xs font-medium text-gray-500">
                              <th className="px-4 py-2">状态</th>
                              <th className="px-4 py-2">排序</th>
                              <th className="px-4 py-2">图标</th>
                              <th className="px-4 py-2">标题</th>
                              <th className="px-4 py-2">副标题</th>
                              <th className="px-4 py-2">跳转链接</th>
                              <th className="px-4 py-2 text-right">操作</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {section.modules.map(module => (
                              <tr key={module.id} className="hover:bg-gray-50/50 transition-colors">
                                <td className="px-4 py-3"><StatusBadge status={module.status} /></td>
                                <td className="px-4 py-3 text-sm text-gray-500">{module.sort_order}</td>
                                <td className="px-4 py-3">
                                  {module.icon_url && <img src={module.icon_url} className="w-8 h-8 object-contain rounded" />}
                                </td>
                                <td className="px-4 py-3 text-sm font-medium text-gray-900">{module.title}</td>
                                <td className="px-4 py-3 text-sm text-gray-500">{module.subtitle}</td>
                                <td className="px-4 py-3 text-sm text-gray-400 max-w-[200px] truncate">{module.target_url}</td>
                                <td className="px-4 py-3 text-right">
                                  <button
                                    onClick={() => handleToggleModuleStatus(module)}
                                    className={`text-sm mr-3 font-medium ${module.status === 'published' ? 'text-yellow-600 hover:text-yellow-800' : 'text-green-600 hover:text-green-800'}`}
                                  >
                                    {module.status === 'published' ? '下架' : '发布'}
                                  </button>
                                  <button onClick={() => { setCurrentModule(module); setIsEditingModule(true); }} className="text-blue-600 hover:text-blue-800 text-sm mr-3 font-medium">编辑</button>
                                  <button onClick={() => handleDeleteModule(module.id)} className="text-red-500 hover:text-red-700 text-sm font-medium">删除</button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        </div>
                      ) : (
                        <div className="text-center py-8 text-gray-400 bg-gray-50 rounded-lg border border-dashed border-gray-200">
                          暂无模块，点击上方按钮添加
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ---- Marketing Tab ---- */}
        {activeTab === 'marketing' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">营销管理</h2>
                <p className="text-sm text-gray-500 mt-1">管理 Banner 广告位和其他营销内容</p>
              </div>
              <Button onClick={() => { setIsEditingBanner(true); setCurrentBanner({ status: 'active', sort_order: 0 }); }} className="shadow-sm">
                + 新增 Banner
              </Button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100">
                <thead>
                  <tr className="text-left text-xs font-medium text-gray-500">
                    <th className="px-6 py-3">图片</th>
                    <th className="px-6 py-3">标题</th>
                    <th className="px-6 py-3">位置</th>
                    <th className="px-6 py-3">排序</th>
                    <th className="px-6 py-3">状态</th>
                    <th className="px-6 py-3 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {banners.map(banner => (
                    <tr key={banner.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <img src={banner.image_url} className="w-24 h-12 object-cover rounded-lg bg-gray-100" />
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{banner.title}</td>
                      <td className="px-6 py-4 text-sm text-gray-500">{banner.position}</td>
                      <td className="px-6 py-4 text-sm text-gray-500">{banner.sort_order}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          banner.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {banner.status === 'active' ? '启用' : '停用'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => { setCurrentBanner(banner); setIsEditingBanner(true); }} className="text-blue-600 hover:text-blue-800 text-sm mr-3 font-medium">编辑</button>
                        <button onClick={() => handleDeleteBanner(banner.id)} className="text-red-500 hover:text-red-700 text-sm font-medium">删除</button>
                      </td>
                    </tr>
                  ))}
                  {banners.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                        暂无 Banner 数据，点击右上角添加
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        )}

        {/* ---- Organizations Tab ---- */}
        {activeTab === 'organizations' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">组织列表</h2>
              <p className="text-sm text-gray-500 mt-1">已接入本系统的组织信息汇总</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100">
                <thead>
                  <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider bg-gray-50/50">
                    <th className="px-6 py-3">组织 ID</th>
                    <th className="px-6 py-3">组织名称</th>
                    <th className="px-6 py-3">用户数</th>
                    <th className="px-6 py-3">最近活跃</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {organizations.map(org => {
                    // 尝试从 UC 返回的 uc_info 中取组织名（字段名因 UC 版本而异）
                    const orgName = (org.uc_info?.name || org.uc_info?.org_name || org.uc_info?.title || '') as string;
                    return (
                      <tr key={org.pgroup_id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 text-xs font-bold">
                              {org.pgroup_id[0]?.toUpperCase() || 'O'}
                            </div>
                            <span className="text-sm font-mono text-gray-800">{org.pgroup_id}</span>
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700">{orgName || <span className="text-gray-400">-</span>}</td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                            {org.user_count} 人
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">{formatTimestamp(org.last_active_at)}</td>
                      </tr>
                    );
                  })}
                  {organizations.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-gray-400">
                        暂无组织数据
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        )}

        {/* ---- Settings Tab ---- */}
        {activeTab === 'settings' && (
          <div className="max-w-2xl">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900">平台设置</h2>
              <p className="text-sm text-gray-500 mt-1">配置系统的基础信息和外观</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 space-y-6">
              <Input
                label="平台名称"
                value={currentConfig.platform_name || ''}
                onChange={e => setCurrentConfig({ ...currentConfig, platform_name: e.target.value })}
                placeholder="请输入平台名称"
              />
              <ImageUpload
                label="平台 Logo"
                value={currentConfig.logo_url}
                onChange={url => setCurrentConfig({ ...currentConfig, logo_url: url })}
              />
              <ImageUpload
                label="管理中台 Banner"
                value={currentConfig.banner_url}
                onChange={url => setCurrentConfig({ ...currentConfig, banner_url: url })}
              />
              <div className="pt-4 border-t border-gray-100">
                <h3 className="text-sm font-medium text-gray-900 mb-4">管理员信息</h3>
                <div className="space-y-4">
                  <Input
                    label="管理员姓名"
                    value={currentConfig.user_name || ''}
                    onChange={e => setCurrentConfig({ ...currentConfig, user_name: e.target.value })}
                    placeholder="例如：管理员"
                  />
                  <ImageUpload
                    label="管理员头像"
                    value={currentConfig.user_avatar}
                    onChange={url => setCurrentConfig({ ...currentConfig, user_avatar: url })}
                  />
                </div>
              </div>

              <div className="pt-6 flex justify-end">
                <Button onClick={handleSaveConfig} className="w-full sm:w-auto">
                  保存更改
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ---- Account Tab ---- */}
        {activeTab === 'account' && (
          <div className="max-w-2xl space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">账号管理</h2>
              <p className="text-sm text-gray-500 mt-1">当前登录账号的基本信息</p>
            </div>

            {currentUser ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                {/* Avatar header */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-8 py-6 flex items-center gap-5">
                  {currentUser.avatar ? (
                    <img src={currentUser.avatar} className="w-16 h-16 rounded-full object-cover border-2 border-white shadow" />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-blue-500 flex items-center justify-center text-white text-2xl font-bold shadow">
                      {(currentUser.truename || currentUser.username || '?')[0]}
                    </div>
                  )}
                  <div>
                    <div className="text-lg font-bold text-gray-900">{currentUser.truename || currentUser.username}</div>
                    <div className="text-sm text-gray-500 mt-0.5">@{currentUser.username}</div>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {currentUser.roles?.map(role => (
                        <span key={role} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700">
                          {ROLE_LABELS[role] || role}
                        </span>
                      ))}
                      {currentUser.is_demo === 1 && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-700">
                          演示账号
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Info grid */}
                <div className="px-8 py-6 space-y-0 divide-y divide-gray-50">
                  <InfoRow label="UID" value={String(currentUser.uid)} />
                  <InfoRow label="手机号" value={currentUser.mobile || '-'} />
                  <InfoRow label="邮箱" value={currentUser.email || '-'} />
                  <InfoRow label="组织 ID" value={currentUser.group_id || '-'} />
                  <InfoRow label="父组织 ID" value={currentUser.pgroup_id || '-'} />
                  <InfoRow
                    label="平台权限"
                    value={[
                      currentUser.visit_status === 1 ? '访客 (visitor)' : '',
                      currentUser.is_author === 1 ? '创作者 (creator)' : '',
                    ].filter(Boolean).join('、') || '无'}
                  />
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center text-gray-400">
                加载中...
              </div>
            )}
          </div>
        )}
      </main>

      {/* ---- Modals ---- */}

      {/* Section Modal */}
      {isEditingSection && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white p-8 rounded-xl w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold mb-6 text-gray-800">
              {currentSection.id 
                ? (activeTab === 'content' ? '编辑专业群' : '编辑版块')
                : (activeTab === 'content' ? '新建专业群' : '新建版块')}
            </h2>
            <div className="space-y-4">
              <Input 
                label={activeTab === 'content' ? '专业群标题' : '版块标题'} 
                value={currentSection.title || ''} 
                onChange={e => setCurrentSection({ ...currentSection, title: e.target.value })} 
                placeholder={activeTab === 'content' ? '例如：找课程' : '例如：首推模型'} 
              />
              <Input 
                label="副标题" 
                value={currentSection.subtitle || ''} 
                onChange={e => setCurrentSection({ ...currentSection, subtitle: e.target.value })} 
                placeholder={activeTab === 'content' ? '例如：智慧课堂，打造高效学习新生态' : '例如：方舟平台首推旗舰模型'} 
              />
              <Input label="排序权重" type="number" value={currentSection.sort_order || 0} onChange={e => setCurrentSection({ ...currentSection, sort_order: parseInt(e.target.value) })} placeholder="数字越小越靠前" />
              <div className="flex justify-end gap-3 mt-8">
                <Button variant="outline" onClick={() => setIsEditingSection(false)}>取消</Button>
                <Button onClick={handleSaveSection}>保存</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Module Modal */}
      {isEditingModule && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white p-8 rounded-xl w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold mb-6 text-gray-800">{currentModule.id ? '编辑模块' : '新增模块'}</h2>
            <div className="space-y-4">
              <Input label="标题" value={currentModule.title || ''} onChange={e => setCurrentModule({ ...currentModule, title: e.target.value })} />
              <Input label="副标题" value={currentModule.subtitle || ''} onChange={e => setCurrentModule({ ...currentModule, subtitle: e.target.value })} />
              <ImageUpload label="模块图标" value={currentModule.icon_url} onChange={url => setCurrentModule({ ...currentModule, icon_url: url })} />
              <Input label="跳转链接" value={currentModule.target_url || ''} onChange={e => setCurrentModule({ ...currentModule, target_url: e.target.value })} />
              <Input label="排序权重" type="number" value={currentModule.sort_order || 0} onChange={e => setCurrentModule({ ...currentModule, sort_order: parseInt(e.target.value) })} />

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">标签 (最多5个)</label>
                <div className="flex flex-wrap gap-2 mb-2 min-h-[24px]">
                  {currentModule.tags?.map((tag, index) => (
                    <span key={index} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {tag}
                      <button type="button" onClick={() => {
                        const newTags = [...(currentModule.tags || [])];
                        newTags.splice(index, 1);
                        setCurrentModule({ ...currentModule, tags: newTags });
                      }} className="ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-full text-blue-400 hover:bg-blue-200 hover:text-blue-500 focus:outline-none">×</button>
                    </span>
                  ))}
                </div>
                {(currentModule.tags?.length || 0) < 5 && (
                  <div className="flex gap-2">
                    <Input
                      value={tagInput}
                      onChange={e => setTagInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (tagInput.trim()) {
                            setCurrentModule({ ...currentModule, tags: [...(currentModule.tags || []), tagInput.trim()] });
                            setTagInput('');
                          }
                        }
                      }}
                      placeholder="输入标签后按回车添加"
                      className="flex-1"
                    />
                    <Button type="button" variant="outline" onClick={() => {
                      if (tagInput.trim()) {
                        setCurrentModule({ ...currentModule, tags: [...(currentModule.tags || []), tagInput.trim()] });
                        setTagInput('');
                      }
                    }}>添加</Button>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 mt-8">
                <Button variant="outline" onClick={() => setIsEditingModule(false)}>取消</Button>
                <Button onClick={handleSaveModule}>保存</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Banner Modal */}
      {isEditingBanner && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white p-8 rounded-xl w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold mb-6 text-gray-800">{currentBanner.id ? '编辑 Banner' : '新增 Banner'}</h2>
            <div className="space-y-4">
              <Input label="标题" value={currentBanner.title || ''} onChange={e => setCurrentBanner({ ...currentBanner, title: e.target.value })} placeholder="例如：首页顶部大图" />
              <Input label="显示位置 (Key)" value={currentBanner.position || ''} onChange={e => setCurrentBanner({ ...currentBanner, position: e.target.value })} placeholder="例如：home_top, login_page" />
              <ImageUpload label="Banner 图片" value={currentBanner.image_url} onChange={url => setCurrentBanner({ ...currentBanner, image_url: url })} />
              <Input label="跳转链接" value={currentBanner.link_url || ''} onChange={e => setCurrentBanner({ ...currentBanner, link_url: e.target.value })} placeholder="点击后的跳转地址" />
              <Input label="按钮文字（可选）" value={currentBanner.button_text || ''} onChange={e => setCurrentBanner({ ...currentBanner, button_text: e.target.value })} placeholder="例如：了解更多（留空则不显示按钮）" />
              <Input label="排序权重" type="number" value={currentBanner.sort_order || 0} onChange={e => setCurrentBanner({ ...currentBanner, sort_order: parseInt(e.target.value) })} />
              <div className="flex items-center gap-2 pt-2">
                <label className="text-sm font-medium text-gray-700">状态：</label>
                <select
                  value={currentBanner.status || 'active'}
                  onChange={e => setCurrentBanner({ ...currentBanner, status: e.target.value as 'active' | 'inactive' })}
                  className="border border-gray-300 rounded-md text-sm px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="active">启用</option>
                  <option value="inactive">停用</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 mt-8">
                <Button variant="outline" onClick={() => setIsEditingBanner(false)}>取消</Button>
                <Button onClick={handleSaveBanner}>保存</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---- 产教融合大平台管理 Tab ---- */}
      {activeTab === 'major_platform' && (
        <div className="space-y-6 w-full">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">产教融合大平台管理</h2>
            <p className="text-sm text-gray-500 mt-1">管理大平台门户页的 Banner、统计数据、产品入口和宣传内容</p>
          </div>

          {/* 子 Tab 导航 */}
          <div className="flex gap-1 bg-gray-100 p-1 rounded-lg w-fit max-w-full overflow-x-auto">
            {[
              { key: 'major_banner', label: '🖼️ Hero Banner' },
              { key: 'major_stats', label: '📊 统计数据' },
              { key: 'major_products', label: '📦 产品列表' },
              { key: 'major_content', label: '📝 宣传内容' },
            ].map(item => (
              <button
                key={item.key}
                onClick={() => {
                  setMajorSubTab(item.key as typeof majorSubTab);
                  if (item.key === 'major_banner') fetchMajorBanners();
                  if (item.key === 'major_stats') fetchStatItems();
                  if (item.key === 'major_products') fetchProducts();
                  if (item.key === 'major_content') fetchMajorSections();
                }}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                  majorSubTab === item.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Hero Banner 子Tab */}
          {majorSubTab === 'major_banner' && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="bg-gray-50/50 px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-gray-800">Hero Banner 管理</h3>
                  <p className="text-xs text-gray-500 mt-0.5">位置标识：major_hero</p>
                </div>
                <Button onClick={() => {
                  setCurrentBanner({ position: 'major_hero', status: 'active' });
                  setIsEditingBanner(true);
                }}>+ 新增 Banner</Button>
              </div>
              <div className="p-6">
                {banners.filter(b => b.position === 'major_hero').length === 0 ? (
                  <p className="text-center text-gray-400 py-10">暂无 Hero Banner，点击右上角新增</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-100">
                    <thead>
                      <tr className="text-left text-xs font-medium text-gray-500">
                        <th className="px-4 py-2">状态</th>
                        <th className="px-4 py-2">排序</th>
                        <th className="px-4 py-2">图片</th>
                        <th className="px-4 py-2">标题</th>
                        <th className="px-4 py-2">跳转链接</th>
                        <th className="px-4 py-2">按钮文字</th>
                        <th className="px-4 py-2 text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {banners.filter(b => b.position === 'major_hero').map(banner => (
                        <tr key={banner.id} className="hover:bg-gray-50/50">
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${banner.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>
                              {banner.status === 'active' ? '启用' : '停用'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-500">{banner.sort_order}</td>
                          <td className="px-4 py-3">
                            {banner.image_url && <img src={banner.image_url} className="h-10 w-20 object-cover rounded border border-gray-100" />}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">{banner.title}</td>
                          <td className="px-4 py-3 text-sm text-gray-500 max-w-[160px] truncate">{banner.link_url}</td>
                          <td className="px-4 py-3 text-sm text-gray-500">{banner.button_text || '-'}</td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex justify-end gap-2">
                              <Button variant="outline" size="sm" onClick={() => { setCurrentBanner(banner); setIsEditingBanner(true); }}>编辑</Button>
                              <Button variant="destructive" size="sm" onClick={() => handleDeleteBanner(banner.id)}>删除</Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 统计数据 子Tab */}
          {majorSubTab === 'major_stats' && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="bg-gray-50/50 px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-gray-800">统计数据管理</h3>
                  <p className="text-xs text-gray-500 mt-0.5">展示在大平台门户页的关键数据指标</p>
                </div>
                <Button onClick={() => { setCurrentStatItem({ status: 'active' }); setIsEditingStatItem(true); }}>+ 新增统计项</Button>
              </div>
              <div className="p-6">
                {statItems.length === 0 ? (
                  <p className="text-center text-gray-400 py-10">暂无统计项</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-100">
                    <thead>
                      <tr className="text-left text-xs font-medium text-gray-500">
                        <th className="px-4 py-2">状态</th>
                        <th className="px-4 py-2">排序</th>
                        <th className="px-4 py-2">图标</th>
                        <th className="px-4 py-2">标签</th>
                        <th className="px-4 py-2">数值</th>
                        <th className="px-4 py-2">单位</th>
                        <th className="px-4 py-2 text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {statItems.map(item => (
                        <tr key={item.id} className="hover:bg-gray-50/50">
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${item.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>
                              {item.status === 'active' ? '启用' : '停用'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-500">{item.sort_order}</td>
                          <td className="px-4 py-3 text-sm">{item.icon}</td>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.label}</td>
                          <td className="px-4 py-3 text-sm text-blue-600 font-bold">{item.value}</td>
                          <td className="px-4 py-3 text-sm text-gray-500">{item.unit}</td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex justify-end gap-2">
                              <Button variant="outline" size="sm" onClick={() => { setCurrentStatItem(item); setIsEditingStatItem(true); }}>编辑</Button>
                              <Button variant="destructive" size="sm" onClick={() => handleDeleteStatItem(item.id)}>删除</Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 产品入口 子Tab */}
          {majorSubTab === 'major_products' && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="bg-gray-50/50 px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-gray-800">产品列表</h3>
                  <p className="text-xs text-gray-500 mt-0.5">配置大平台门户页展示的产品列表</p>
                </div>
                <Button onClick={() => { 
                  setCurrentProduct({ status: 'draft', features: [] }); 
                  setFeatureInput(''); 
                  setSelectedOrgIds(new Set());
                  setIsEditingProduct(true); 
                }}>+ 新增产品</Button>
              </div>
              <div className="p-6">
                {products.length === 0 ? (
                  <p className="text-center text-gray-400 py-10">暂无产品数据</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-100">
                    <thead>
                      <tr className="text-left text-xs font-medium text-gray-500">
                        <th className="px-4 py-2">状态</th>
                        <th className="px-4 py-2">排序</th>
                        <th className="px-4 py-2">封面</th>
                        <th className="px-4 py-2">名称</th>
                        <th className="px-4 py-2">副标题</th>
                        <th className="px-4 py-2">跳转路径</th>
                        <th className="px-4 py-2">特性标签</th>
                        <th className="px-4 py-2 text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {products.map(entry => (
                        <tr key={entry.id} className="hover:bg-gray-50/50">
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${entry.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                              {entry.status === 'published' ? '已发布' : '草稿'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-500">{entry.sort_order}</td>
                          <td className="px-4 py-3">
                            {entry.cover_url && <img src={entry.cover_url} className="h-10 w-16 object-cover rounded border border-gray-100" />}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">{entry.title}</td>
                          <td className="px-4 py-3 text-sm text-gray-500 max-w-[120px] truncate">{entry.subtitle}</td>
                          <td className="px-4 py-3 text-sm text-gray-500 max-w-[140px] truncate">{entry.target_url}</td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1">
                              {entry.features?.slice(0, 3).map((f, i) => (
                                <span key={i} className="text-xs bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded">{f}</span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex justify-end gap-2">
                              <Button variant="outline" size="sm" onClick={() => {
                                setCurrentProduct(entry);
                                setFeatureInput('');
                                setSelectedOrgIds(new Set(entry.target_org_ids || []));
                                setIsEditingProduct(true);
                              }}>编辑</Button>
                              <Button variant="destructive" size="sm" onClick={() => handleDeleteProduct(entry.id)}>删除</Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 宣传内容 子Tab（复用 Section/Module，page_type=major） */}
          {majorSubTab === 'major_content' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">宣传内容管理</h3>
                  <p className="text-xs text-gray-500 mt-0.5">page_type = major，展示在大平台门户页底部</p>
                </div>
                <Button onClick={() => { setIsEditingSection(true); setCurrentSection({ page_type: 'major' }); }}>+ 新建版块</Button>
              </div>
              <div className="space-y-6">
                {majorSections.map(section => (
                  <div key={section.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="bg-gray-50/50 px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-base font-bold text-gray-800">{section.title}</h4>
                            <StatusBadge status={section.status} />
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">{section.subtitle}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant={section.status === 'published' ? 'outline' : 'default'} size="sm"
                          onClick={() => handleToggleSectionStatus(section)}
                          className={section.status === 'published' ? 'text-yellow-600 border-yellow-200 hover:bg-yellow-50' : 'bg-green-600 hover:bg-green-700 text-white'}>
                          {section.status === 'published' ? '下架' : '发布'}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => { setCurrentSection(section); setIsEditingSection(true); }}>编辑</Button>
                        <Button variant="destructive" size="sm" onClick={() => { handleDeleteSection(section.id); fetchMajorSections(); }}>删除</Button>
                      </div>
                    </div>
                    <div className="p-6">
                      <div className="flex justify-between items-center mb-3">
                        <h5 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">包含的模块</h5>
                        <Button size="sm" variant="ghost" className="text-blue-600 hover:text-blue-700 hover:bg-blue-50" onClick={() => handleAddModule(section.id)}>
                          + 添加模块
                        </Button>
                      </div>
                      {section.modules && section.modules.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="min-w-full divide-y divide-gray-100">
                          <thead>
                            <tr className="text-left text-xs font-medium text-gray-500">
                              <th className="px-4 py-2">状态</th>
                              <th className="px-4 py-2">排序</th>
                              <th className="px-4 py-2">标题</th>
                              <th className="px-4 py-2">副标题</th>
                              <th className="px-4 py-2">跳转路径</th>
                              <th className="px-4 py-2 text-right">操作</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {section.modules.map(mod => (
                              <tr key={mod.id} className="hover:bg-gray-50/50">
                                <td className="px-4 py-3"><StatusBadge status={mod.status} /></td>
                                <td className="px-4 py-3 text-sm text-gray-500">{mod.sort_order}</td>
                                <td className="px-4 py-3 text-sm font-medium text-gray-900">{mod.title}</td>
                                <td className="px-4 py-3 text-sm text-gray-500">{mod.subtitle}</td>
                                <td className="px-4 py-3 text-sm text-gray-500">{mod.target_url}</td>
                                <td className="px-4 py-3 text-right">
                                  <div className="flex justify-end gap-2">
                                    <Button variant="outline" size="sm" onClick={() => { setCurrentModule(mod); setIsEditingModule(true); }}>编辑</Button>
                                    <Button variant="destructive" size="sm" onClick={() => { handleDeleteModule(mod.id); fetchMajorSections(); }}>删除</Button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-400 text-center py-6">暂无模块</p>
                      )}
                    </div>
                  </div>
                ))}
                {majorSections.length === 0 && (
                  <p className="text-center text-gray-400 py-10 bg-white rounded-xl border border-dashed border-gray-200">暂无宣传内容版块</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* StatItem Modal */}
      {isEditingStatItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white p-8 rounded-xl w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold mb-6 text-gray-800">{currentStatItem.id ? '编辑统计项' : '新增统计项'}</h2>
            <div className="space-y-4">
              <Input label="标签名" value={currentStatItem.label || ''} onChange={e => setCurrentStatItem({ ...currentStatItem, label: e.target.value })} placeholder="例如：合作院校" />
              <Input label="数值" value={currentStatItem.value || ''} onChange={e => setCurrentStatItem({ ...currentStatItem, value: e.target.value })} placeholder="例如：500+" />
              <Input label="单位" value={currentStatItem.unit || ''} onChange={e => setCurrentStatItem({ ...currentStatItem, unit: e.target.value })} placeholder="例如：所、家、个" />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">图标标识</label>
                <select
                  value={currentStatItem.icon || ''}
                  onChange={e => setCurrentStatItem({ ...currentStatItem, icon: e.target.value })}
                  className="w-full border border-gray-300 rounded-md text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">选择图标</option>
                  <option value="school">🏫 院校</option>
                  <option value="enterprise">🏢 企业</option>
                  <option value="major">📚 专业群</option>
                  <option value="student">👨‍🎓 学员</option>
                  <option value="course">📖 课程</option>
                  <option value="teacher">👨‍🏫 教师</option>
                  <option value="project">🔬 项目</option>
                  <option value="default">📊 其他</option>
                </select>
              </div>
              <Input label="排序权重" type="number" value={currentStatItem.sort_order || 0} onChange={e => setCurrentStatItem({ ...currentStatItem, sort_order: parseInt(e.target.value) || 0 })} />
              <div className="flex items-center gap-2 pt-1">
                <label className="text-sm font-medium text-gray-700">状态：</label>
                <select
                  value={currentStatItem.status || 'active'}
                  onChange={e => setCurrentStatItem({ ...currentStatItem, status: e.target.value as 'active' | 'inactive' })}
                  className="border border-gray-300 rounded-md text-sm px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="active">启用</option>
                  <option value="inactive">停用</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 mt-8">
                <Button variant="outline" onClick={() => { setIsEditingStatItem(false); setCurrentStatItem({}); }}>取消</Button>
                <Button onClick={handleSaveStatItem}>保存</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Product Edit Modal */}
      {isEditingProduct && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white z-10">
              <h3 className="text-lg font-bold text-gray-900">编辑产品</h3>
              <button onClick={() => setIsEditingProduct(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Basic Info */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">产品名称</label>
                <input
                  type="text"
                  value={currentProduct.title || ''}
                  onChange={e => setCurrentProduct({ ...currentProduct, title: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">副标题</label>
                <input
                  type="text"
                  value={currentProduct.subtitle || ''}
                  onChange={e => setCurrentProduct({ ...currentProduct, subtitle: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">详细描述</label>
                <textarea
                  value={currentProduct.description || ''}
                  onChange={e => setCurrentProduct({ ...currentProduct, description: e.target.value })}
                  rows={3}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Template Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">关联模板 *</label>
                <select
                  value={currentProduct.template_id || ''}
                  onChange={e => setCurrentProduct({ ...currentProduct, template_id: parseInt(e.target.value) || undefined })}
                  className="w-full border border-gray-300 rounded-md text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">请选择模板</option>
                  {templates.filter(t => t.status === 'active').map(t => (
                    <option key={t.id} value={t.id}>
                      [{t.type === 'community' ? '共同体' : t.type === 'city_community' ? '市域联合体' : '其他'}] {t.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">选择关联的模板；关联后将自动跳转至对应模板页</p>
              </div>

              {/* Images */}
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">图标</label>
                  <div className="flex items-center space-x-4">
                    {currentProduct.icon_url && (
                      <img src={currentProduct.icon_url} alt="Icon" className="w-12 h-12 rounded bg-gray-50 object-cover" />
                    )}
                    <ImageUpload
                      value={currentProduct.icon_url}
                      onChange={(url) => setCurrentProduct(prev => ({ ...prev, icon_url: url }))}
                      className="flex-1"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">封面图</label>
                  <div className="flex items-center space-x-4">
                    {currentProduct.cover_url && (
                      <img src={currentProduct.cover_url} alt="Cover" className="w-16 h-10 rounded bg-gray-50 object-cover" />
                    )}
                    <ImageUpload
                      value={currentProduct.cover_url}
                      onChange={(url) => setCurrentProduct(prev => ({ ...prev, cover_url: url }))}
                      className="flex-1"
                    />
                  </div>
                </div>
              </div>

              {/* Features */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">特性标签 (最多4个)</label>
                <div className="flex space-x-2 mb-2">
                  <input
                    type="text"
                    value={featureInput}
                    onChange={e => setFeatureInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (featureInput && (currentProduct.features?.length || 0) < 4) {
                          setCurrentProduct({
                            ...currentProduct,
                            features: [...(currentProduct.features || []), featureInput]
                          });
                          setFeatureInput('');
                        }
                      }
                    }}
                    placeholder="输入标签后按回车添加"
                    className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <Button
                    type="button"
                    onClick={() => {
                      if (featureInput && (currentProduct.features?.length || 0) < 4) {
                        setCurrentProduct({
                          ...currentProduct,
                          features: [...(currentProduct.features || []), featureInput]
                        });
                        setFeatureInput('');
                      }
                    }}
                    disabled={(currentProduct.features?.length || 0) >= 4}
                  >
                    添加
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {currentProduct.features?.map((f, i) => (
                    <span key={i} className="inline-flex items-center px-2 py-1 rounded bg-blue-50 text-blue-700 text-xs">
                      {f}
                      <button
                        onClick={() => setCurrentProduct({
                          ...currentProduct,
                          features: currentProduct.features?.filter((_, idx) => idx !== i)
                        })}
                        className="ml-1 text-blue-400 hover:text-blue-600"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">排序权重</label>
                  <input
                    type="number"
                    value={currentProduct.sort_order || 0}
                    onChange={e => setCurrentProduct({ ...currentProduct, sort_order: parseInt(e.target.value) || 0 })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Target Organizations Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">归属组织 (多选)</label>
                <div className="border border-gray-300 rounded-md p-3 max-h-40 overflow-y-auto space-y-2">
                  {organizations.map(org => (
                    <label key={org.id} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-1 rounded">
                      <input
                        type="checkbox"
                        checked={selectedOrgIds.has(org.pgroup_id)}
                        onChange={e => {
                          const newSet = new Set(selectedOrgIds);
                          if (e.target.checked) {
                            newSet.add(org.pgroup_id);
                          } else {
                            newSet.delete(org.pgroup_id);
                          }
                          setSelectedOrgIds(newSet);
                        }}
                        className="rounded text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{org.name} <span className="text-gray-400 text-xs">({org.pgroup_id})</span></span>
                    </label>
                  ))}
                  {organizations.length === 0 && <p className="text-sm text-gray-400">暂无组织数据</p>}
                </div>
                <p className="text-xs text-gray-500 mt-1">只有被选中的组织下的用户才会看到此产品入口</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">状态</label>
                <select
                  value={currentProduct.status || 'draft'}
                  onChange={e => setCurrentProduct({ ...currentProduct, status: e.target.value as 'draft' | 'published' })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="draft">草稿</option>
                  <option value="published">发布</option>
                </select>
              </div>
            </div>

            <div className="p-6 border-t border-gray-100 flex justify-end gap-3 sticky bottom-0 bg-white z-10">
              <Button variant="outline" onClick={() => setIsEditingProduct(false)}>取消</Button>
              <Button onClick={handleSaveProduct}>保存</Button>
            </div>
          </div>
        </div>
      )}

      {/* ── 应用工具管理 ── */}
      {activeTab === 'app_tools' && (
        <div className="p-6 w-full">
          {/* ... (existing app tools content) ... */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">应用工具管理</h2>
              <p className="text-sm text-gray-500 mt-1">管理渠道中心的应用工具分类和工具列表（仅超级管理员可见）</p>
            </div>
          </div>

          {/* Sub Tabs */}
          <div className="flex gap-1 p-1 bg-gray-100 rounded-lg w-fit mb-6">
            {([
              { key: 'categories', label: '分类管理' },
              { key: 'tools', label: '工具管理' },
            ] as const).map(item => (
              <button
                key={item.key}
                onClick={() => setAppToolSubTab(item.key)}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${
                  appToolSubTab === item.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* ── 分类管理 ── */}
          {appToolSubTab === 'categories' && (
            <div>
              <div className="flex justify-end mb-4">
                <Button onClick={() => { setCurrentAppToolCat({ status: 'active', sort_order: 0 }); setIsEditingAppToolCat(true); }}>
                  + 新增分类
                </Button>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                    <tr>
                      <th className="px-4 py-3 text-left">ID</th>
                      <th className="px-4 py-3 text-left">分类名称</th>
                      <th className="px-4 py-3 text-left">描述</th>
                      <th className="px-4 py-3 text-left">排序</th>
                      <th className="px-4 py-3 text-left">状态</th>
                      <th className="px-4 py-3 text-left">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {appToolCategories.length === 0 ? (
                      <tr><td colSpan={6} className="text-center py-10 text-gray-400">暂无分类，点击右上角新增</td></tr>
                    ) : appToolCategories.map(cat => (
                      <tr key={cat.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 text-gray-500">{cat.id}</td>
                        <td className="px-4 py-3 font-medium text-gray-900">
                          <div className="flex items-center gap-2">
                            {cat.icon_url && <img src={cat.icon_url} className="w-5 h-5 object-contain rounded" alt="" />}
                            {cat.name}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-500 max-w-xs truncate">{cat.description || '-'}</td>
                        <td className="px-4 py-3 text-gray-500">{cat.sort_order}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium ${cat.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                            {cat.status === 'active' ? '启用' : '停用'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Button size="sm" variant="outline" onClick={() => { setCurrentAppToolCat(cat); setIsEditingAppToolCat(true); }}>编辑</Button>
                            <Button size="sm" variant="destructive" onClick={() => handleDeleteAppToolCat(cat.id)}>删除</Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── 工具管理 ── */}
          {appToolSubTab === 'tools' && (
            <div>
              <div className="flex justify-end mb-4">
                <Button onClick={() => { setCurrentAppTool({ status: 'published', sort_order: 0 }); setIsEditingAppTool(true); }}>
                  + 新增工具
                </Button>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                    <tr>
                      <th className="px-4 py-3 text-left">ID</th>
                      <th className="px-4 py-3 text-left">工具名称</th>
                      <th className="px-4 py-3 text-left">所属分类</th>
                      <th className="px-4 py-3 text-left">描述</th>
                      <th className="px-4 py-3 text-left">排序</th>
                      <th className="px-4 py-3 text-left">状态</th>
                      <th className="px-4 py-3 text-left">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {appTools.length === 0 ? (
                      <tr><td colSpan={7} className="text-center py-10 text-gray-400">暂无工具，点击右上角新增</td></tr>
                    ) : appTools.map(tool => (
                      <tr key={tool.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 text-gray-500">{tool.id}</td>
                        <td className="px-4 py-3 font-medium text-gray-900">
                          <div className="flex items-center gap-2">
                            {tool.icon_url && <img src={tool.icon_url} className="w-5 h-5 object-contain rounded" alt="" />}
                            {tool.name}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-500">
                          {appToolCategories.find(c => c.id === tool.category_id)?.name || '-'}
                        </td>
                        <td className="px-4 py-3 text-gray-500 max-w-xs truncate">{tool.description || '-'}</td>
                        <td className="px-4 py-3 text-gray-500">{tool.sort_order}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium ${tool.status === 'published' ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
                            {tool.status === 'published' ? '已发布' : '草稿'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Button size="sm" variant="outline" onClick={() => { setCurrentAppTool(tool); setIsEditingAppTool(true); }}>编辑</Button>
                            <Button size="sm" variant="destructive" onClick={() => handleDeleteAppTool(tool.id)}>删除</Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── 模板管理 ── */}
      {activeTab === 'templates' && (
        <div className="p-6 w-full">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">模板管理</h2>
              <p className="text-sm text-gray-500 mt-1">管理前端会用到的各种模块模板</p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">ID</th>
                  <th className="px-4 py-3 text-left">模板名称</th>
                  <th className="px-4 py-3 text-left">类型</th>
                  <th className="px-4 py-3 text-left">配置</th>
                  <th className="px-4 py-3 text-left">状态</th>
                  <th className="px-4 py-3 text-left">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {templates.filter(t => ['community', 'city_community'].includes(t.type)).length === 0 && (
                   <tr><td colSpan={6} className="text-center py-10 text-gray-400">暂无模板数据</td></tr>
                )}
                {templates.filter(t => ['community', 'city_community'].includes(t.type)).map(tmpl => (
                  <tr key={tmpl.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-500">{tmpl.id}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{tmpl.name}</td>
                    <td className="px-4 py-3 text-gray-500">
                      {tmpl.type === 'major_platform' ? '产教大平台模板' : tmpl.type === 'community' ? '共同体模板' : tmpl.type}
                    </td>
                    <td className="px-4 py-3 text-gray-500 max-w-xs truncate">{tmpl.config || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium ${tmpl.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {tmpl.status === 'active' ? '启用' : '停用'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="outline" onClick={() => navigate(`/admin/template/${tmpl.id}`)}>编辑</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── 分类编辑模态框 ── */}
      {isEditingAppToolCat && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">{currentAppToolCat.id ? '编辑分类' : '新增分类'}</h3>
              <button onClick={() => { setIsEditingAppToolCat(false); setCurrentAppToolCat({}); }} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
            </div>
            <div className="p-6 space-y-4">
              <Input label="分类名称 *" value={currentAppToolCat.name || ''} onChange={e => setCurrentAppToolCat({ ...currentAppToolCat, name: e.target.value })} placeholder="例如：开发工具、设计工具" />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">分类描述</label>
                <textarea
                  value={currentAppToolCat.description || ''}
                  onChange={e => setCurrentAppToolCat({ ...currentAppToolCat, description: e.target.value })}
                  rows={2}
                  className="w-full border border-gray-300 rounded-md text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  placeholder="分类简短描述..."
                />
              </div>
              <ImageUpload label="分类图标" value={currentAppToolCat.icon_url} onChange={url => setCurrentAppToolCat({ ...currentAppToolCat, icon_url: url })} />
              <Input label="排序权重" type="number" value={currentAppToolCat.sort_order || 0} onChange={e => setCurrentAppToolCat({ ...currentAppToolCat, sort_order: parseInt(e.target.value) || 0 })} />
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-700">状态：</label>
                <select
                  value={currentAppToolCat.status || 'active'}
                  onChange={e => setCurrentAppToolCat({ ...currentAppToolCat, status: e.target.value as 'active' | 'inactive' })}
                  className="border border-gray-300 rounded-md text-sm px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="active">启用</option>
                  <option value="inactive">停用</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <Button variant="outline" onClick={() => { setIsEditingAppToolCat(false); setCurrentAppToolCat({}); }}>取消</Button>
                <Button onClick={handleSaveAppToolCat}>保存</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 工具编辑模态框 ── */}
      {isEditingAppTool && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 sticky top-0 bg-white">
              <h3 className="text-lg font-bold text-gray-900">{currentAppTool.id ? '编辑工具' : '新增工具'}</h3>
              <button onClick={() => { setIsEditingAppTool(false); setCurrentAppTool({}); }} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
            </div>
            <div className="p-6 space-y-4">
              <Input label="工具名称 *" value={currentAppTool.name || ''} onChange={e => setCurrentAppTool({ ...currentAppTool, name: e.target.value })} placeholder="例如：代码格式化工具" />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">工具描述</label>
                <textarea
                  value={currentAppTool.description || ''}
                  onChange={e => setCurrentAppTool({ ...currentAppTool, description: e.target.value })}
                  rows={2}
                  className="w-full border border-gray-300 rounded-md text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  placeholder="工具功能简短描述..."
                />
              </div>
              <Input label="跳转链接 *" value={currentAppTool.link_url || ''} onChange={e => setCurrentAppTool({ ...currentAppTool, link_url: e.target.value })} placeholder="https://..." />
              <ImageUpload label="工具图标" value={currentAppTool.icon_url} onChange={url => setCurrentAppTool({ ...currentAppTool, icon_url: url })} />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">所属分类 *</label>
                <select
                  value={currentAppTool.category_id || ''}
                  onChange={e => setCurrentAppTool({ ...currentAppTool, category_id: parseInt(e.target.value) || 0 })}
                  className="w-full border border-gray-300 rounded-md text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">请选择分类</option>
                  {appToolCategories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <Input label="排序权重" type="number" value={currentAppTool.sort_order || 0} onChange={e => setCurrentAppTool({ ...currentAppTool, sort_order: parseInt(e.target.value) || 0 })} />
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-700">状态：</label>
                <select
                  value={currentAppTool.status || 'published'}
                  onChange={e => setCurrentAppTool({ ...currentAppTool, status: e.target.value as 'draft' | 'published' })}
                  className="border border-gray-300 rounded-md text-sm px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="published">已发布</option>
                  <option value="draft">草稿</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <Button variant="outline" onClick={() => { setIsEditingAppTool(false); setCurrentAppTool({}); }}>取消</Button>
                <Button onClick={handleSaveAppTool}>保存</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- InfoRow helper ----
function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center py-3.5">
      <span className="w-28 text-sm text-gray-500 flex-shrink-0">{label}</span>
      <span className="text-sm text-gray-800 font-medium">{value}</span>
    </div>
  );
}
