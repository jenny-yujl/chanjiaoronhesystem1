import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getTemplate, type Template, type CommunityModule } from '../api/admin';
import { Box, ArrowLeft, ExternalLink } from 'lucide-react';

function parseCommunityModules(config: string): CommunityModule[] {
  try {
    const parsed = JSON.parse(config || '{}');
    return Array.isArray(parsed.modules) ? parsed.modules : [];
  } catch {
    return [];
  }
}

export default function CommunityTemplate() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [template, setTemplate] = useState<Template | null>(null);
  const [modules, setModules] = useState<CommunityModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getTemplate(Number(id))
      .then(res => {
        const tmpl: Template = res.data;
        setTemplate(tmpl);
        setModules(parseCommunityModules(tmpl.config));
      })
      .catch(() => setError('模板加载失败，请刷新重试'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleModuleClick = (mod: CommunityModule) => {
    if (!mod.target_url) return;
    // 内部路径使用 navigate，外部 URL 新标签打开
    if (mod.target_url.startsWith('http://') || mod.target_url.startsWith('https://')) {
      window.open(mod.target_url, '_blank', 'noopener,noreferrer');
    } else {
      navigate(mod.target_url);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-gray-400 text-sm animate-pulse">加载中...</div>
      </div>
    );
  }

  if (error || !template) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 gap-4">
        <p className="text-red-500 text-sm">{error || '模板不存在'}</p>
        <button onClick={() => navigate(-1)} className="text-sm text-blue-600 hover:underline">返回上一页</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航栏 */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 text-gray-500 hover:text-gray-800 text-sm transition-colors"
          >
            <ArrowLeft size={16} />
            返回
          </button>
          <div className="w-px h-5 bg-gray-200" />
          <h1 className="text-sm font-semibold text-gray-900 truncate">{template.name}</h1>
          <span className="ml-auto text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">共同体模板</span>
        </div>
      </header>

      {/* 主体内容 */}
      <main className="max-w-5xl mx-auto px-6 py-10">
        {/* 标题区域 */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-1">{template.name}</h2>
          <p className="text-gray-500 text-sm">点击下方模块卡片即可跳转至对应功能页面</p>
        </div>

        {/* 模块网格 */}
        {modules.length === 0 ? (
          <div className="py-24 flex flex-col items-center justify-center bg-white rounded-2xl border border-dashed border-gray-200">
            <Box size={44} className="text-gray-300 mb-3" />
            <p className="text-gray-400 text-sm">该共同体模板暂未配置任何模块</p>
            <p className="text-gray-300 text-xs mt-1">请联系管理员前往后台配置</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {modules.map(mod => (
              <button
                key={mod.id}
                onClick={() => handleModuleClick(mod)}
                disabled={!mod.target_url}
                className={`
                  group relative flex flex-col items-center text-center p-5 bg-white rounded-2xl border border-gray-100
                  shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200
                  ${!mod.target_url ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                `}
              >
                {/* 图标 */}
                <div className="w-14 h-14 rounded-xl bg-blue-50 group-hover:bg-blue-100 transition-colors flex items-center justify-center mb-3 shrink-0">
                  {mod.icon_url ? (
                    <img src={mod.icon_url} alt={mod.name} className="w-8 h-8 object-contain" />
                  ) : (
                    <Box size={24} className="text-blue-400" />
                  )}
                </div>

                {/* 名称 */}
                <span className="text-sm font-semibold text-gray-800 leading-tight mb-1 group-hover:text-blue-700 transition-colors">
                  {mod.name}
                </span>

                {/* 描述 */}
                {mod.description && (
                  <span className="text-xs text-gray-400 leading-relaxed line-clamp-2">{mod.description}</span>
                )}

                {/* 外链图标 */}
                {mod.target_url && (mod.target_url.startsWith('http://') || mod.target_url.startsWith('https://')) && (
                  <ExternalLink
                    size={12}
                    className="absolute top-3 right-3 text-gray-300 group-hover:text-blue-400 transition-colors"
                  />
                )}
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
