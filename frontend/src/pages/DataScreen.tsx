import React, { useState, useEffect } from 'react';
import { 
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { 
  Building2, Users, BookOpen, GraduationCap, 
  Activity, TrendingUp, MapPin, Calendar, Clock, ChevronDown 
} from 'lucide-react';
import { getTemplates, type Template } from '../api/admin';

// Mock Data
const MAJOR_COVERAGE_DATA = [
  { name: '已覆盖', value: 3254 },
  { name: '未覆盖', value: 1200 },
];

const ENTERPRISE_PARTICIPATION_DATA = [
  { name: '华为技术', value: 85 },
  { name: '腾讯云', value: 78 },
  { name: '科大讯飞', value: 72 },
  { name: '海尔智家', value: 65 },
  { name: '京东物流', value: 60 },
];

const DAILY_ACTIVITY_DATA = [
  { name: '8-26', value: 40 },
  { name: '8-27', value: 60 },
  { name: '8-28', value: 45 },
  { name: '8-29', value: 70 },
  { name: '8-30', value: 55 },
  { name: '8-31', value: 30 },
  { name: '9-01', value: 65 },
];

const EMPLOYMENT_TREND_DATA = [
  { name: '2019', rate: 88 },
  { name: '2020', rate: 90 },
  { name: '2021', rate: 92 },
  { name: '2022', rate: 91 },
  { name: '2023', rate: 95 },
  { name: '2024', rate: 96 },
];

const INTERNSHIP_MONITOR_DATA = [
  { name: '8:00', value: 20 },
  { name: '10:00', value: 80 },
  { name: '12:00', value: 60 },
  { name: '14:00', value: 90 },
  { name: '16:00', value: 85 },
  { name: '18:00', value: 40 },
];

const KEY_STATS = [
  { label: '合作企业', value: '200+', unit: '家', icon: Building2, color: 'text-blue-400' },
  { label: '覆盖专业', value: '45', unit: '个', icon: BookOpen, color: 'text-green-400' },
  { label: '在校学生', value: '1.2w', unit: '人', icon: Users, color: 'text-purple-400' },
  { label: '在线课程', value: '560', unit: '门', icon: GraduationCap, color: 'text-yellow-400' },
];

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const DataScreen = () => {
  const [time, setTime] = useState(new Date());
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | undefined>();
  
  // Data States
  const [majorCoverageData, setMajorCoverageData] = useState(MAJOR_COVERAGE_DATA);
  const [enterpriseData, setEnterpriseData] = useState(ENTERPRISE_PARTICIPATION_DATA);
  const [dailyActivityData, setDailyActivityData] = useState(DAILY_ACTIVITY_DATA);
  const [employmentTrendData, setEmploymentTrendData] = useState(EMPLOYMENT_TREND_DATA);
  const [internshipData, setInternshipData] = useState(INTERNSHIP_MONITOR_DATA);
  const [keyStats, setKeyStats] = useState(KEY_STATS);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Simulate data change based on template selection
  useEffect(() => {
    if (selectedTemplateId === undefined) return;

    // Reset to default if "All" is selected
    if (selectedTemplateId === 0) {
      setMajorCoverageData(MAJOR_COVERAGE_DATA);
      setEnterpriseData(ENTERPRISE_PARTICIPATION_DATA);
      setDailyActivityData(DAILY_ACTIVITY_DATA);
      setEmploymentTrendData(EMPLOYMENT_TREND_DATA);
      setInternshipData(INTERNSHIP_MONITOR_DATA);
      setKeyStats(KEY_STATS);
      return;
    }

    // Generate random variations for specific templates
    const randomFactor = (selectedTemplateId % 3) + 1; // 1, 2, or 3
    
    setMajorCoverageData([
      { name: '已覆盖', value: 3000 + (randomFactor * 100) },
      { name: '未覆盖', value: 1000 + (randomFactor * 50) },
    ]);

    setEnterpriseData(ENTERPRISE_PARTICIPATION_DATA.map(item => ({
      ...item,
      value: Math.min(100, Math.max(20, item.value + (randomFactor * 5 * (Math.random() > 0.5 ? 1 : -1))))
    })).sort((a, b) => b.value - a.value));

    setDailyActivityData(DAILY_ACTIVITY_DATA.map(item => ({
      ...item,
      value: Math.min(100, Math.max(10, item.value + (randomFactor * 10 * (Math.random() > 0.5 ? 1 : -1))))
    })));

    setEmploymentTrendData(EMPLOYMENT_TREND_DATA.map(item => ({
      ...item,
      rate: Math.min(100, Math.max(80, item.rate + (randomFactor * 2 * (Math.random() > 0.5 ? 1 : -1))))
    })));

    setInternshipData(INTERNSHIP_MONITOR_DATA.map(item => ({
      ...item,
      value: Math.min(100, Math.max(10, item.value + (randomFactor * 15 * (Math.random() > 0.5 ? 1 : -1))))
    })));

    setKeyStats(KEY_STATS.map(stat => {
        let newValue = stat.value;
        if (stat.label === '合作企业') newValue = `${200 + (randomFactor * 20)}+`;
        if (stat.label === '覆盖专业') newValue = `${45 + (randomFactor * 5)}`;
        if (stat.label === '在校学生') newValue = `${1.2 + (randomFactor * 0.1)}w`;
        if (stat.label === '在线课程') newValue = `${560 + (randomFactor * 50)}`;
        return { ...stat, value: newValue };
    }));

  }, [selectedTemplateId]);

  useEffect(() => {
    getTemplates({ type: 'major_platform' }).then(res => {
      setTemplates(res.data || []);
      // Default to 0 (All)
      setSelectedTemplateId(0);
    });
  }, []);

  return (
    <div className="h-full bg-[#050b14] text-white p-4 overflow-hidden font-sans relative selection:bg-blue-500 selection:text-white rounded-xl">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop')] opacity-10 bg-cover bg-center pointer-events-none"></div>
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#050b14]/80 to-[#050b14] pointer-events-none"></div>

      {/* Header */}
      <header className="relative z-10 flex justify-between items-center mb-6 px-4 py-2 bg-gradient-to-r from-blue-900/20 via-blue-800/20 to-blue-900/20 border-b border-blue-500/30 rounded-xl backdrop-blur-sm">
        <div className="flex items-center gap-4 text-blue-300">
          <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-lg border border-white/10 hover:border-blue-500/50 transition-colors group">
            <MapPin size={16} className="text-blue-400 group-hover:text-blue-300 transition-colors" />
            <div className="relative">
              <select 
                value={selectedTemplateId || 0}
                onChange={(e) => setSelectedTemplateId(Number(e.target.value))}
                className="appearance-none bg-transparent border-none outline-none text-sm font-medium text-blue-100 pr-6 cursor-pointer focus:ring-0 min-w-[140px]"
              >
                <option value={0} className="bg-slate-900 text-blue-100 py-2">全部</option>
                {templates.map(t => (
                  <option key={t.id} value={t.id} className="bg-slate-900 text-blue-100 py-2">
                    {t.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-0 top-1/2 -translate-y-1/2 text-blue-400 pointer-events-none" />
            </div>
          </div>
          <div className="text-sm font-mono text-blue-200/70 hidden xl:block">
            多云 25°C
          </div>
        </div>
        
        <div className="flex flex-col items-center">
          <h1 className="text-3xl font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-blue-200 via-blue-400 to-blue-200 drop-shadow-[0_0_10px_rgba(59,130,246,0.5)]">
            产教融合智慧监测驾驶舱
          </h1>
          <div className="h-1 w-1/2 bg-gradient-to-r from-transparent via-blue-500 to-transparent mt-1"></div>
        </div>

        <div className="flex items-center gap-4 text-blue-300">
          <div className="flex items-center gap-1">
            <Calendar size={18} />
            <span className="text-sm font-medium">{time.toLocaleDateString()}</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock size={18} />
            <span className="text-sm font-medium font-mono">{time.toLocaleTimeString()}</span>
          </div>
        </div>
      </header>

      {/* Main Content Grid */}
      <div className="relative z-10 grid grid-cols-12 gap-6 h-[calc(100%-80px)]">
        
        {/* Left Column */}
        <div className="col-span-3 flex flex-col gap-6">
          {/* Panel 1: Major Coverage */}
          <Panel title="专业群覆盖率">
            <div className="h-full flex items-center justify-center relative">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={majorCoverageData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    fill="#8884d8"
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {majorCoverageData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid #3b82f6', color: '#fff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-bold text-white">
                    {Math.round((majorCoverageData[0].value / (majorCoverageData[0].value + majorCoverageData[1].value)) * 100)}%
                </span>
                <span className="text-xs text-gray-400">覆盖率</span>
              </div>
            </div>
          </Panel>

          {/* Panel 2: Enterprise Participation */}
          <Panel title="企业参与度排名">
            <div className="h-full py-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart layout="vertical" data={enterpriseData} margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" tick={{ fill: '#9ca3af', fontSize: 12 }} width={80} />
                  <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid #3b82f6' }} />
                  <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={15}>
                     {enterpriseData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={`rgba(59, 130, 246, ${1 - index * 0.15})`} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          {/* Panel 3: Daily Course Activity */}
          <Panel title="每日课程活跃度">
            <div className="h-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyActivityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#9ca3af', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#9ca3af', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid #3b82f6' }} />
                  <Bar dataKey="value" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>

        {/* Center Column */}
        <div className="col-span-6 flex flex-col gap-6 relative">
          {/* Central Visualization */}
          <div className="flex-1 relative flex items-center justify-center">
             {/* 3D-like Effect Circles */}
             <div className="absolute w-[500px] h-[500px] rounded-full border border-blue-500/20 animate-[spin_10s_linear_infinite]"></div>
             <div className="absolute w-[400px] h-[400px] rounded-full border border-blue-400/30 animate-[spin_15s_linear_infinite_reverse]"></div>
             <div className="absolute w-[300px] h-[300px] rounded-full border-2 border-dashed border-blue-300/40 animate-[spin_20s_linear_infinite]"></div>
             
             {/* Central Content */}
             <div className="relative z-10 flex flex-col items-center justify-center text-center">
                <div className="w-40 h-40 rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 shadow-[0_0_50px_rgba(37,99,235,0.6)] flex items-center justify-center mb-4 animate-pulse">
                    <div className="text-white">
                        <div className="text-4xl font-bold">98.5</div>
                        <div className="text-sm text-blue-200">产教融合指数</div>
                    </div>
                </div>
                
                {/* Floating Bubbles */}
                <FloatingBubble label="学生就业" value="96%" top="-120px" left="-100px" delay="0s" />
                <FloatingBubble label="企业满意" value="92%" top="-120px" right="-100px" delay="1s" />
                <FloatingBubble label="课程达标" value="99%" bottom="-80px" left="-120px" delay="2s" />
                <FloatingBubble label="技能认证" value="88%" bottom="-80px" right="-120px" delay="3s" />
             </div>
             
             {/* Grid Floor Effect */}
             <div className="absolute bottom-0 w-full h-1/2 bg-gradient-to-t from-blue-900/20 to-transparent transform perspective-[1000px] rotate-x-60 opacity-50">
                 <div className="w-full h-full" style={{ 
                    backgroundImage: 'linear-gradient(rgba(59, 130, 246, 0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(59, 130, 246, 0.2) 1px, transparent 1px)',
                    backgroundSize: '40px 40px'
                 }}></div>
             </div>
          </div>

          {/* Bottom Center Stats */}
          <div className="h-1/3 grid grid-cols-3 gap-4">
              <StatCard title="累计培养人才" value="12,540" unit="人" />
              <StatCard title="服务企业总数" value="856" unit="家" />
              <StatCard title="产生经济效益" value="3.5" unit="亿元" />
          </div>
        </div>

        {/* Right Column */}
        <div className="col-span-3 flex flex-col gap-6">
          {/* Panel 1: Key Indicators */}
          <Panel title="关键资源指标">
            <div className="grid grid-cols-2 gap-4 h-full">
              {keyStats.map((stat, index) => (
                <div key={index} className="bg-white/5 rounded-lg p-3 flex flex-col items-center justify-center hover:bg-white/10 transition-colors border border-white/5">
                  <stat.icon size={24} className={`mb-2 ${stat.color}`} />
                  <div className="text-xl font-bold">{stat.value}<span className="text-xs text-gray-400 ml-1">{stat.unit}</span></div>
                  <div className="text-xs text-gray-400">{stat.label}</div>
                </div>
              ))}
            </div>
          </Panel>

          {/* Panel 2: Employment Trend */}
          <Panel title="历年就业率趋势">
            <div className="h-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={employmentTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#9ca3af', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[80, 100]} tick={{ fill: '#9ca3af', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid #3b82f6' }} />
                  <Line type="monotone" dataKey="rate" stroke="#22c55e" strokeWidth={2} dot={{ fill: '#22c55e' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          {/* Panel 3: Internship Monitoring */}
          <Panel title="实习在岗实时监控">
            <div className="h-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={internshipData}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#9ca3af', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#9ca3af', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid #3b82f6' }} />
                  <Area type="monotone" dataKey="value" stroke="#0ea5e9" fillOpacity={1} fill="url(#colorValue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
};

const Panel = ({ title, children }: { title: string, children: React.ReactNode }) => (
  <div className="flex-1 flex flex-col bg-[#0f172a]/50 border border-blue-500/20 rounded-xl p-4 backdrop-blur-sm relative overflow-hidden group hover:border-blue-500/40 transition-colors">
    {/* Corner Accents */}
    <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-blue-500"></div>
    <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-blue-500"></div>
    <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-blue-500"></div>
    <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-blue-500"></div>
    
    <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-2">
      <h3 className="text-sm font-bold text-blue-100 flex items-center gap-2">
        <div className="w-1 h-3 bg-blue-500 rounded-full"></div>
        {title}
      </h3>
      <Activity size={14} className="text-blue-500/50" />
    </div>
    <div className="flex-1 min-h-0 relative z-10">
      {children}
    </div>
  </div>
);

const FloatingBubble = ({ label, value, top, left, right, bottom, delay }: any) => (
  <div 
    className="absolute flex flex-col items-center justify-center w-24 h-24 rounded-full bg-gradient-to-b from-blue-500/20 to-indigo-500/20 border border-blue-400/30 backdrop-blur-md animate-bounce"
    style={{ top, left, right, bottom, animationDuration: '3s', animationDelay: delay }}
  >
    <div className="text-lg font-bold text-white">{value}</div>
    <div className="text-xs text-blue-200">{label}</div>
  </div>
);

const StatCard = ({ title, value, unit }: any) => (
  <div className="bg-gradient-to-br from-blue-900/40 to-[#0f172a]/80 border border-blue-500/20 rounded-xl p-4 flex flex-col items-center justify-center text-center">
    <div className="text-xs text-gray-400 mb-1 uppercase tracking-wide">{title}</div>
    <div className="text-2xl font-bold text-white flex items-end gap-1">
        {value}
        <span className="text-xs font-normal text-gray-400 mb-1">{unit}</span>
    </div>
  </div>
);

export default DataScreen;
