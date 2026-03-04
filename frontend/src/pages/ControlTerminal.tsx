import { useEffect, useState, useRef } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import AiEducation from './AiEducation';
import ResourceManagement from './ResourceManagement';
import MajorPage from './MajorPage';
import DataScreen from './DataScreen';
import Overview from './Overview';
import {
  LayoutDashboard,
  Briefcase,
  Settings,
  Users,
  Server,
  Search,
  ChevronDown,
  Bell,
  Box,
  ChevronRight,
  Menu,
  MoreHorizontal,
  Wrench,
  ExternalLink,
  Grid3X3,
  LogOut,
  UserCircle,
  Shield
} from 'lucide-react';
import {
  getSections,
  getConfig,
  getBanners,
  getAppToolCategories,
  getMe,
  logout,
  type Section,
  type Module,
  type SystemConfig,
  type Banner,
  type AppToolCategory,
  type AppTool,
  type CurrentUser
} from '../api/admin';
import { toPersonal } from '../api/user';
import { clearToken } from '../lib/auth';
import { getMenus, type Menu as MenuType } from '../api/menu';

const MOCK_ORG_STRUCTURE = [
  {
    id: 'school',
    name: '全校',
    children: [
      {
        id: 'c1',
        name: '信息工程学院',
        children: [
          { id: 'm1', name: '软件技术' },
          { id: 'm2', name: '计算机网络技术' },
          { id: 'm3', name: '大数据技术' },
          { id: 'm4', name: '人工智能技术应用' },
        ]
      },
      {
        id: 'c2',
        name: '智能制造学院',
        children: [
          { id: 'm5', name: '机电一体化技术' },
          { id: 'm6', name: '工业机器人技术' },
          { id: 'm7', name: '电气自动化技术' },
        ]
      },
       {
        id: 'c3',
        name: '经济管理学院',
        children: [
          { id: 'm8', name: '电子商务' },
          { id: 'm9', name: '现代物流管理' },
          { id: 'm10', name: '大数据与会计' },
        ]
      },
      {
        id: 'c4',
        name: '艺术设计学院',
        children: [
          { id: 'm11', name: '数字媒体艺术设计' },
          { id: 'm12', name: '环境艺术设计' },
        ]
      }
    ]
  }
];

const HierarchySelector = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedPath, setSelectedPath] = useState<string[]>(['全校']);
  const [hoveredLevel2, setHoveredLevel2] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLevel2Hover = (name: string) => {
    setHoveredLevel2(name);
  };

  const handleSelect = (path: string[]) => {
    setSelectedPath(path);
    setIsOpen(false);
  };
  
  const rootNode = MOCK_ORG_STRUCTURE[0];

  return (
    <div className="relative ml-4 pl-4 border-l border-gray-200 h-6 flex items-center hidden md:flex" ref={containerRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1 text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors"
      >
        {selectedPath.map((item, index) => (
            <span key={item} className="flex items-center">
                {index > 0 && <ChevronRight size={14} className="mx-1 text-gray-400" />}
                <span className={index === selectedPath.length - 1 ? "font-bold text-gray-900" : "text-gray-500"}>
                    {item}
                </span>
            </span>
        ))}
        <ChevronDown size={14} className={`ml-1 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-3 bg-white rounded-lg shadow-xl border border-gray-100 z-50 flex animate-in fade-in zoom-in-95 duration-200 min-w-[200px] overflow-hidden">
           {/* Level 2 Panel (Colleges) */}
           <div className="py-2 w-48 border-r border-gray-50 bg-white">
              <div className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                二级学院
              </div>
              {rootNode.children?.map(college => (
                <div 
                    key={college.id}
                    onMouseEnter={() => handleLevel2Hover(college.name)}
                    className={`px-4 py-2.5 text-sm cursor-pointer flex items-center justify-between group transition-colors ${hoveredLevel2 === college.name ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-50'}`}
                >
                    <span>{college.name}</span>
                    <ChevronRight size={14} className={`text-gray-300 group-hover:text-blue-600 ${hoveredLevel2 === college.name ? 'text-blue-600' : ''}`} />
                </div>
              ))}
           </div>

           {/* Level 3 Panel (Majors) */}
           <div className="py-2 w-48 bg-gray-50/30">
                <div className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                    专业/专业群
                </div>
                {hoveredLevel2 ? (
                    rootNode.children?.find(c => c.name === hoveredLevel2)?.children?.map(major => (
                        <div 
                            key={major.id}
                            onClick={() => handleSelect(['全校', hoveredLevel2, major.name])}
                            className="px-4 py-2.5 text-sm cursor-pointer hover:bg-blue-100 hover:text-blue-700 text-gray-600 transition-colors"
                        >
                            {major.name}
                        </div>
                    ))
                ) : (
                    <div className="px-4 py-10 text-center text-xs text-gray-400">
                        请选择二级学院
                    </div>
                )}
           </div>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────
// 渠道中心 - 应用工具页面
// ─────────────────────────────────────────────────

const AppToolCard = ({ tool }: { tool: AppTool }) => (
  <a
    href={tool.link_url || '#'}
    target="_blank"
    rel="noopener noreferrer"
    className="group bg-white rounded-xl border border-gray-100 p-5 hover:shadow-lg hover:border-blue-100 transition-all duration-300 flex flex-col gap-3 cursor-pointer"
  >
    <div className="flex items-center gap-4">
      <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center shrink-0 group-hover:bg-blue-100 transition-colors overflow-hidden">
        {tool.icon_url ? (
          <img src={tool.icon_url} alt="" className="w-8 h-8 object-contain" />
        ) : (
          <Wrench size={22} className="text-blue-500" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <h3 className="text-sm font-semibold text-gray-900 truncate group-hover:text-blue-600 transition-colors">
            {tool.name}
          </h3>
          <ExternalLink size={12} className="text-gray-300 shrink-0 group-hover:text-blue-400 transition-colors" />
        </div>
        <p className="text-xs text-gray-500 mt-0.5 line-clamp-2 leading-relaxed">
          {tool.description || '暂无描述'}
        </p>
      </div>
    </div>
  </a>
);

const AppToolsPage = () => {
  const [categories, setCategories] = useState<AppToolCategory[]>([]);
  const [activeCat, setActiveCat] = useState<number | null>(null); // null = 全部
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAppToolCategories()
      .then(res => setCategories(res.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // 当前分类下的工具（汇总所有分类的工具）
  const allTools: AppTool[] = categories.flatMap(cat => cat.tools || []);
  const visibleTools = (activeCat === null ? allTools : (categories.find(c => c.id === activeCat)?.tools || []))
    .filter(t =>
      !search ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      (t.description || '').toLowerCase().includes(search.toLowerCase())
    );

  return (
    <div className="max-w-[1600px] mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
            <Grid3X3 size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">应用工具</h1>
            <p className="text-xs text-gray-500 mt-0.5">浏览并使用平台提供的全部工具</p>
          </div>
        </div>
        {/* Search */}
        <div className="flex items-center bg-gray-50 hover:bg-white rounded-lg px-3 py-2 border border-gray-200 focus-within:border-blue-400 focus-within:bg-white transition-all w-64">
          <Search size={15} className="text-gray-400 mr-2 shrink-0" />
          <input
            type="text"
            placeholder="搜索工具名称或描述..."
            className="bg-transparent border-none outline-none text-sm text-gray-700 w-full placeholder-gray-400"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 mb-6 flex-wrap">
        <button
          onClick={() => setActiveCat(null)}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
            activeCat === null
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-200'
              : 'bg-white text-gray-600 border border-gray-200 hover:border-blue-300 hover:text-blue-600'
          }`}
        >
          全部
          <span className="ml-1.5 text-xs opacity-70">({allTools.length})</span>
        </button>
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCat(cat.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              activeCat === cat.id
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-200'
                : 'bg-white text-gray-600 border border-gray-200 hover:border-blue-300 hover:text-blue-600'
            }`}
          >
            {cat.name}
            <span className="ml-1.5 text-xs opacity-70">({(cat.tools || []).length})</span>
          </button>
        ))}
      </div>

      {/* Tools Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-32 text-gray-400">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mr-3"></div>
          加载中...
        </div>
      ) : visibleTools.length > 0 ? (
        <>
          {/* 全部模式：按分类分组显示 */}
          {activeCat === null && !search ? (
            categories
              .filter(cat => (cat.tools || []).length > 0)
              .map(cat => (
                <div key={cat.id} className="mb-8 last:mb-0">
                  <div className="flex items-center gap-2 mb-4 pl-0.5">
                    <div className="w-1 h-4 bg-blue-600 rounded-full"></div>
                    <h2 className="text-sm font-bold text-gray-800">{cat.name}</h2>
                    {cat.description && (
                      <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-md">{cat.description}</span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {(cat.tools || []).map(tool => (
                      <AppToolCard key={tool.id} tool={tool} />
                    ))}
                  </div>
                </div>
              ))
          ) : (
            /* 分类过滤或搜索模式：平铺 */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {visibleTools.map(tool => (
                <AppToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-32 bg-white rounded-2xl border border-dashed border-gray-200">
          <Wrench size={40} className="mx-auto mb-3 text-gray-300" />
          <p className="text-gray-500 font-medium">暂无工具</p>
          <p className="text-sm text-gray-400 mt-1">
            {search ? `没有找到与"${search}"相关的工具` : '该分类下暂未添加工具'}
          </p>
        </div>
      )}
    </div>
  );
};

const ModuleCard = ({ module }: { module: Module }) => {
  return (
    <div 
      className="bg-white rounded-lg border border-gray-100 p-6 hover:shadow-lg transition-all duration-300 cursor-pointer flex flex-col h-full group relative overflow-hidden"
      onClick={() => window.open(module.target_url, '_blank')}
    >
      <div className="flex items-start justify-between mb-5">
        {/* Icon */}
        <div className="w-14 h-14 rounded-xl bg-blue-50/80 flex items-center justify-center overflow-hidden shrink-0 group-hover:scale-105 transition-transform duration-300 group-hover:bg-blue-100">
          {module.icon_url ? (
            <img src={module.icon_url} alt="" className="w-9 h-9 object-contain" />
          ) : (
            <Box className="text-blue-600" size={28} />
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-col gap-2.5 flex-1">
        <h3 className="text-lg font-bold text-gray-900 line-clamp-1 group-hover:text-blue-600 transition-colors">
          {module.title}
        </h3>
        <p className="text-sm text-gray-500 line-clamp-2 leading-relaxed h-10">
          {module.subtitle}
        </p>
      </div>
      
      {/* Bottom Label */}
      <div className="mt-5 pt-4 border-t border-gray-50 flex items-center justify-between">
         <div className="flex items-center gap-2 overflow-hidden">
            {module.tags && module.tags.length > 0 ? (
                module.tags.slice(0, 5).map((tag, index) => (
                    <span key={index} className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md whitespace-nowrap">
                        {tag}
                    </span>
                ))
            ) : (
                <span className="text-xs text-gray-400">V1.0.0</span>
            )}
         </div>
         <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md shrink-0">
            直连
         </span>
      </div>
    </div>
  );
};

const MENU_MAP: Record<string, string> = {
    'overview': '总控台',
    'operation': '专业群',
    'management': 'AI+职业教育',
    'intelligence': '资源管理',
    'major': '产教管理平台',
    'career': '产教数据大屏',
    'enterprise': '企业管理',
    'teacher': '教师服务',
    'social': '社会服务',
    'teaching': '教学服务',
    'app-tools': '应用工具',
    'app_tools': '应用工具',
};

const REVERSE_MENU_MAP: Record<string, string> = {
    '总控台': 'overview',
    '专业群': 'operation',
    'AI+职业教育': 'management',
    '资源管理': 'intelligence',
    '产教管理平台': 'major',
    '产教数据大屏': 'career',
    '企业管理': 'enterprise',
    '教师服务': 'teacher',
    '社会服务': 'social',
    '教学服务': 'teaching',
    '应用工具': 'app-tools',
};

export default function ControlTerminal() {
  const { tab } = useParams<{ tab: string }>();
  const currentTab = tab || 'operation';
  const navigate = useNavigate();
  const [sections, setSections] = useState<Section[]>([]);
  const [config, setConfig] = useState<SystemConfig | null>(null);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [menus, setMenus] = useState<MenuType[]>([]);
  // 优先从 MENU_MAP 中查找匹配的标题，如果没有找到，则查 menus，最后兜底为 '专业群'
  const activeMenu = MENU_MAP[tab || 'operation'] || menus.find(m => m.route === (tab || 'operation'))?.title || '专业群';
  const [expandedMenus, setExpandedMenus] = useState<string[]>(['业务中心', '管理中心', '服务中心', '渠道中心']);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // Define group order constant
  const GROUP_ORDER = ['业务中心', '管理中心', '服务中心', '渠道中心'];

  useEffect(() => {
    fetchMenus();
    fetchSections();
    fetchConfig();
    fetchBanners();
    fetchCurrentUser();

    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [tab]); // Refresh when tab changes if needed, though fetchSections/Config are static

  // ... fetch functions ...

  const handleMenuClick = (label: string) => {
    const slug = REVERSE_MENU_MAP[label] || 'operation';
    navigate(`/dashboard/${slug}`);
  };

  const fetchMenus = async () => {
    try {
      const res = await getMenus();
      const rawMenus = res.data || [];
      // Override titles with local mapping to ensure new names are displayed
      const processedMenus = rawMenus.map(m => ({
        ...m,
        title: MENU_MAP[m.route] || m.title
      }));
      setMenus(processedMenus);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSections = async () => {
    try {
      const res = await getSections();
      setSections(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchConfig = async () => {
    try {
      const res = await getConfig();
      setConfig(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchBanners = async () => {
    try {
      const res = await getBanners({ position: 'home_top' });
      setBanners(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCurrentUser = async () => {
    try {
      const res = await getMe();
      setCurrentUser(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = async () => {
    try {
      const res = await logout();
      clearToken();
      const ucLogoutUrl = res.data?.uc_logout_url;
      window.location.href = ucLogoutUrl || '/login';
    } catch {
      clearToken();
      window.location.href = '/login';
    }
  };

  const handleToPersonal = async () => {
    try {
      const res = await toPersonal();
      const url = res.data?.url || res.data;
      if (url) window.open(url, '_blank');
    } catch (err) {
      console.error(err);
    }
  };

  const toggleMenu = (menu: string) => {
    if (expandedMenus.includes(menu)) {
      setExpandedMenus(expandedMenus.filter(m => m !== menu));
    } else {
      setExpandedMenus([...expandedMenus, menu]);
    }
  };

  const MenuItem = ({ icon: Icon, label, hasSubmenu = false, isSubItem = false, isHeader = false, iconUrl, route }: any) => {
    const isActive = activeMenu === label;
    const isExpanded = expandedMenus.includes(label);
    
    if (isHeader) {
        return (
            <button
              className="w-full flex items-center justify-between px-3 py-2 mt-4 mb-1 text-xs font-normal text-gray-400 uppercase tracking-wider hover:text-gray-600 transition-colors group cursor-default"
            >
                <div className="flex items-center gap-2">
                    {Icon && <Icon size={14} />}
                    <span>{label}</span>
                </div>
            </button>
        );
    }

    return (
      <div className={`mb-0.5 ${isSubItem ? 'px-2' : 'px-2'}`}>
        <button
          onClick={() => route ? navigate(`/dashboard/${route}`) : hasSubmenu ? toggleMenu(label) : handleMenuClick(label)}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 group ${
            isActive 
              ? 'bg-blue-50 text-blue-600' 
              : 'text-gray-600 hover:bg-gray-100/80 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center gap-3">
            {/* Visual Indicator for Active State */}
            {isSubItem && (
                iconUrl ? (
                    <img src={iconUrl} className="w-5 h-5 rounded object-contain" alt="" />
                ) : (
                    <div className={`w-1 h-1 rounded-full ${isActive ? 'bg-blue-600' : 'bg-gray-300 group-hover:bg-gray-400'}`}></div>
                )
            )}
            {!isSubItem && Icon && <Icon size={18} className={isActive ? 'text-blue-600' : 'text-gray-500 group-hover:text-gray-700'} />}
            <span>{label}</span>
          </div>
          {hasSubmenu && (
            <ChevronDown 
              size={14} 
              className={`text-gray-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} 
            />
          )}
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F2F3F5] font-sans text-slate-800 flex flex-col">
      {/* Navbar */}
      <header className="fixed top-0 left-0 right-0 h-[60px] bg-white border-b border-gray-200 z-50 flex items-center justify-between px-4 shadow-sm">
        <div className="flex items-center gap-4">
            <button className="p-2 hover:bg-gray-100 rounded-md text-gray-600 lg:hidden">
                <Menu size={20} />
            </button>
            
            <div className="flex items-center gap-3 w-64">
                {config?.logo_url ? (
                    <img src={config.logo_url} className="w-8 h-8 object-contain" alt="Logo" />
                ) : (
                    <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
                        {config?.platform_name ? config.platform_name[0] : 'L'}
                    </div>
                )}
                <span className="text-lg font-bold text-slate-900 tracking-tight truncate">{config?.platform_name || '产教融合系统'}</span>
            </div>

            {/* Breadcrumb / Hierarchy Selector */}
            <HierarchySelector />
        </div>

        <div className="flex items-center gap-5">
            {/* Search */}
            <div className="hidden lg:flex items-center bg-gray-50 hover:bg-gray-100 rounded-md px-3 py-1.5 w-64 border border-transparent focus-within:border-blue-500 focus-within:bg-white transition-all duration-200">
                <Search size={16} className="text-gray-400 mr-2" />
                <input type="text" placeholder="搜索产品或文档" className="bg-transparent border-none outline-none text-sm text-gray-600 w-full placeholder-gray-400" />
            </div>

            {/* Icons */}
            <button className="text-gray-500 hover:text-gray-700 relative p-1.5 hover:bg-gray-100 rounded-full transition-colors">
                <Bell size={18} />
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full ring-2 ring-white"></span>
            </button>

            {/* User Profile */}
            <div className="relative" ref={dropdownRef}>
                <button
                    className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 rounded-full py-1 pr-3 pl-1 transition-colors border border-transparent hover:border-gray-100"
                    onClick={() => setShowDropdown(!showDropdown)}
                >
                    {currentUser?.avatar ? (
                        <img src={currentUser.avatar} className="w-8 h-8 rounded-full object-cover border border-gray-200 shrink-0" alt="User" />
                    ) : (
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-sm font-bold shrink-0">
                            {(currentUser?.truename || currentUser?.username || 'U')[0].toUpperCase()}
                        </div>
                    )}
                    <div className="hidden sm:flex flex-col items-start leading-tight">
                        <span className="text-sm font-medium text-slate-800 max-w-[120px] truncate">
                            {currentUser?.truename || currentUser?.username || '加载中...'}
                        </span>
                        <span className="text-[11px] text-gray-400 max-w-[120px] truncate">
                            {(currentUser?.group_info as any)?.name || (currentUser?.group_info as any)?.group_name || ''}
                        </span>
                    </div>
                    <ChevronDown size={14} className={`text-gray-400 transition-transform duration-200 shrink-0 ${showDropdown ? 'rotate-180' : ''}`} />
                </button>

                {showDropdown && (
                    <div className="absolute top-full right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                        {/* 用户信息卡片 */}
                        <div className="px-4 py-4 bg-gradient-to-br from-blue-50 to-indigo-50 border-b border-gray-100">
                            <div className="flex items-center gap-3">
                                {currentUser?.avatar ? (
                                    <img src={currentUser.avatar} className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm" alt="User" />
                                ) : (
                                    <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold shadow-sm">
                                        {(currentUser?.truename || currentUser?.username || 'U')[0].toUpperCase()}
                                    </div>
                                )}
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-gray-900 truncate">
                                        {currentUser?.truename || currentUser?.username || '未知用户'}
                                    </p>
                                    {((currentUser?.group_info as any)?.name || (currentUser?.group_info as any)?.group_name) && (
                                        <p className="text-xs text-gray-600 truncate mt-0.5 font-medium">
                                            {(currentUser?.group_info as any)?.name || (currentUser?.group_info as any)?.group_name}
                                        </p>
                                    )}
                                    <p className="text-xs text-gray-400 truncate mt-0.5">
                                        {currentUser?.mobile || currentUser?.email || ''}
                                    </p>
                                    {currentUser?.group_id === '0' && (
                                        <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-medium text-blue-600 bg-blue-100 px-1.5 py-0.5 rounded-full">
                                            <Shield size={9} />超级管理员
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* 操作菜单 */}
                        <div className="py-1.5">
                            <button
                                onClick={() => { setShowDropdown(false); handleToPersonal(); }}
                                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-blue-600 transition-colors"
                            >
                                <UserCircle size={16} className="text-gray-400" />
                                账号设置
                                <ExternalLink size={12} className="ml-auto text-gray-300" />
                            </button>

                            {currentUser?.group_id === '0' && (
                                <Link
                                    to="/admin"
                                    target="_blank"
                                    onClick={() => setShowDropdown(false)}
                                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-blue-600 transition-colors"
                                >
                                    <Settings size={16} className="text-gray-400" />
                                    管理后台
                                    <ExternalLink size={12} className="ml-auto text-gray-300" />
                                </Link>
                            )}
                        </div>

                        <div className="border-t border-gray-100 py-1.5">
                            <button
                                onClick={() => { setShowDropdown(false); handleLogout(); }}
                                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
                            >
                                <LogOut size={16} />
                                退出登录
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
      </header>

      <div className="flex flex-1 pt-[60px]">
        {/* Sidebar */}
        <aside className="w-[200px] bg-[#F6F8FA] border-r border-gray-200 fixed bottom-0 top-[60px] overflow-y-auto hidden lg:flex flex-col z-40">
            {/* Sidebar Top Area */}
            <div className="p-3 pb-0">
                 <button 
                    onClick={() => handleMenuClick('总控台')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors mb-2 ${
                        activeMenu === '总控台'
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-200' 
                        : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                    }`}
                 >
                    <LayoutDashboard size={18} />
                    <span>总控台</span>
                 </button>
            </div>

            <div className="flex-1 px-3 py-2 overflow-y-auto custom-scrollbar">
                {menus.length > 0 ? (
                    // Dynamic Menu Rendering
                    Object.entries(menus.reduce((acc, menu) => {
                        if (!acc[menu.group_name]) {
                            acc[menu.group_name] = [];
                        }
                        acc[menu.group_name].push(menu);
                        return acc;
                    }, {} as Record<string, MenuType[]>))
                    .sort(([groupA], [groupB]) => {
                        const indexA = GROUP_ORDER.indexOf(groupA);
                        const indexB = GROUP_ORDER.indexOf(groupB);
                        // If both groups are in the predefined list, sort by index
                        if (indexA !== -1 && indexB !== -1) return indexA - indexB;
                        // If only one is in the list, prioritize it
                        if (indexA !== -1) return -1;
                        if (indexB !== -1) return 1;
                        // Otherwise sort alphabetically
                        return groupA.localeCompare(groupB);
                    })
                    .map(([groupName, items]) => (
                        <div key={groupName}>
                            <MenuItem label={groupName} isHeader />
                            {expandedMenus.includes(groupName) && (
                                <div className="flex flex-col gap-0.5">
                                    {items.sort((a, b) => a.sort_order - b.sort_order).map(menu => (
                                        <MenuItem 
                                            key={menu.id} 
                                            label={MENU_MAP[menu.route] || menu.title} 
                                            isSubItem 
                                            iconUrl={menu.icon_url}
                                            route={menu.route}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    ))
                ) : (
                    // Fallback to static rendering if no menus fetched
                    <>
                        {/* 业务中心 Group */}
                        <MenuItem label="业务中心" isHeader />
                        {expandedMenus.includes('业务中心') && (
                            <div className="flex flex-col gap-0.5">
                                <MenuItem label="专业群" isSubItem />
                                <MenuItem label="AI+职业教育" isSubItem />
                                <MenuItem label="资源管理" isSubItem />
                            </div>
                        )}

                        {/* 管理中心 Group */}
                        <MenuItem label="管理中心" isHeader />
                        {expandedMenus.includes('管理中心') && (
                            <div className="flex flex-col gap-0.5">
                                <MenuItem label="产教管理平台" isSubItem />
                                <MenuItem label="产教数据大屏" isSubItem />
                            </div>
                        )}

                        {/* 服务中心 Group */}
                        <MenuItem label="渠道中心" isHeader />
                        {expandedMenus.includes('渠道中心') && (
                            <div className="flex flex-col gap-0.5">
                                <MenuItem label="应用工具" isSubItem />
                                <MenuItem label="客户管理" isSubItem />
                            </div>
                        )}
                    </>
                )}
            </div>
            
            {/* Sidebar Footer */}
            <div className="p-3 border-t border-gray-100 bg-gray-50/50">
                <button className="w-full flex items-center justify-between px-3 py-2 text-sm text-gray-600 hover:text-gray-900 rounded-md hover:bg-white transition-colors">
                    <div className="flex items-center gap-2">
                        <Server size={16} />
                        <span>系统管理</span>
                    </div>
                    <MoreHorizontal size={16} className="text-gray-400" />
                </button>
            </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 lg:ml-[200px] p-6 lg:p-8 min-w-0 overflow-x-hidden bg-white">
            {currentTab === 'overview' ? (
                <Overview currentUser={currentUser} menus={menus} />
            ) : currentTab === 'operation' ? (
                <div className="max-w-[1600px] mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
                     {/* Banner / Hero for Operation Center */}
                    {banners.length > 0 ? (
                        <div className="bg-white rounded-2xl mb-8 border border-gray-100 shadow-sm relative overflow-hidden group h-[200px]">
                            {/* Background Image (Banner) */}
                            <div className="absolute inset-0 z-0">
                                <img src={banners[0].image_url} alt={banners[0].title} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/70 to-transparent"></div>
                            </div>

                            <div className="relative z-10 flex justify-between items-center h-full px-8">
                                <div className="max-w-2xl">
                                    <h1 className="text-3xl font-bold mb-3 text-gray-900">{banners[0].title || activeMenu}</h1>
                                    <p className="text-gray-500 text-base leading-relaxed line-clamp-2">
                                        作为产教融合系统的核心枢纽，{activeMenu}提供了一站式的业务编排与资源调度能力。
                                        您可以通过可视化界面轻松管理专业、课程、实训项目等核心资产，实现数据驱动的精细化运营。
                                    </p>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-white rounded-2xl mb-8 border border-gray-100 shadow-sm relative overflow-hidden group h-[200px]">
                            {/* Fallback to Config Banner or Default */}
                            {config?.banner_url && (
                                <div className="absolute inset-0 z-0">
                                    <img src={config.banner_url} alt="Banner" className="w-full h-full object-cover" />
                                    <div className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/70 to-transparent"></div>
                                </div>
                            )}
                            <div className="relative z-10 flex justify-between items-center h-full px-8">
                                <div className="max-w-2xl">
                                    <h1 className="text-3xl font-bold mb-3 text-gray-900">{activeMenu}</h1>
                                    <p className="text-gray-500 text-base leading-relaxed line-clamp-2">
                                        作为产教融合系统的核心枢纽，{activeMenu}提供了一站式的业务编排与资源调度能力。
                                        您可以通过可视化界面轻松管理专业、课程、实训项目等核心资产，实现数据驱动的精细化运营。
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {sections.map(section => (
                        <div key={section.id} className="mb-10 last:mb-0">
                            <div className="flex items-center gap-3 mb-5 pl-1">
                                <div className="w-1 h-5 bg-blue-600 rounded-full"></div>
                                <h2 className="text-lg font-bold text-gray-900">{section.title}</h2>
                                {section.subtitle && (
                                    <span className="text-sm text-gray-400 px-2 py-0.5 bg-gray-100 rounded-md">{section.subtitle}</span>
                                )}
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                                {section.modules && section.modules.length > 0 ? (
                                    section.modules.map(module => (
                                        <ModuleCard key={module.id} module={module} />
                                    ))
                                ) : (
                                    <div className="col-span-full py-16 text-center text-gray-400 bg-white rounded-xl border border-dashed border-gray-200 hover:border-blue-200 transition-colors cursor-default">
                                        <Box size={40} className="mx-auto mb-3 text-gray-300" />
                                        <p>该分类下暂无服务模块</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}

                    {sections.length === 0 && (
                        <div className="text-center py-40 bg-white rounded-2xl border border-gray-100 shadow-sm">
                            <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-blue-50 mb-6 text-blue-500 animate-pulse">
                                <Box size={48} />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">暂无配置内容</h3>
                            <p className="text-gray-500 mb-8 max-w-md mx-auto">
                                {activeMenu}尚未配置任何模块内容，请前往管理后台进行添加。
                            </p>
                            <Link 
                                to="/admin" 
                                target="_blank" 
                                className="inline-flex items-center justify-center px-6 py-2.5 border border-transparent text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-100 transition-all hover:scale-105"
                            >
                                前往配置中心
                            </Link>
                        </div>
                    )}
                </div>
            ) : currentTab === 'management' ? (
                <div className="max-w-[1600px] mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <AiEducation className="h-full" />
                </div>
            ) : currentTab === 'intelligence' ? (
                <div className="max-w-[1600px] mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <ResourceManagement />
                </div>
            ) : currentTab === 'major' ? (
                <div className="max-w-[1600px] mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <MajorPage />
                </div>
            ) : currentTab === 'career' ? (
                 <div className="h-[calc(100vh-120px)] w-full overflow-hidden">
                    <DataScreen />
                 </div>
            ) : (currentTab === 'app-tools' || currentTab === 'app_tools') ? (
                <AppToolsPage />
            ) : (
                <div className="h-full flex flex-col items-center justify-center text-center py-20 bg-white rounded-2xl border border-gray-200 shadow-sm min-h-[600px] animate-in zoom-in-95 duration-300">
                     <div className="w-32 h-32 bg-gray-50 rounded-full flex items-center justify-center mb-8 relative">
                        <Settings size={56} className="text-gray-300" />
                        <div className="absolute top-0 right-0 w-8 h-8 bg-yellow-400 rounded-full animate-bounce"></div>
                     </div>
                    <h2 className="text-3xl font-bold text-gray-900 mb-3">{activeMenu}</h2>
                    <p className="text-gray-500 max-w-md text-lg">该模块功能正在紧锣密鼓地建设中<br/>敬请期待...</p>
                </div>
            )}
        </main>
      </div>
    </div>
  );
}
