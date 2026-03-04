import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  LayoutDashboard,
  Megaphone,
  Layers,
  Box,
  Wrench,
  Image,
  AlertCircle,
  ChevronRight,
  Plus,
  X,
  Sparkles,
  CalendarDays,
  ExternalLink,
} from 'lucide-react';
import {
  getStatItems,
  type StatItem,
  type CurrentUser,
} from '../api/admin';
import { type Menu as MenuType } from '../api/menu';
import { getAnnouncements, getOverviewStats, type Announcement, type OverviewStats } from '../api/overview';

// ─── 工具函数 ────────────────────────────────────────────────────────
function getGreeting() {
  const h = new Date().getHours();
  if (h < 6) return '夜深了';
  if (h < 12) return '早上好';
  if (h < 18) return '下午好';
  return '晚上好';
}

function formatDate() {
  const d = new Date();
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${weekdays[d.getDay()]}`;
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}天前`;
  const months = Math.floor(days / 30);
  return `${months}个月前`;
}

const TYPE_COLOR: Record<string, string> = {
  notice: 'bg-blue-100 text-blue-700',
  event: 'bg-purple-100 text-purple-700',
  update: 'bg-green-100 text-green-700',
};
const TYPE_LABEL: Record<string, string> = {
  notice: '公告',
  event: '活动',
  update: '更新',
};

const ICON_MAP: Record<string, React.ReactNode> = {
  school: <Layers size={24} className="text-blue-600" />,
  enterprise: <Box size={24} className="text-indigo-600" />,
  tool: <Wrench size={24} className="text-violet-600" />,
  banner: <Image size={24} className="text-sky-600" />,
  module: <Box size={24} className="text-cyan-600" />,
  section: <Layers size={24} className="text-teal-600" />,
  default: <LayoutDashboard size={24} className="text-gray-500" />,
};

const KPI_COLORS = [
  'from-blue-500 to-blue-600',
  'from-indigo-500 to-indigo-600',
  'from-violet-500 to-violet-600',
  'from-sky-500 to-sky-600',
];

const SHORTCUT_STORAGE_KEY = 'overview_shortcuts_v1';
const DEFAULT_SHORTCUTS = ['专业群', 'AI+职业教育', '资源管理', '应用工具'];

interface OverviewProps {
  currentUser: CurrentUser | null;
  menus: MenuType[];
}

export default function Overview({ currentUser, menus }: OverviewProps) {
  const navigate = useNavigate();
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [statItems, setStatItems] = useState<StatItem[]>([]);
  const [shortcuts, setShortcuts] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(SHORTCUT_STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_SHORTCUTS;
    } catch {
      return DEFAULT_SHORTCUTS;
    }
  });
  const [editingShortcuts, setEditingShortcuts] = useState(false);
  const [loading, setLoading] = useState(true);

  const orgName =
    (currentUser?.group_info as any)?.name ||
    (currentUser?.group_info as any)?.group_name ||
    '';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, announcementsRes, statItemsRes] = await Promise.all([
        getOverviewStats(),
        getAnnouncements(),
        getStatItems(),
      ]);
      setStats(statsRes.data?.data ?? null);
      setAnnouncements(announcementsRes.data?.data ?? []);
      setStatItems(statItemsRes.data ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // 存快捷方式到 localStorage
  useEffect(() => {
    localStorage.setItem(SHORTCUT_STORAGE_KEY, JSON.stringify(shortcuts));
  }, [shortcuts]);

  // ── KPI 数据 ─────────────────────────────────────────────────
  // 优先用 stat_items（管理员配置的业务数字）；若为空，降级为系统计数
  const kpiCards = statItems.length > 0
    ? statItems.slice(0, 4).map((s, i) => ({
        label: s.label,
        value: s.value,
        unit: s.unit,
        icon: ICON_MAP[s.icon] ?? ICON_MAP.default,
        gradient: KPI_COLORS[i % KPI_COLORS.length],
      }))
    : stats
    ? [
        {
          label: '已发布版块',
          value: String(stats.counts.sections),
          unit: '个',
          icon: <Layers size={24} className="text-blue-600" />,
          gradient: KPI_COLORS[0],
        },
        {
          label: '已发布模块',
          value: String(stats.counts.modules),
          unit: '个',
          icon: <Box size={24} className="text-indigo-600" />,
          gradient: KPI_COLORS[1],
        },
        {
          label: '应用工具',
          value: String(stats.counts.tools),
          unit: '个',
          icon: <Wrench size={24} className="text-violet-600" />,
          gradient: KPI_COLORS[2],
        },
        {
          label: '活动 Banner',
          value: String(stats.counts.banners),
          unit: '个',
          icon: <Image size={24} className="text-sky-600" />,
          gradient: KPI_COLORS[3],
        },
      ]
    : [];

  // ── 待办 ─────────────────────────────────────────────────────
  const todos = stats
    ? [
        {
          label: '草稿版块待发布',
          count: stats.counts.draft_sections,
          link: '/admin',
          show: stats.counts.draft_sections > 0,
        },
        {
          label: '草稿模块待发布',
          count: stats.counts.draft_modules,
          link: '/admin',
          show: stats.counts.draft_modules > 0,
        },
      ].filter((t) => t.show)
    : [];

  // ── 快捷方式所有可选菜单 ──────────────────────────────────────
  const allMenuLabels = menus.map((m) => m.title);
  const availableToAdd = allMenuLabels.filter((l) => !shortcuts.includes(l));

  const removeShortcut = (label: string) =>
    setShortcuts((prev) => prev.filter((s) => s !== label));
  const addShortcut = (label: string) =>
    setShortcuts((prev) => [...prev, label]);

  const handleShortcutClick = (label: string) => {
    const menu = menus.find((m) => m.title === label);
    if (menu) navigate(`/dashboard/${menu.route}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-40 text-gray-400">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mr-3" />
        加载中...
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* ── 1. 欢迎横幅 ─────────────────────────────────────── */}
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 text-white shadow-lg shadow-blue-200">
        {/* 装饰圆圈 */}
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/5" />
        <div className="absolute -bottom-10 -left-10 w-48 h-48 rounded-full bg-white/5" />
        <div className="absolute top-8 right-32 w-20 h-20 rounded-full bg-white/10" />

        <div className="relative z-10 px-8 py-7 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles size={16} className="text-yellow-300" />
              <span className="text-blue-100 text-sm">{formatDate()}</span>
            </div>
            <h1 className="text-2xl font-bold">
              {getGreeting()}，{currentUser?.truename || currentUser?.username || '同学'} 👋
            </h1>
            {orgName && (
              <p className="text-blue-200 text-sm mt-1">{orgName}</p>
            )}
          </div>

          {/* 快捷跳转按钮 */}
          <div className="flex flex-wrap gap-2">
            {shortcuts.slice(0, 4).map((label) => (
              <button
                key={label}
                onClick={() => handleShortcutClick(label)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-sm text-sm font-medium transition-colors border border-white/20"
              >
                {label}
                <ChevronRight size={14} className="opacity-70" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── 2. KPI 卡片 ─────────────────────────────────────── */}
      {kpiCards.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiCards.map((card, i) => (
            <div
              key={i}
              className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-gray-500">{card.label}</span>
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${card.gradient} flex items-center justify-center text-white shadow-sm`}>
                  {card.icon}
                </div>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold text-gray-900">{card.value}</span>
                {card.unit && <span className="text-sm text-gray-400">{card.unit}</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── 3. 趋势图 + 公告 ─────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* 趋势图（2/3） */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-1 h-5 bg-blue-600 rounded-full" />
            <h2 className="text-base font-bold text-gray-900">近6个月内容增长趋势</h2>
          </div>
          {stats && stats.monthly_trend.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={stats.monthly_trend} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradSections" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradModules" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: 13 }}
                  labelStyle={{ fontWeight: 600 }}
                />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                />
                <Area type="monotone" dataKey="sections" name="版块" stroke="#3b82f6" strokeWidth={2} fill="url(#gradSections)" dot={{ r: 3, fill: '#3b82f6' }} />
                <Area type="monotone" dataKey="modules" name="模块" stroke="#8b5cf6" strokeWidth={2} fill="url(#gradModules)" dot={{ r: 3, fill: '#8b5cf6' }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-[240px] text-gray-400">
              <CalendarDays size={36} className="mb-2 text-gray-300" />
              <p className="text-sm">暂无趋势数据</p>
              <p className="text-xs mt-1 text-gray-300">有内容创建后将在此展示</p>
            </div>
          )}
        </div>

        {/* 公告（1/3） */}
        <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1 h-5 bg-blue-600 rounded-full" />
            <h2 className="text-base font-bold text-gray-900">系统公告</h2>
            <span className="ml-auto text-xs text-gray-400">
              {announcements.length > 0 ? `共 ${announcements.length} 条` : ''}
            </span>
          </div>

          {announcements.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 py-6">
              <Megaphone size={32} className="mb-2 text-gray-300" />
              <p className="text-sm">暂无公告</p>
            </div>
          ) : (
            <ul className="flex-1 space-y-3 overflow-y-auto">
              {announcements.slice(0, 8).map((a) => (
                <li key={a.id} className="flex items-start gap-3 group">
                  <div className="mt-0.5 shrink-0">
                    <span className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded ${TYPE_COLOR[a.type] ?? 'bg-gray-100 text-gray-600'}`}>
                      {TYPE_LABEL[a.type] ?? a.type}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800 font-medium leading-snug line-clamp-2 group-hover:text-blue-600 transition-colors">
                      {a.title}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">{timeAgo(a.created_at)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* ── 4. 常用功能快捷方式 ──────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-1 h-5 bg-blue-600 rounded-full" />
          <h2 className="text-base font-bold text-gray-900">常用功能</h2>
          <button
            onClick={() => setEditingShortcuts((v) => !v)}
            className="ml-auto text-xs text-gray-400 hover:text-blue-600 transition-colors flex items-center gap-1"
          >
            {editingShortcuts ? '完成' : '编辑快捷方式'}
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          {shortcuts.map((label) => {
            const menu = menus.find((m) => m.title === label);
            return (
              <div key={label} className="relative group">
                <button
                  onClick={() => !editingShortcuts && handleShortcutClick(label)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                    editingShortcuts
                      ? 'border-gray-200 text-gray-400 cursor-default'
                      : 'border-gray-200 text-gray-700 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50'
                  }`}
                >
                  {menu?.icon_url && (
                    <img src={menu.icon_url} alt="" className="w-4 h-4 object-contain" />
                  )}
                  {label}
                  {!editingShortcuts && <ExternalLink size={12} className="text-gray-300" />}
                </button>
                {editingShortcuts && (
                  <button
                    onClick={() => removeShortcut(label)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center shadow-sm hover:bg-red-600 transition-colors"
                  >
                    <X size={10} />
                  </button>
                )}
              </div>
            );
          })}

          {/* 添加按钮 */}
          {editingShortcuts && availableToAdd.length > 0 && (
            <div className="relative group">
              <details className="group">
                <summary className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-blue-300 text-sm font-medium text-blue-500 hover:bg-blue-50 transition-colors cursor-pointer list-none">
                  <Plus size={14} />
                  添加
                </summary>
                <div className="absolute top-full left-0 mt-1 z-20 bg-white rounded-xl border border-gray-100 shadow-lg p-2 min-w-[140px]">
                  {availableToAdd.map((label) => (
                    <button
                      key={label}
                      onClick={() => addShortcut(label)}
                      className="w-full text-left px-3 py-1.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </details>
            </div>
          )}
        </div>
      </div>

      {/* ── 5. 待办事项 ──────────────────────────────────────── */}
      {todos.length > 0 && (
        <div className="bg-white rounded-xl border border-amber-100 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <AlertCircle size={16} className="text-amber-500" />
            <h2 className="text-base font-bold text-gray-900">待处理事项</h2>
            <span className="ml-1 text-xs font-semibold bg-amber-100 text-amber-600 px-2 py-0.5 rounded-full">
              {todos.length}
            </span>
          </div>
          <ul className="space-y-2">
            {todos.map((todo, i) => (
              <li key={i} className="flex items-center justify-between px-4 py-3 bg-amber-50 rounded-lg border border-amber-100">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                  <span className="text-sm text-gray-800">
                    {todo.label}
                    <span className="ml-2 font-bold text-amber-600">({todo.count})</span>
                  </span>
                </div>
                <a
                  href={todo.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
                >
                  前往处理
                  <ExternalLink size={11} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
