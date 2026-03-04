import { 
  Layers, 
  BookOpen, 
  FileText, 
  Box, 
  MoreHorizontal, 
  ArrowRight,
  Folder
} from 'lucide-react';

// Mock Data
const STATS = [
  {
    id: 'groups',
    label: '专业群',
    icon: Layers,
    total: 28,
    published: 28,
    bg: 'bg-blue-50',
    iconColor: 'text-blue-600',
    textColor: 'text-blue-900'
  },
  {
    id: 'courses',
    label: '课程',
    icon: BookOpen,
    total: 107,
    published: 78,
    bg: 'bg-emerald-50',
    iconColor: 'text-emerald-600',
    textColor: 'text-emerald-900'
  },
  {
    id: 'resources',
    label: '教学资源',
    icon: FileText,
    total: 1256,
    published: 980,
    bg: 'bg-indigo-50',
    iconColor: 'text-indigo-600',
    textColor: 'text-indigo-900'
  },
  {
    id: 'projects',
    label: '实训项目',
    icon: Box,
    total: 45,
    published: 12,
    bg: 'bg-purple-50',
    iconColor: 'text-purple-600',
    textColor: 'text-purple-900'
  }
];

const MOCK_LISTS = {
  groups: [
    { id: 1, name: '1-计算机应用技术专业群', count: 28 },
    { id: 2, name: '2-智能制造专业群', count: 15 },
  ],
  courses: [
    { id: 1, name: '1-Java程序设计基础', count: 108 },
    { id: 2, name: '2-Python数据分析', count: 45 },
    { id: 3, name: '3-计算机网络基础', count: 32 },
  ],
  resources: [
    { id: 1, name: '1-课程教学课件PPT', count: 72 },
    { id: 2, name: '2-实训指导书PDF', count: 24 },
  ],
  projects: [
    { id: 1, name: '1-企业级电商系统开发', count: 5 },
    { id: 2, name: '2-智慧物流管理系统', count: 3 },
  ]
};

export default function ResourceManagement({ className = "" }: { className?: string }) {
  return (
    <div className={`${className} space-y-6 font-sans`}>
      {/* Header Info */}
      <div className="flex justify-between items-end mb-2">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            资源管理中心
            <span className="px-2 py-0.5 rounded text-xs font-normal bg-gray-100 text-gray-500">Demo</span>
          </h2>
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
            <span>最近编辑时间: 2026-02-28 17:27:38</span>
            <span>最近编辑人: 管理员</span>
          </div>
        </div>
        <button className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm shadow-blue-200">
          进入资源库
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {STATS.map((stat) => (
          <div key={stat.id} className={`${stat.bg} rounded-xl p-6 transition-transform hover:scale-[1.02] cursor-pointer`}>
            <div className="flex items-center gap-3 mb-6">
              <div className={`p-2 rounded-lg bg-white/60 ${stat.iconColor}`}>
                <stat.icon size={20} />
              </div>
              <span className={`font-bold ${stat.textColor}`}>{stat.label}</span>
            </div>
            
            <div className="flex items-end justify-between">
              <div>
                <div className="text-xs text-gray-500 mb-1">总数</div>
                <div className="text-3xl font-bold text-gray-900">{stat.total}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-gray-500 mb-1">发布</div>
                <div className="text-xl font-bold text-gray-900">{stat.published}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Management Panels Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Panel 1: Professional Groups */}
        <ManagementPanel 
          title="专业群管理" 
          icon={Layers} 
          iconColor="text-blue-600"
          items={MOCK_LISTS.groups} 
        />

        {/* Panel 2: Courses */}
        <ManagementPanel 
          title="课程管理" 
          icon={BookOpen} 
          iconColor="text-emerald-600"
          items={MOCK_LISTS.courses} 
        />

        {/* Panel 3: Resources */}
        <ManagementPanel 
          title="教学资源管理" 
          icon={FileText} 
          iconColor="text-indigo-600"
          items={MOCK_LISTS.resources} 
        />

        {/* Panel 4: Projects */}
        <ManagementPanel 
          title="实训项目集" 
          icon={Box} 
          iconColor="text-purple-600"
          items={MOCK_LISTS.projects} 
        />
      </div>
    </div>
  );
}

function ManagementPanel({ title, icon: Icon, iconColor, items }: any) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded bg-gray-50 ${iconColor}`}>
            <Icon size={18} />
          </div>
          <h3 className="font-bold text-gray-800">{title}</h3>
        </div>
        <button className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors">
          <ArrowRight size={14} />
          进入
        </button>
      </div>

      <div className="space-y-3">
        {items.map((item: any) => (
          <div key={item.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50/50 hover:bg-gray-50 border border-transparent hover:border-gray-100 transition-colors group cursor-pointer">
            <div className="flex items-center gap-3">
              <Folder size={18} className="text-yellow-400 fill-yellow-400" />
              <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900">{item.name}</span>
            </div>
            <span className="text-xs text-gray-400 font-mono">{item.count}</span>
          </div>
        ))}
        {items.length === 0 && (
            <div className="text-center py-8 text-gray-400 text-sm">暂无数据</div>
        )}
      </div>
    </div>
  );
}
