import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ExternalLink, ScanLine, Search, Sparkles, Trash2 } from 'lucide-react';
import emptyScansImg from '../assets/images/empty-scans.jpg';
import api, { getDetectionImageUrl } from '../services/api';
import { useToast } from '../components/ToastContext';
import { PageSkeleton } from '../components/Skeletons';
import StatusBadge from '../components/StatusBadge';

const STATUS_FILTERS = ['All', 'Healthy', 'Diseased', 'Uncertain', 'Not a Plant'];

export default function HistoryPage() {
  const { addToast } = useToast();
  const [detections, setDetections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('All');
  const [search, setSearch] = useState('');

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/detections', { params: { status, search } });
      setDetections(data.detections || []);
    } catch {
      addToast('Could not fetch detection history.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [status, search]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this scan permanently?')) return;
    try {
      await api.delete(`/detections/${id}`);
      setDetections((prev) => prev.filter((d) => d.id !== id));
      addToast('Scan deleted.', 'info');
    } catch {
      addToast('Unable to delete scan.', 'error');
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-forest-900">Detection History</h1>
          <p className="text-sm text-forest-700/80 mt-1">
            Review, search, and manage all your previous Vision AI crop scans.
          </p>
        </div>
        <Link
          to="/detect"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold self-start"
        >
          <ScanLine className="w-4 h-4" />
          New Crop Scan
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-emerald-100 shadow-card">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setStatus(f)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                status === f
                  ? 'bg-forest-900 text-white border-forest-900'
                  : 'bg-cream-50 text-forest-800 border-emerald-200 hover:border-emerald-400'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by crop or disease..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-cream-50 border border-emerald-200 focus:border-emerald-600 outline-none text-sm"
          />
        </div>
      </div>

      {loading ? (
        <PageSkeleton />
      ) : detections.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-emerald-100 shadow-card text-center space-y-4">
          <img src={emptyScansImg} alt="Empty history" className="w-32 h-32 mx-auto rounded-2xl object-cover" />
          <h2 className="text-xl font-bold text-forest-900">No Matching Scans Found</h2>
          <p className="text-sm text-forest-700/80 max-w-md mx-auto">
            Upload a crop leaf or fruit photo to begin building your personal farm health history.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {detections.map((det) => (
            <div
              key={det.id}
              className="bg-white rounded-2xl overflow-hidden border border-emerald-100 shadow-card flex flex-col justify-between"
            >
              <div>
                <div className="h-44 bg-forest-950 relative">
                  <img
                    src={getDetectionImageUrl(det.id)}
                    alt={det.crop_name}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 right-3">
                    <StatusBadge status={det.health_status} />
                  </div>
                </div>
                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-extrabold text-forest-900 text-base">{det.crop_name}</h3>
                      <p className="text-xs italic text-forest-700/70">{det.plant_species}</p>
                    </div>
                    {det.confidence_score !== null && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700">
                        {det.confidence_score}%
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-forest-800">
                    {det.disease_name || 'No disease identified'}
                  </p>
                  <p className="text-xs text-forest-700/75 line-clamp-2">{det.summary}</p>
                  <p className="text-[11px] text-forest-700/55">
                    {det.created_at ? new Date(det.created_at).toLocaleString() : ''}
                  </p>
                </div>
              </div>

              <div className="px-4 py-3 bg-cream-50 border-t border-emerald-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Link
                    to={`/results/${det.id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-forest-900 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Report
                  </Link>
                  <Link
                    to={`/assistant?detectionId=${det.id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sun-100 hover:bg-sun-200 text-forest-900 text-xs font-semibold"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Ask AI
                  </Link>
                </div>
                <button
                  onClick={() => handleDelete(det.id)}
                  className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                  aria-label="Delete scan"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
