import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Download, FileBarChart2, FileText, Printer } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../components/ToastContext';
import { PageSkeleton } from '../components/Skeletons';
import StatusBadge from '../components/StatusBadge';

export default function ReportsPage() {
  const { addToast } = useToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/reports')
      .then((res) => setReports(res.data.reports || []))
      .catch(() => addToast('Could not load reports.', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadCsv = async () => {
    try {
      const response = await api.get('/reports/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'titans_crop_reports.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      addToast('CSV report exported.', 'success');
    } catch {
      addToast('Failed to export CSV report.', 'error');
    }
  };

  const downloadSingleTxt = (r) => {
    const lines = [
      'TITANS - CROP DISEASE DIAGNOSTIC REPORT',
      '========================================',
      `Report ID: #${r.id}`,
      `Date: ${r.created_at ? new Date(r.created_at).toLocaleString() : ''}`,
      `Crop Name: ${r.crop_name}`,
      `Plant Species: ${r.plant_species}`,
      `Health Status: ${r.health_status}`,
      `Disease / Condition: ${r.disease_name}`,
      `Severity: ${r.severity}`,
      `Confidence: ${r.confidence_score ?? 'N/A'}%`,
      '',
      'Summary:',
      r.summary || 'N/A',
      '',
      'Visible Symptoms:',
      ...(r.visible_symptoms?.map((x) => `- ${x}`) || ['None']),
      '',
      'Recommended Treatment:',
      ...(r.treatment?.map((x) => `- ${x}`) || ['None']),
      '',
      'Organic Remedies:',
      ...(r.organic_remedies?.map((x) => `- ${x}`) || ['None']),
      '',
      'Prevention Methods:',
      ...(r.prevention_methods?.map((x) => `- ${x}`) || ['None']),
      '',
      'Fertilizer Suggestions:',
      ...(r.fertilizer_suggestions?.map((x) => `- ${x}`) || ['None']),
      '',
      'Irrigation Suggestions:',
      ...(r.irrigation_suggestions?.map((x) => `- ${x}`) || ['None']),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TITANS_Report_${r.id}_${(r.crop_name || 'crop').replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <PageSkeleton />;

  const healthyCount = reports.filter((r) => r.health_status === 'Healthy').length;
  const diseasedCount = reports.filter((r) => r.health_status === 'Diseased').length;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-forest-900">Diagnostic Reports</h1>
          <p className="text-sm text-forest-700/80 mt-1">
            Export CSV summaries, download detailed agronomic text reports, or print PDF copies.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleDownloadCsv}
            disabled={reports.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Export All (CSV)
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-xs sm:text-sm font-semibold"
          >
            <Printer className="w-4 h-4" />
            Print Summary
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-card">
          <p className="text-xs font-bold uppercase tracking-wider text-forest-700/70">Total Reports</p>
          <p className="text-3xl font-extrabold text-forest-900 mt-1">{reports.length}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-card">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Healthy Diagnoses</p>
          <p className="text-3xl font-extrabold text-emerald-700 mt-1">{healthyCount}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-card">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Diseased Cases</p>
          <p className="text-3xl font-extrabold text-amber-600 mt-1">{diseasedCount}</p>
        </div>
      </div>

      {/* Reports Table */}
      <div className="bg-white rounded-3xl border border-emerald-100 shadow-card overflow-hidden">
        {reports.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <FileBarChart2 className="w-8 h-8 mx-auto text-emerald-500" />
            <p className="font-bold text-forest-900">No diagnostic reports available yet</p>
            <p className="text-xs text-forest-700/75">Run a crop disease detection to generate downloadable reports.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-cream-100 text-forest-800 text-xs uppercase tracking-wider border-b border-emerald-100">
                  <th className="py-3.5 px-4">ID</th>
                  <th className="py-3.5 px-4">Crop</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Disease / Finding</th>
                  <th className="py-3.5 px-4">Severity</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right no-print">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {reports.map((r) => (
                  <tr key={r.id} className="hover:bg-cream-50/70">
                    <td className="py-3.5 px-4 font-mono text-xs text-forest-700">#{r.id}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-forest-900">{r.crop_name}</p>
                      <p className="text-xs italic text-forest-700/70">{r.plant_species}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={r.health_status} />
                    </td>
                    <td className="py-3.5 px-4 text-forest-800">{r.disease_name || '—'}</td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-forest-800">{r.severity}</td>
                    <td className="py-3.5 px-4 text-xs text-forest-700/75">
                      {r.created_at ? new Date(r.created_at).toLocaleDateString() : ''}
                    </td>
                    <td className="py-3.5 px-4 text-right no-print">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/results/${r.id}`}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold"
                        >
                          Open
                        </Link>
                        <button
                          onClick={() => downloadSingleTxt(r)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-forest-900 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <FileText className="w-3 h-3" />
                          TXT
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
}
