import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Leaf,
  MessageSquareText,
  ScanLine,
  Sprout,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import dashboardHero from '../assets/images/dashboard-hero.jpg';
import emptyScansImg from '../assets/images/empty-scans.jpg';
import api, { getDetectionImageUrl } from '../services/api';
import { useAuth } from '../services/AuthContext';
import { PageSkeleton } from '../components/Skeletons';
import StatusBadge from '../components/StatusBadge';

const PIE_COLORS = ['#059669', '#10B981', '#FACC15', '#EF4444', '#1F4D37', '#F59E0B', '#34D399'];

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    api
      .get('/dashboard/summary')
      .then((res) => {
        if (mounted) setData(res.data);
      })
      .catch((err) => {
        if (mounted) setError(err.response?.data?.error || 'Could not load dashboard metrics.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) return <PageSkeleton />;

  const metrics = data?.metrics || {
    total_scans: 0,
    healthy_crops: 0,
    diseased_crops: 0,
    total_identified_crops: 0,
  };
  const recentDetections = data?.recent_detections || [];
  const cropStats = data?.crop_statistics || [];
  const diseaseStats = data?.disease_statistics || [];
  const scanTrend = data?.scan_trend || [];
  const recentActivity = data?.recent_activity || [];

  const statCards = [
    {
      label: 'Total Scans',
      value: metrics.total_scans,
      sub: 'All uploaded plant inspections',
      icon: ScanLine,
      accent: 'bg-forest-900 text-sun-200',
    },
    {
      label: 'Healthy Crops',
      value: metrics.healthy_crops,
      sub: 'Cleared without pathology',
      icon: CheckCircle2,
      accent: 'bg-emerald-600 text-white',
    },
    {
      label: 'Diseased Crops',
      value: metrics.diseased_crops,
      sub: 'Actionable treatment plans',
      icon: AlertTriangle,
      accent: 'bg-amber-500 text-white',
    },
    {
      label: 'Identified Crops',
      value: metrics.total_identified_crops,
      sub: 'Distinct species & varieties',
      icon: Sprout,
      accent: 'bg-sun-300 text-forest-900',
    },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden shadow-soft border border-emerald-200/60">
        <img
          src={dashboardHero}
          alt="TITANS Smart Agriculture Dashboard"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-forest-950/92 via-forest-900/80 to-forest-900/45" />
        <div className="relative z-10 p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sun-200/20 border border-sun-300/40 text-sun-200 text-xs font-bold">
              <Leaf className="w-3.5 h-3.5" />
              One Intelligence. Every Crop. Smarter Farming.
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Welcome back, {user?.full_name?.split(' ')[0] || 'Grower'}
            </h1>
            <p className="text-emerald-100/90 text-sm sm:text-base">
              {user?.farm_name ? `${user.farm_name} • ` : ''}
              Monitor crop health analytics, diagnose plant symptoms with Vision AI, and consult TITANS AI anytime.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/detect"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-forest-950 font-bold text-sm shadow-lg transition-all"
            >
              <ScanLine className="w-4.5 h-4.5" />
              New Crop Scan
            </Link>
            <Link
              to="/chatbot"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm border border-white/25 backdrop-blur-md transition-all"
            >
              <MessageSquareText className="w-4.5 h-4.5 text-sun-200" />
              Ask TITANS AI
            </Link>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
          {error}
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-card flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-forest-700/70">{card.label}</p>
                <p className="text-3xl font-extrabold text-forest-900 mt-2">{card.value}</p>
                <p className="text-xs text-forest-700/70 mt-1">{card.sub}</p>
              </div>
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${card.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Crop Statistics Bar Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 sm:p-6 border border-emerald-100 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-forest-900">Crop Health Breakdown</h2>
              <p className="text-xs text-forest-700/70">Healthy vs. diseased detections per crop</p>
            </div>
            <Link to="/reports" className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1">
              Full Reports <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {cropStats.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center text-sm text-forest-700/70">
              <Sprout className="w-8 h-8 text-emerald-400 mb-2" />
              No crop scan data yet. Upload your first crop photo to see analytics.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cropStats} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EFE8" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#173B2A' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#173B2A' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', borderColor: '#A7F3D0', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="healthy" name="Healthy" fill="#10B981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="diseased" name="Diseased" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Disease Statistics Pie Chart */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 sm:p-6 border border-emerald-100 shadow-card">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-forest-900">Disease Distribution</h2>
            <p className="text-xs text-forest-700/70">Most frequently identified plant conditions</p>
          </div>
          {diseaseStats.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center text-sm text-forest-700/70">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mb-2" />
              No crop diseases recorded yet.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={diseaseStats}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {diseaseStats.map((entry, index) => (
                      <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Scan Trend Area Chart */}
      {scanTrend.length > 0 && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-emerald-100 shadow-card">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-forest-900">Scan Activity Trend</h2>
            <p className="text-xs text-forest-700/70">Daily healthy vs. diseased crop inspections</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={scanTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EFE8" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#173B2A' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#173B2A' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                <Area type="monotone" dataKey="healthy" name="Healthy" stroke="#059669" fill="#D1FAE5" />
                <Area type="monotone" dataKey="diseased" name="Diseased" stroke="#D97706" fill="#FEF3C7" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Recent Detections & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Detections */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-5 sm:p-6 border border-emerald-100 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-forest-900">Recent Detections</h2>
              <p className="text-xs text-forest-700/70">Click any scan to open its complete diagnostic report</p>
            </div>
            <Link to="/history" className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1">
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentDetections.length === 0 ? (
            <div className="flex flex-col sm:flex-row items-center gap-6 p-6 rounded-2xl bg-cream-100 border border-emerald-100">
              <img
                src={emptyScansImg}
                alt="No crop scans yet"
                className="w-32 h-32 rounded-2xl object-cover shadow-sm"
              />
              <div className="space-y-2 text-center sm:text-left">
                <h3 className="font-bold text-forest-900 text-base">Ready for your first crop scan</h3>
                <p className="text-sm text-forest-700/80 max-w-md">
                  Drag and drop a photo of any tomato, rice, wheat, fruit, or medicinal leaf to get instant Vision AI analysis.
                </p>
                <Link
                  to="/detect"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
                >
                  <ScanLine className="w-4 h-4" />
                  Upload Crop Image
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {recentDetections.map((det) => (
                <Link
                  key={det.id}
                  to={`/results/${det.id}`}
                  className="group flex items-center gap-3.5 p-3 rounded-2xl border border-emerald-100 hover:border-emerald-400 hover:bg-emerald-50/40 transition-all"
                >
                  <img
                    src={getDetectionImageUrl(det.id)}
                    alt={det.crop_name}
                    loading="lazy"
                    className="w-16 h-16 rounded-xl object-cover bg-cream-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-sm text-forest-900 truncate">{det.crop_name}</p>
                      <StatusBadge status={det.health_status} />
                    </div>
                    <p className="text-xs text-forest-700/80 truncate">
                      {det.disease_name || 'No disease detected'}
                    </p>
                    <p className="text-[11px] text-forest-700/60">
                      {det.created_at ? new Date(det.created_at).toLocaleDateString() : ''}
                      {det.confidence_score != null ? ` • ${det.confidence_score}% conf.` : ''}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 sm:p-6 border border-emerald-100 shadow-card">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-5 h-5 text-emerald-600" />
            <h2 className="text-lg font-bold text-forest-900">Recent Activity</h2>
          </div>

          {recentActivity.length === 0 ? (
            <div className="text-sm text-forest-700/70 py-8 text-center">
              Your scans and AI conversations will appear here.
            </div>
          ) : (
            <div className="space-y-3">
              {recentActivity.map((item, idx) => (
                <Link
                  key={`${item.type}-${item.id}-${idx}`}
                  to={
                    item.type === 'scan'
                      ? `/results/${item.id}`
                      : item.mode === 'assistant'
                      ? '/assistant'
                      : '/chatbot'
                  }
                  className="flex items-start gap-3 p-3 rounded-xl bg-cream-50 hover:bg-emerald-50/70 border border-emerald-100/80 transition-colors"
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      item.type === 'scan' ? 'bg-emerald-100 text-emerald-700' : 'bg-sun-100 text-forest-900'
                    }`}
                  >
                    {item.type === 'scan' ? (
                      <ScanLine className="w-4 h-4" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-forest-900 truncate">{item.title}</p>
                    <p className="text-xs text-forest-700/75 truncate">{item.subtitle}</p>
                    <p className="text-[11px] text-forest-700/55 mt-0.5">
                      {item.timestamp ? new Date(item.timestamp).toLocaleString() : ''}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
