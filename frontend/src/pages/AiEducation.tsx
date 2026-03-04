import { useState, useEffect } from 'react';
import { getSections, Section } from '../api/admin';
import { Button } from '../components/ui/Button';

export default function AiEducation({ className = "min-h-screen" }: { className?: string }) {
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSections();
  }, []);

  const fetchSections = async () => {
    try {
      const res = await getSections({ page_type: 'ai_education', scope: 'published' });
      setSections(res.data || []);
    } catch (error) {
      console.error('Failed to fetch AI education sections', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`${className} bg-white font-sans text-gray-900`}>
      {/* Hero / Header Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8 text-center">
        <h1 className="text-3xl md:text-4xl font-bold text-blue-900 mb-2 tracking-tight">
          AI+职业教育
        </h1>
        
        {/* Search Bar */}
        <div className="mt-8 max-w-3xl mx-auto relative flex items-center">
          <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-blue-400">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a8 8 0 11-16 0 8 8 0 0116 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35" />
            </svg>
          </div>
          <input
            type="text"
            placeholder="关键词搜索模块内容"
            className="w-full pl-12 pr-32 py-4 rounded-full border border-gray-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300 text-gray-600"
          />
          <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex space-x-2">
            <button className="flex items-center space-x-1 px-3 py-1.5 rounded-full bg-gray-50 text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>截图提问</span>
            </button>
            <button className="p-2 rounded-full bg-blue-100 text-blue-600 hover:bg-blue-200 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Content Sections */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        {loading ? (
          <div className="text-center py-20 text-gray-400">加载中...</div>
        ) : sections.length > 0 ? (
          sections.map((section) => (
            <div key={section.id} className="space-y-6">
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <div className="flex items-baseline space-x-4">
                  <h2 className="text-xl font-bold text-gray-900">{section.title}</h2>
                  {section.subtitle && (
                    <span className="text-sm text-gray-400 pl-4 border-l border-gray-200">{section.subtitle}</span>
                  )}
                </div>
                {/* <button className="text-sm text-gray-500 hover:text-gray-900 flex items-center">
                  <span className="mr-1">⚡</span> 模型对比
                </button> */}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {section.modules?.map((module) => (
                  <a
                    key={module.id}
                    href={module.target_url || '#'}
                    className="group block bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-lg transition-shadow duration-300"
                  >
                    {/* Card Image Area with Gradient/Image */}
                    <div className="h-48 bg-gradient-to-br from-blue-50 to-indigo-50 relative overflow-hidden">
                      {module.icon_url ? (
                        <img src={module.icon_url} alt={module.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-blue-200 opacity-20 text-6xl font-bold select-none">
                          AI
                        </div>
                      )}
                      
                      {/* Floating Text (if no image or overlaid) - mimicking the design */}
                      {!module.icon_url && (
                        <div className="absolute right-6 top-1/2 transform -translate-y-1/2 text-right">
                          <div className="text-2xl font-bold text-white opacity-90 drop-shadow-md">Thinking</div>
                        </div>
                      )}
                    </div>

                    <div className="p-5">
                      <div className="flex items-center space-x-2 mb-2">
                        <h3 className="text-base font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                          {module.title}
                        </h3>
                        {module.tags?.map((tag, idx) => (
                          <span key={idx} className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-50 text-red-500 border border-red-100">
                            {tag}
                          </span>
                        ))}
                      </div>
                      <p className="text-sm text-gray-500 line-clamp-2 h-10 leading-relaxed">
                        {module.subtitle || '暂无描述'}
                      </p>
                    </div>
                  </a>
                ))}
                {(!section.modules || section.modules.length === 0) && (
                  <div className="col-span-full py-12 text-center text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                    本区域暂无模型内容
                  </div>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-20">
            <div className="inline-block p-4 rounded-full bg-blue-50 text-blue-300 mb-4">
              <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900">暂无内容</h3>
            <p className="text-gray-500 mt-1">请在管理后台配置 "AI+职业教育" 相关内容</p>
          </div>
        )}
      </div>
    </div>
  );
}
