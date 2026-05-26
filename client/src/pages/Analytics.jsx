import React, { useMemo } from 'react';
import { useApplications } from '../context/ApplicationContext';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import { BarChart3, TrendingUp, HelpCircle, AlertCircle, Award, DollarSign } from 'lucide-react';

export default function Analytics() {
  const { applications } = useApplications();

  // 1. COMPUTE WEEKLY APPLICATIONS GRAPH DATA
  const weeklyData = useMemo(() => {
    const countsByWeek = {};
    
    // Fallback if empty
    if (applications.length === 0) {
      return [
        { name: 'Week 1', Applications: 0 },
        { name: 'Week 2', Applications: 0 },
        { name: 'Week 3', Applications: 0 },
        { name: 'Week 4', Applications: 0 }
      ];
    }

    applications.forEach((app) => {
      const date = new Date(app.date_applied);
      // Grouping by a clean representation of the calendar week (e.g. Month + Day of Year)
      // Get the start of the week (Sunday)
      const day = date.getDay();
      const diff = date.getDate() - day + (day === 0 ? -6 : 0); // adjust when day is sunday
      const startOfWeek = new Date(date.setDate(diff));
      const weekLabel = startOfWeek.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      
      countsByWeek[weekLabel] = (countsByWeek[weekLabel] || 0) + 1;
    });

    // Sort weeks chronologically and format
    return Object.keys(countsByWeek)
      .map((week) => ({
        name: week,
        Applications: countsByWeek[week],
      }))
      .slice(-6); // Only show the last 6 active weeks
  }, [applications]);

  // 2. COMPUTE CONVERSION FUNNEL DATA
  const funnelData = useMemo(() => {
    const stages = ['Wishlist', 'Applied', 'Interview', 'Offer'];
    const counts = { Wishlist: 0, Applied: 0, Interview: 0, Offer: 0 };

    applications.forEach((app) => {
      if (counts[app.status] !== undefined) {
        counts[app.status]++;
      }
    });

    // Calculate cumulative retention (e.g., if you reached Interview, you must have been Applied/Wishlist)
    // To present a standard conversion funnel:
    const offer = counts.Offer || 0;
    const interview = (counts.Interview || 0) + offer;
    const applied = (counts.Applied || 0) + interview;
    const wishlist = (counts.Wishlist || 0) + applied;

    return [
      { name: 'Wishlist', Count: wishlist, color: '#06b6d4' },
      { name: 'Applied', Count: applied, color: '#a855f7' },
      { name: 'Interview', Count: interview, color: '#6366f1' },
      { name: 'Offer', Count: offer, color: '#10b981' },
    ];
  }, [applications]);

  // 3. COMPUTE HIGHLIGHT METRICS
  const metrics = useMemo(() => {
    const total = applications.length;
    const interviews = applications.filter((a) => a.status === 'Interview').length;
    const offers = applications.filter((a) => a.status === 'Offer').length;
    
    // Average conversion rate from Applied -> Interview
    const appliedCount = applications.filter((a) => ['Applied', 'Interview', 'Offer', 'Rejected'].includes(a.status)).length;
    const interviewConversion = appliedCount > 0
      ? Math.round(((interviews + offers) / appliedCount) * 100)
      : 0;

    // Offer win rate from interviews
    const totalInterviews = interviews + offers;
    const offerConversion = totalInterviews > 0
      ? Math.round((offers / totalInterviews) * 100)
      : 0;

    // Scan for highest tracked salary string values
    let highestSalary = 'N/A';
    let maxVal = 0;
    applications.forEach((app) => {
      if (app.salary_range) {
        // Strip non-numbers, look for highest threshold
        const numbers = app.salary_range.replace(/[^0-9]/g, '');
        const val = parseInt(numbers);
        if (val > maxVal) {
          maxVal = val;
          highestSalary = app.salary_range;
        }
      }
    });

    return {
      interviewConversion,
      offerConversion,
      highestSalary,
      total,
    };
  }, [applications]);

  // Gorgeous glassmorphic custom chart tooltips
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div class="glass-panel border border-white/10 p-3 rounded-lg text-xs shadow-xl">
          <p class="font-display font-semibold text-white mb-1">{label}</p>
          <p class="text-indigo-400 font-sans">
            {payload[0].name}: <strong class="text-white font-bold">{payload[0].value}</strong>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div class="space-y-6 animate-fade-in-up">
      
      {/* HEADER TITLE */}
      <div>
        <h2 class="font-display font-extrabold text-3xl text-white tracking-tight">
          Application Analytics
        </h2>
        <p class="text-sm text-gray-400 font-sans mt-1">
          Review recruitment pipeline conversion statistics and application volume velocity.
        </p>
      </div>

      {/* METRIC KPI BLOCK GRID */}
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* KPI 1: Applied -> Interview Rate */}
        <div class="glass-panel rounded-xl p-5 border border-white/5 shadow-md flex items-center space-x-4 relative overflow-hidden">
          <div class="absolute -right-4 -bottom-4 w-16 h-16 bg-indigo-500/5 rounded-full pointer-events-none"></div>
          <div class="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <TrendingUp size={24} />
          </div>
          <div>
            <span class="text-xs text-gray-500 block font-semibold uppercase tracking-wider font-display">Applied → Interview</span>
            <span class="text-2xl font-bold text-white tracking-tight">{metrics.interviewConversion}%</span>
            <span class="text-[10px] text-gray-400 block mt-0.5">Response pipeline velocity</span>
          </div>
        </div>

        {/* KPI 2: Interview -> Offer Success Rate */}
        <div class="glass-panel rounded-xl p-5 border border-white/5 shadow-md flex items-center space-x-4 relative overflow-hidden">
          <div class="absolute -right-4 -bottom-4 w-16 h-16 bg-emerald-500/5 rounded-full pointer-events-none"></div>
          <div class="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Award size={24} />
          </div>
          <div>
            <span class="text-xs text-gray-500 block font-semibold uppercase tracking-wider font-display">Interview → Offer</span>
            <span class="text-2xl font-bold text-white tracking-tight">{metrics.offerConversion}%</span>
            <span class="text-[10px] text-gray-400 block mt-0.5">Interview closing ratios</span>
          </div>
        </div>

        {/* KPI 3: Highest Salary Bound Tracked */}
        <div class="glass-panel rounded-xl p-5 border border-white/5 shadow-md flex items-center space-x-4 relative overflow-hidden">
          <div class="absolute -right-4 -bottom-4 w-16 h-16 bg-amber-500/5 rounded-full pointer-events-none"></div>
          <div class="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <DollarSign size={24} class="text-emerald-400" />
          </div>
          <div>
            <span class="text-xs text-gray-500 block font-semibold uppercase tracking-wider font-display">Peak Salary tracked</span>
            <span class="text-2xl font-bold text-white tracking-tight truncate max-w-[200px] block">
              {metrics.highestSalary}
            </span>
            <span class="text-[10px] text-gray-400 block mt-0.5">Hiring proposal boundaries</span>
          </div>
        </div>
      </div>

      {/* GRAPH VISUALIZATIONS SECTION */}
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* CHART 1: Applications over Time Area Chart */}
        <div class="glass-panel rounded-xl p-5 border border-white/5 shadow-lg flex flex-col h-[380px]">
          <div class="flex items-center space-x-2 mb-6">
            <BarChart3 size={16} class="text-indigo-400" />
            <h4 class="font-display font-semibold text-sm tracking-tight text-white uppercase">Application Activity</h4>
          </div>
          
          <div class="flex-grow w-full h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorApps" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis dataKey="name" stroke="rgba(255,255,255,0.3)" tickLine={false} style={{ fontSize: '10px' }} />
                <YAxis stroke="rgba(255,255,255,0.3)" tickLine={false} allowDecimals={false} style={{ fontSize: '10px' }} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="Applications"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorApps)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 2: Stage Conversion Funnel Bar Chart */}
        <div class="glass-panel rounded-xl p-5 border border-white/5 shadow-lg flex flex-col h-[380px]">
          <div class="flex items-center space-x-2 mb-6">
            <TrendingUp size={16} class="text-purple-400" />
            <h4 class="font-display font-semibold text-sm tracking-tight text-white uppercase">Recruitment Stage Funnel</h4>
          </div>

          <div class="flex-grow w-full h-[280px]">
            {metrics.total === 0 ? (
              <div class="h-full flex flex-col items-center justify-center text-gray-500 text-xs text-center p-6 border border-dashed border-white/5 rounded-xl">
                <AlertCircle size={24} class="mb-2 text-gray-600" />
                <span>No applications tracked yet. Set up applications on the dashboard to visualize your pipeline funnel.</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnelData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                  <XAxis dataKey="name" stroke="rgba(255,255,255,0.3)" tickLine={false} style={{ fontSize: '10px' }} />
                  <YAxis stroke="rgba(255,255,255,0.3)" tickLine={false} style={{ fontSize: '10px' }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="Count" radius={[6, 6, 0, 0]} maxBarSize={45}>
                    {funnelData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

      </div>
      
    </div>
  );
}
