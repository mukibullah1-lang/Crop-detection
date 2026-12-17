import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Droplets,
  FlaskConical,
  HelpCircle,
  Leaf,
  Printer,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Sprout,
  Star,
  Stethoscope,
} from 'lucide-react';
import emptyScansImg from '../assets/images/empty-scans.jpg';
import api, { getDetectionImageUrl } from '../services/api';
import { useToast } from '../components/ToastContext';
import { PageSkeleton } from '../components/Skeletons';
import StatusBadge from '../components/StatusBadge';

function ListSection({ title, items, icon: Icon, accent = 'text-emerald-700 bg-emerald-50 border-emerald-200' }) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-card space-y-3">
      <div className="flex items-center gap-2.5">
        <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${accent}`}>
          <Icon className="w-4.5 h-4.5" />
        </div>
        <h3 className="font-bold text-forest-900 text-base">{title}</h3>
      </div>
      {items && items.length > 0 ? (
        <ul className="space-y-2 text-sm text-forest-800">
          {items.map((item, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
              <span className="leading-relaxed">{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-forest-700/65 italic">No specific items reported for this scan.</p>
      )}
    </div>
  );
}

export default function ResultPage() {
  const { id } = useParams();
  const { addToast } = useToast();

  const [detection, setDetection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const [rating, setRating] = useState(5);
  const [isAccurate, setIsAccurate] = useState(true);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    const load = async () => {
      try {
        if (id) {
          const { data } = await api.get(`/detections/${id}`);
          if (mounted) {
            setDetection(data.detection);
            setNotes(data.detection.user_notes || '');
          }
        } else {
          const { data } = await api.get('/detections?limit=1');
          const latest = data.detections?.[0] || null;
          if (mounted) {
            setDetection(latest);
            setNotes(latest?.user_notes || '');
          }
        }
      } catch {
        if (mounted) setDetection(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [id]);

  const handleSaveNotes = async () => {
    if (!detection) return;
    setSavingNotes(true);
    try {
      const { data } = await api.patch(`/detections/${detection.id}`, { user_notes: notes });
      setDetection(data.detection);
      addToast('Field notes saved.', 'success');
    } catch {
      addToast('Could not save notes.', 'error');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleFeedback = async (e) => {
    e.preventDefault();
    if (!detection) return;
    try {
      await api.post(`/detections/${detection.id}/feedback`, {
        rating,
        is_accurate: isAccurate,
        comment: feedbackComment,
      });
      setFeedbackSent(true);
      addToast('Thank you for rating this diagnosis!', 'success');
    } catch {
      addToast('Unable to submit feedback.', 'error');
    }
  };

  if (loading) return <PageSkeleton />;

  if (!detection) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-3xl p-8 border border-emerald-100 shadow-card text-center space-y-4">
        <img src={emptyScansImg} alt="No results yet" className="w-36 h-36 mx-auto rounded-2xl object-cover" />
        <h1 className="text-2xl font-extrabold text-forest-900">No Disease Analysis Yet</h1>
        <p className="text-sm text-forest-700/80">
          Upload a crop image first to generate a full Vision AI pathology and agronomy report.
        </p>
        <Link
          to="/detect"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700"
        >
          <ScanLine className="w-4 h-4" />
          Go to Crop Detection
        </Link>
      </div>
    );
  }

  const isUncertain =
    detection.health_status === 'Uncertain' ||
    Boolean(detection.uncertainty_note) ||
    (detection.confidence_score !== null && detection.confidence_score < 70);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-6xl mx-auto space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Link
          to="/history"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-800 hover:text-emerald-700"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to History
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to={`/assistant?detectionId=${detection.id}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sun-200 hover:bg-sun-300 text-forest-900 text-xs sm:text-sm font-bold transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            Ask AI Assistant About Report
          </Link>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-xs sm:text-sm font-semibold"
          >
            <Printer className="w-4 h-4" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Non-Plant or Uncertainty Banners */}
      {!detection.is_plant && (
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-100 border border-slate-300 text-slate-900 flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-bold text-base">This image does not appear to be a plant or crop</h2>
            <p className="text-sm text-slate-700 mt-1">
              {detection.summary ||
                'TITANS Vision AI detected that the uploaded image is not agricultural foliage, fruit, or plant tissue. Please upload a clear close-up of a crop leaf, stem, or fruit.'}
            </p>
          </div>
        </div>
      )}

      {detection.is_plant && isUncertain && (
        <div className="p-4 sm:p-5 rounded-2xl bg-sun-100 border border-sun-300 text-forest-900 flex items-start gap-3">
          <HelpCircle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-bold text-base">Diagnostic Uncertainty Detected</h2>
            <p className="text-sm text-forest-800 mt-1">
              {detection.uncertainty_note ||
                'Visual symptoms are partially ambiguous or image clarity is limited. Consider uploading a sharper daylight close-up or consulting an agronomist before applying strong treatments.'}
            </p>
          </div>
        </div>
      )}

      {/* Hero Summary Card */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-emerald-100 shadow-card grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5">
          <div className="rounded-2xl overflow-hidden bg-forest-950 border border-emerald-200 aspect-[4/3]">
            <img
              src={getDetectionImageUrl(detection.id)}
              alt={detection.crop_name}
              className="w-full h-full object-contain"
            />
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge status={detection.health_status} />
            {detection.severity && detection.severity !== 'None' && (
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-cream-200 text-forest-900">
                Severity: {detection.severity}
              </span>
            )}
            {detection.ai_model && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                Model: {detection.ai_provider} / {detection.ai_model}
              </span>
            )}
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-forest-900">
              {detection.crop_name}
            </h1>
            <p className="text-sm italic text-forest-700/80 mt-0.5">
              Species: {detection.plant_species || 'Unknown'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-cream-100 border border-emerald-100">
            <p className="text-xs font-bold uppercase tracking-wider text-forest-700/70">
              Identified Condition / Disease
            </p>
            <p className="text-lg font-extrabold text-forest-900 mt-0.5">
              {detection.disease_name || 'None'}
            </p>
            {detection.confidence_score !== null && (
              <div className="mt-3 space-y-1">
                <div className="flex justify-between text-xs font-semibold text-forest-800">
                  <span>Visual Confidence</span>
                  <span>{detection.confidence_score}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white overflow-hidden border border-emerald-100">
                  <div
                    className={`h-full rounded-full ${
                      detection.confidence_score >= 75
                        ? 'bg-emerald-500'
                        : detection.confidence_score >= 50
                        ? 'bg-amber-400'
                        : 'bg-red-500'
                    }`}
                    style={{ width: `${detection.confidence_score}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {detection.summary && (
            <p className="text-sm text-forest-800 leading-relaxed">{detection.summary}</p>
          )}
        </div>
      </div>

      {/* Structured Agronomy & Pathology Sections */}
      {detection.is_plant && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <ListSection
            title="Visible Symptoms"
            items={detection.visible_symptoms}
            icon={Stethoscope}
            accent="text-amber-700 bg-amber-50 border-amber-200"
          />
          <ListSection
            title="Possible Causes"
            items={detection.possible_causes}
            icon={AlertTriangle}
            accent="text-red-700 bg-red-50 border-red-200"
          />
          <ListSection
            title="Recommended Treatment"
            items={detection.treatment}
            icon={FlaskConical}
            accent="text-emerald-700 bg-emerald-50 border-emerald-200"
          />
          <ListSection
            title="Organic Remedies"
            items={detection.organic_remedies}
            icon={Leaf}
            accent="text-forest-800 bg-emerald-100/60 border-emerald-300"
          />
          <ListSection
            title="Prevention Methods"
            items={detection.prevention_methods}
            icon={ShieldCheck}
            accent="text-emerald-700 bg-emerald-50 border-emerald-200"
          />
          <ListSection
            title="Fertilizer Suggestions"
            items={detection.fertilizer_suggestions}
            icon={Sprout}
            accent="text-forest-800 bg-sun-100 border-sun-300"
          />
          <div className="md:col-span-2">
            <ListSection
              title="Irrigation Suggestions"
              items={detection.irrigation_suggestions}
              icon={Droplets}
              accent="text-sky-700 bg-sky-50 border-sky-200"
            />
          </div>
        </div>
      )}

      {/* Field Notes & Feedback */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 no-print">
        <div className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-card space-y-3">
          <h3 className="font-bold text-forest-900">Your Field Notes</h3>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Record spray dates, plot number, or follow-up observations..."
            className="w-full p-3 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none focus:border-emerald-600"
          />
          <button
            onClick={handleSaveNotes}
            disabled={savingNotes}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
          >
            {savingNotes ? 'Saving...' : 'Save Field Notes'}
          </button>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-card space-y-3">
          <h3 className="font-bold text-forest-900">Diagnosis Feedback</h3>
          {feedbackSent ? (
            <div className="flex items-center gap-2 text-sm text-emerald-700 font-semibold py-4">
              <CheckCircle2 className="w-5 h-5" />
              Thank you! Your feedback is saved in MySQL.
            </div>
          ) : (
            <form onSubmit={handleFeedback} className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="p-1"
                      aria-label={`Rate ${n} stars`}
                    >
                      <Star
                        className={`w-5 h-5 ${n <= rating ? 'text-sun-400 fill-sun-400' : 'text-slate-300'}`}
                      />
                    </button>
                  ))}
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-forest-800">
                  <input
                    type="checkbox"
                    checked={isAccurate}
                    onChange={(e) => setIsAccurate(e.target.checked)}
                    className="rounded text-emerald-600"
                  />
                  Diagnosis was helpful/accurate
                </label>
              </div>
              <input
                type="text"
                value={feedbackComment}
                onChange={(e) => setFeedbackComment(e.target.value)}
                placeholder="Optional feedback comment..."
                className="w-full px-3.5 py-2 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-xs font-bold"
              >
                Submit Feedback
              </button>
            </form>
          )}
        </div>
      </div>
    </motion.div>
  );
}
