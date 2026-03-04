import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ImageUpload } from '../components/ui/ImageUpload';
import {
  getTemplate,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  getMe,
  logout,
  type Template,
  type CommunityModule,
  type CurrentUser
} from '../api/admin';
import { initToken, clearToken } from '../lib/auth';

export default function TemplateEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = id === 'new';

  const [template, setTemplate] = useState<Partial<Template>>({
    status: 'active',
    type: 'community', // Default type
    config: JSON.stringify({ modules: [] })
  });
  
  const [communityModules, setCommunityModules] = useState<CommunityModule[]>([]);
  const [editingModuleIdx, setEditingModuleIdx] = useState<number | null>(null);
  const [communityModuleDraft, setCommunityModuleDraft] = useState<Partial<CommunityModule>>({});
  const [loading, setLoading] = useState(!isNew);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const displayAvatar = currentUser?.avatar;
  const displayName = currentUser?.truename || currentUser?.username || '管理员';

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
    initToken();
    getMe().then(res => setCurrentUser(res.data)).catch(console.error);

    if (!isNew && id) {
      getTemplate(Number(id))
        .then(res => {
          const tmpl = res.data;
          setTemplate(tmpl);
          if (tmpl.type === 'community') {
            try {
              const parsed = JSON.parse(tmpl.config || '{}');
              setCommunityModules(parsed.modules || []);
            } catch {
              setCommunityModules([]);
            }
          }
        })
        .catch(err => {
          console.error(err);
          alert('加载模板失败');
          navigate('/admin?tab=templates');
        })
        .finally(() => setLoading(false));
    }
  }, [id, isNew, navigate]);

  const handleLogout = async () => {
    try {
      const res = await logout();
      clearToken();
      if (res.data?.uc_logout_url) {
        window.location.href = res.data.uc_logout_url;
      } else {
        window.location.href = '/login';
      }
    } catch {
      clearToken();
      window.location.href = '/login';
    }
  };

  const handleSave = async () => {
    try {
      if (!template.name) {
        alert('请输入模板名称');
        return;
      }

      let config = template.config || '';
      if (template.type === 'community') {
        config = JSON.stringify({ modules: communityModules });
      }

      const templateData = { ...template, config };
      
      if (isNew) {
        await createTemplate(templateData);
      } else if (template.id) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { created_at, updated_at, ...updateData } = templateData as any;
        await updateTemplate(template.id, updateData);
      }

      alert('保存成功');
      navigate('/admin?tab=templates');
    } catch (err: any) {
      console.error(err);
      const msg = err.response?.data?.error || err.message || '保存失败';
      alert(`保存失败: ${msg}`);
    }
  };

  const handleDelete = async () => {
    if (!template.id) return;
    if (confirm('确定要删除该模板吗？此操作不可恢复。')) {
      try {
        await deleteTemplate(template.id);
        alert('删除成功');
        navigate('/admin?tab=templates');
      } catch (err) {
        console.error(err);
        alert('删除失败');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-gray-400 text-sm animate-pulse">加载中...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50 relative">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar (Copied from Admin.tsx but with simplified navigation) */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 flex flex-col transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0
      `}>
        <div className="p-6 border-b border-gray-100">
          <h1 className="text-xl font-bold text-gray-800">管理后台</h1>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          <button onClick={() => navigate('/admin?tab=content')} className="w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors text-gray-600 hover:bg-gray-50 hover:text-gray-900">
            <span className="mr-3">📦</span>专业群管理
          </button>
          <button onClick={() => navigate('/admin?tab=ai_education')} className="w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors text-gray-600 hover:bg-gray-50 hover:text-gray-900">
            <span className="mr-3">🤖</span>AI+职业教育
          </button>
          <button onClick={() => navigate('/admin?tab=marketing')} className="w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors text-gray-600 hover:bg-gray-50 hover:text-gray-900">
            <span className="mr-3">📢</span>营销管理
          </button>
          <button onClick={() => navigate('/admin?tab=organizations')} className="w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors text-gray-600 hover:bg-gray-50 hover:text-gray-900">
            <span className="mr-3">🏢</span>组织列表
          </button>
          <button onClick={() => navigate('/admin?tab=settings')} className="w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors text-gray-600 hover:bg-gray-50 hover:text-gray-900">
            <span className="mr-3">⚙️</span>平台设置
          </button>
          
          {currentUser?.group_id === '0' && (
            <>
              <div className="mt-4 mb-1 px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">大平台管理</div>
              <button onClick={() => navigate('/admin?tab=major_platform')} className="w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors text-gray-600 hover:bg-gray-50 hover:text-gray-900">
                <span className="mr-3">🏛️</span>产教融合大平台管理
              </button>
              <button onClick={() => navigate('/admin?tab=app_tools')} className="w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors text-gray-600 hover:bg-gray-50 hover:text-gray-900">
                <span className="mr-3">🔧</span>应用工具管理
              </button>
              <button onClick={() => navigate('/admin?tab=templates')} className="w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors bg-indigo-50 text-indigo-700">
                <span className="mr-3">📄</span>模板管理
              </button>
            </>
          )}
        </nav>

        {/* Avatar area */}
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

          {showUserMenu && (
            <div className="absolute bottom-full left-4 right-4 mb-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden z-10">
              <button onClick={() => navigate('/admin?tab=account')} className="w-full flex items-center gap-2 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                <span>👤</span>账号管理
              </button>
              <div className="border-t border-gray-100" />
              <button onClick={handleLogout} className="w-full flex items-center gap-2 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors">
                <span>🚪</span>退出登录
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 lg:ml-64 transition-all duration-300 w-full min-w-0 flex flex-col">
        {/* Mobile Header */}
        <div className="lg:hidden flex items-center justify-between p-4 bg-white border-b border-gray-200">
          <button onClick={() => setIsSidebarOpen(true)} className="p-2 rounded-lg text-gray-600 hover:bg-gray-100">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h1 className="text-lg font-bold text-gray-800">模板编辑</h1>
          <div className="w-10" />
        </div>

        {/* Content Header */}
        <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
          <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/admin?tab=templates')}
                className="p-2 -ml-2 text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft size={20} />
              </button>
              <h1 className="text-lg font-bold text-gray-900">
                {isNew ? '新建模板' : '编辑模板'}
              </h1>
            </div>
            <div className="flex gap-3">
              {!isNew && (
                <Button variant="destructive" onClick={handleDelete}>
                  删除
                </Button>
              )}
              <Button variant="outline" onClick={() => navigate('/admin?tab=templates')}>
                取消
              </Button>
              <Button onClick={handleSave}>
                保存
              </Button>
            </div>
          </div>
        </header>

        {/* Form Content */}
        <div className="flex-1 max-w-5xl mx-auto w-full px-6 py-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input
                  label="模板名称 *"
                  value={template.name || ''}
                  onChange={e => setTemplate({ ...template, name: e.target.value })}
                  placeholder="例如：标准大平台模板"
                />
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">模板类型</label>
                  <select
                    value={template.type || 'community'}
                    onChange={e => setTemplate({ ...template, type: e.target.value })}
                    className="w-full border border-gray-300 rounded-md text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={!isNew}
                  >
                    <option value="community">共同体模板</option>
                    <option value="city_community">市域联合体</option>
                    <option value="general">通用模板</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">状态</label>
                  <select
                    value={template.status || 'active'}
                    onChange={e => setTemplate({ ...template, status: e.target.value as 'active' | 'inactive' })}
                    className="w-full border border-gray-300 rounded-md text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="active">启用</option>
                    <option value="inactive">停用</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-6">
                {/* Community Template Editor */}
                {template.type === 'community' || template.type === 'city_community' ? (
                  <div>
                    {template.type !== 'city_community' && (
                      <>
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="text-base font-bold text-gray-900">模块配置</h3>
                            <p className="text-sm text-gray-500">配置共同体页面的功能模块入口</p>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => {
                              const newMod: CommunityModule = { id: Date.now(), name: '', icon_url: '', description: '', target_url: '' };
                              const newMods = [...communityModules, newMod];
                              setCommunityModules(newMods);
                              setEditingModuleIdx(newMods.length - 1);
                              setCommunityModuleDraft(newMod);
                            }}
                          >
                            + 添加模块
                          </Button>
                        </div>

                        {communityModules.length === 0 ? (
                          <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                            <p className="text-gray-400 text-sm">暂无模块，点击上方按钮添加</p>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {communityModules.map((mod, idx) => (
                              <div key={mod.id} className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm transition-shadow hover:shadow-md">
                                {editingModuleIdx === idx ? (
                                  /* Editing Mode */
                                  <div className="p-5 bg-blue-50/50 space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      <div className="space-y-1">
                                        <label className="text-xs font-medium text-gray-500">模块名称 *</label>
                                        <input
                                          className="w-full border border-gray-300 rounded-md text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                          placeholder="例如：教学资源"
                                          value={communityModuleDraft.name || ''}
                                          onChange={e => setCommunityModuleDraft({ ...communityModuleDraft, name: e.target.value })}
                                        />
                                      </div>
                                      <div className="space-y-1">
                                        <label className="text-xs font-medium text-gray-500">跳转地址 *</label>
                                        <input
                                          className="w-full border border-gray-300 rounded-md text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                          placeholder="例如：https://..."
                                          value={communityModuleDraft.target_url || ''}
                                          onChange={e => setCommunityModuleDraft({ ...communityModuleDraft, target_url: e.target.value })}
                                        />
                                      </div>
                                      <div className="space-y-1">
                                        <label className="text-xs font-medium text-gray-500">图标</label>
                                        <ImageUpload
                                          value={communityModuleDraft.icon_url || ''}
                                          onChange={url => setCommunityModuleDraft({ ...communityModuleDraft, icon_url: url })}
                                        />
                                      </div>
                                      <div className="space-y-1">
                                        <label className="text-xs font-medium text-gray-500">描述</label>
                                        <input
                                          className="w-full border border-gray-300 rounded-md text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                          placeholder="简短描述 (可选)"
                                          value={communityModuleDraft.description || ''}
                                          onChange={e => setCommunityModuleDraft({ ...communityModuleDraft, description: e.target.value })}
                                        />
                                      </div>
                                    </div>
                                    <div className="flex justify-end gap-3 pt-2">
                                      <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => {
                                          if (confirm('确定删除此模块吗？')) {
                                            const updated = communityModules.filter((_, i) => i !== idx);
                                            setCommunityModules(updated);
                                            setEditingModuleIdx(null);
                                            setCommunityModuleDraft({});
                                          }
                                        }}
                                      >
                                        删除
                                      </Button>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                          setEditingModuleIdx(null);
                                          setCommunityModuleDraft({});
                                        }}
                                      >
                                        取消
                                      </Button>
                                      <Button
                                        size="sm"
                                        onClick={() => {
                                          if (!communityModuleDraft.name || !communityModuleDraft.target_url) {
                                            alert('模块名称和跳转地址为必填项');
                                            return;
                                          }
                                          const updated = communityModules.map((m, i) =>
                                            i === idx ? { ...m, ...communityModuleDraft } as CommunityModule : m
                                          );
                                          setCommunityModules(updated);
                                          setEditingModuleIdx(null);
                                          setCommunityModuleDraft({});
                                        }}
                                      >
                                        确认修改
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  /* View Mode */
                                  <div className="flex items-center p-4 gap-4">
                                    <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 border border-gray-200">
                                      {mod.icon_url ? (
                                        <img src={mod.icon_url} alt="" className="w-8 h-8 object-contain" />
                                      ) : (
                                        <span className="text-xs text-gray-400">无图</span>
                                      )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-2 mb-1">
                                        <h4 className="text-sm font-bold text-gray-900">{mod.name || '未命名模块'}</h4>
                                        {mod.description && (
                                          <span className="text-xs text-gray-500 truncate max-w-[200px] border-l border-gray-300 pl-2">
                                            {mod.description}
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-xs text-blue-600 truncate font-mono bg-blue-50 inline-block px-1.5 py-0.5 rounded">
                                        {mod.target_url}
                                      </p>
                                    </div>
                                    <div className="flex gap-2">
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                          setEditingModuleIdx(idx);
                                          setCommunityModuleDraft({ ...mod });
                                        }}
                                      >
                                        编辑
                                      </Button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ) : (
                  /* JSON Editor for other types */
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">配置 (JSON)</label>
                    <textarea
                      value={template.config || ''}
                      onChange={e => setTemplate({ ...template, config: e.target.value })}
                      rows={10}
                      className="w-full border border-gray-300 rounded-lg text-sm px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono bg-gray-50"
                      placeholder="{...}"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
