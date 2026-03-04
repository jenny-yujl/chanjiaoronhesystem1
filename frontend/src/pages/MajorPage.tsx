import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight, Box } from 'lucide-react';
import {
  getBanners,
  getStatItems,
  getProducts,
  getSections,
  getTemplates,
  type Banner,
  type StatItem,
  type Product,
  type Section,
  type Template,
} from '../api/admin';

// 图标映射（统计项 icon 字段 → emoji/符号）
const ICON_MAP: Record<string, string> = {
  school: '🏫',
  enterprise: '🏢',
  major: '📚',
  student: '👨‍🎓',
  course: '📖',
  teacher: '👨‍🏫',
  project: '🔬',
  default: '📊',
};

// ---- Hero Banner 轮播 ----
const HeroBanner = ({ banners }: { banners: Banner[] }) => {
  const [current, setCurrent] = useState(0);
  const navigate = useNavigate();

  const next = useCallback(() => setCurrent(p => (p + 1) % banners.length), [banners.length]);
  const prev = useCallback(() => setCurrent(p => (p - 1 + banners.length) % banners.length), [banners.length]);

  useEffect(() => {
    if (banners.length <= 1) return;
    const t = setInterval(next, 5000);
    return () => clearInterval(t);
  }, [banners.length, next]);

  if (banners.length === 0) {
    return (
      <div className="relative w-full h-[280px] rounded-2xl overflow-hidden bg-gradient-to-r from-blue-600 to-indigo-700 flex items-center px-12">
        <div>
          <h1 className="text-3xl font-bold text-white mb-3">产教融合大平台</h1>
          <p className="text-blue-100 text-base max-w-xl leading-relaxed">
            连接产业与教育，汇聚优质资源，赋能职业教育高质量发展。
          </p>
        </div>
      </div>
    );
  }

  const banner = banners[current];
  return (
    <div className="relative w-full h-[280px] rounded-2xl overflow-hidden group shadow-sm">
      {/* 背景图 */}
      <img src={banner.image_url} alt={banner.title} className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-r from-gray-900/80 via-gray-900/50 to-transparent" />

      {/* 内容 */}
      <div className="relative z-10 h-full flex items-center px-12">
        <div className="max-w-xl">
          <h1 className="text-3xl font-bold text-white mb-3 leading-tight">{banner.title}</h1>
          {banner.link_url && (
            <button
              onClick={() => navigate(banner.link_url)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-gray-900 font-medium rounded-lg text-sm hover:bg-blue-50 transition-colors shadow-sm"
            >
              {banner.button_text || '了解更多'}
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>

      {/* 翻页按钮（多张时显示） */}
      {banners.length > 1 && (
        <>
          <button
            onClick={prev}
            className="absolute left-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={next}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm"
          >
            <ChevronRight size={18} />
          </button>
          {/* 指示点 */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
            {banners.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`h-1.5 rounded-full transition-all ${i === current ? 'w-5 bg-white' : 'w-1.5 bg-white/40'}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

// ---- 产品模块入口卡片 ----
const ProductCard = ({ entry, templates }: { entry: Product; templates: Template[] }) => {
  const navigate = useNavigate();
  const handleClick = () => {
    // 优先判断关联模板跳转逻辑
    if (entry.template_id) {
      const template = templates.find(t => t.id === entry.template_id);
      if (template && (template.type === 'community' || template.type === 'city_community')) {
        navigate(`/community/${template.id}`);
        return;
      }
    }
    // 默认跳转逻辑
    if (entry.target_url) navigate(entry.target_url);
  };

  return (
    <div
      onClick={handleClick}
      className="bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer group flex flex-col"
    >
      {/* 封面图 */}
      <div className="relative h-44 overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-100">
        {entry.cover_url ? (
          <img src={entry.cover_url} alt={entry.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : entry.icon_url ? (
          <div className="w-full h-full flex items-center justify-center">
            <img src={entry.icon_url} alt="" className="w-20 h-20 object-contain opacity-60" />
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Box size={48} className="text-blue-200" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>

      {/* 内容 */}
      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-center gap-2 mb-2">
          {entry.icon_url && (
            <img src={entry.icon_url} alt="" className="w-5 h-5 object-contain shrink-0" />
          )}
          <h3 className="text-base font-bold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1">
            {entry.title}
          </h3>
        </div>
        <p className="text-sm text-gray-500 line-clamp-2 leading-relaxed mb-4 flex-1">
          {entry.description || entry.subtitle}
        </p>

        {/* 特性标签 */}
        {entry.features && entry.features.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {entry.features.slice(0, 4).map((f, i) => (
              <span key={i} className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                {f}
              </span>
            ))}
          </div>
        )}

        {/* 进入按钮 */}
        <div className="flex items-center justify-end pt-3 border-t border-gray-50">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 group-hover:gap-2 transition-all">
            进入 <ArrowRight size={12} />
          </span>
        </div>
      </div>
    </div>
  );
};

// ---- 统计数据卡片 ----
const StatCard = ({ item }: { item: StatItem }) => (
  <div className="bg-white rounded-xl border border-gray-100 px-6 py-5 flex items-center gap-4">
    <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-2xl shrink-0">
      {ICON_MAP[item.icon] || ICON_MAP.default}
    </div>
    <div>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-bold text-gray-900">{item.value}</span>
        <span className="text-sm text-gray-400">{item.unit}</span>
      </div>
      <p className="text-sm text-gray-500 mt-0.5">{item.label}</p>
    </div>
  </div>
);

// ---- 主组件 ----
export default function MajorPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [statItems, setStatItems] = useState<StatItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | 'all'>('all');
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      getBanners({ position: 'major_hero' }).catch(() => ({ data: [] })),
      getStatItems().catch(() => ({ data: [] })),
      getProducts().catch(() => ({ data: [] })),
      getSections({ page_type: 'major' }).catch(() => ({ data: [] })),
      // 获取所有激活状态的模板（包括 major_platform 和 community 等）
      getTemplates({ status: 'active' }).catch(() => ({ data: [] })),
    ]).then(([bannersRes, statsRes, productsRes, sectionsRes, templatesRes]) => {
      setBanners(bannersRes.data || []);
      setStatItems(statsRes.data || []);
      setProducts(productsRes.data || []);
      setSections(sectionsRes.data || []);
      // 前端再次确保只显示 active（如果后端不支持 status 过滤）
      const activeTemplates = (templatesRes.data || []).filter((t: Template) => t.status === 'active');
      setTemplates(activeTemplates);
    });
  }, []);

  const filteredProducts = selectedTemplateId === 'all'
    ? products
    : products.filter(e => e.template_id === selectedTemplateId);

  return (
    <div className="max-w-[1600px] mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* 1. Hero Banner */}
      <HeroBanner banners={banners} />

      {/* 2. 主产品模块入口 */}
      {products.length > 0 && (
        <section>
          <div className="flex items-center gap-3 mb-6 pl-1">
            <div className="w-1 h-5 bg-blue-600 rounded-full" />
            <h2 className="text-lg font-bold text-gray-900">产品模块</h2>
            <span className="text-sm text-gray-400 px-2 py-0.5 bg-gray-100 rounded-md">核心业务入口</span>
          </div>

          {/* Template Filter Pills */}
          {templates.length > 0 && (
            <div className="flex flex-wrap gap-3 mb-8">
              <button
                onClick={() => setSelectedTemplateId('all')}
                className={`px-5 py-2 rounded-xl text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                  selectedTemplateId === 'all'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-200 scale-105'
                    : 'bg-white text-gray-600 hover:bg-gray-50 hover:text-blue-600 border border-gray-200'
                }`}
              >
                <span>全部</span>
                <span className={`text-xs px-1.5 py-0.5 rounded-md ${selectedTemplateId === 'all' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'}`}>
                  {products.length}
                </span>
              </button>
              {templates.map(tmpl => {
                const count = products.filter(e => e.template_id === tmpl.id).length;
                return (
                  <button
                    key={tmpl.id}
                    onClick={() => setSelectedTemplateId(tmpl.id)}
                    className={`px-5 py-2 rounded-xl text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                      selectedTemplateId === tmpl.id
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-200 scale-105'
                        : 'bg-white text-gray-600 hover:bg-gray-50 hover:text-blue-600 border border-gray-200'
                    }`}
                  >
                    <span>{tmpl.name}</span>
                    <span className={`text-xs px-1.5 py-0.5 rounded-md ${selectedTemplateId === tmpl.id ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
            {filteredProducts.map(entry => (
              <ProductCard key={entry.id} entry={entry} templates={templates} />
            ))}
          </div>
        </section>
      )}

      {products.length === 0 && (
        <section>
          <div className="flex items-center gap-3 mb-6 pl-1">
            <div className="w-1 h-5 bg-blue-600 rounded-full" />
            <h2 className="text-lg font-bold text-gray-900">产品模块</h2>
          </div>
          <div className="py-16 text-center bg-white rounded-xl border border-dashed border-gray-200">
            <Box size={40} className="mx-auto mb-3 text-gray-300" />
            <p className="text-gray-400 text-sm">暂无产品模块配置</p>
          </div>
        </section>
      )}

      {/* 3. 平台统计数据 */}
      {statItems.length > 0 && (
        <section>
          <div className="flex items-center gap-3 mb-6 pl-1">
            <div className="w-1 h-5 bg-indigo-500 rounded-full" />
            <h2 className="text-lg font-bold text-gray-900">平台数据</h2>
            <span className="text-sm text-gray-400 px-2 py-0.5 bg-gray-100 rounded-md">实时统计</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-4">
            {statItems.map(item => (
              <StatCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      {/* 4. 营销宣传内容（Section/Module，page_type=major） */}
      {sections.map(section => (
        <section key={section.id}>
          <div className="flex items-center gap-3 mb-5 pl-1">
            <div className="w-1 h-5 bg-blue-600 rounded-full" />
            <h2 className="text-lg font-bold text-gray-900">{section.title}</h2>
            {section.subtitle && (
              <span className="text-sm text-gray-400 px-2 py-0.5 bg-gray-100 rounded-md">{section.subtitle}</span>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            {section.modules && section.modules.length > 0 ? (
              section.modules.map(mod => (
                <div
                  key={mod.id}
                  onClick={() => mod.target_url && navigate(mod.target_url)}
                  className="bg-white rounded-xl border border-gray-100 p-5 hover:shadow-md transition-all duration-200 cursor-pointer group"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center shrink-0 group-hover:bg-blue-100 transition-colors">
                      {mod.icon_url ? (
                        <img src={mod.icon_url} alt="" className="w-7 h-7 object-contain" />
                      ) : (
                        <Box size={22} className="text-blue-500" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1 mb-1">
                        {mod.title}
                      </h3>
                      <p className="text-sm text-gray-500 line-clamp-2 leading-relaxed">{mod.subtitle}</p>
                      {mod.tags && mod.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {mod.tags.slice(0, 3).map((t, i) => (
                            <span key={i} className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">{t}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-10 text-center text-gray-400 text-sm border border-dashed border-gray-200 rounded-xl">
                该版块暂无内容
              </div>
            )}
          </div>
        </section>
      ))}

      {/* 完全无内容兜底提示 */}
      {products.length === 0 && statItems.length === 0 && sections.length === 0 && banners.length === 0 && (
        <div className="text-center py-40 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-blue-50 mb-6 text-blue-400">
            <Box size={48} />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">暂未配置内容</h3>
          <p className="text-gray-500 mb-8 max-w-md mx-auto">
            请前往管理后台「产教融合大平台管理」进行内容配置。
          </p>
          <button
            onClick={() => navigate('/admin?tab=major_platform')}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors"
          >
            前往配置
          </button>
        </div>
      )}
    </div>
  );
}
