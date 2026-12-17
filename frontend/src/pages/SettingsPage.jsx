import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Cpu, RefreshCw, RotateCcw, Save, Shield } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../components/ToastContext';
import { PageSkeleton } from '../components/Skeletons';

export default function SettingsPage() {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const [inspectionResult, setInspectionResult] = useState(null);

  const [prefs, setPrefs] = useState({
    measurement_units: 'metric',
    email_alerts: true,
    disease_severity_alerts: true,
    auto_compress_images: true,
    default_region: '',
  });

  const [aiStatus, setAiStatus] = useState({});
  const [aiForm, setAiForm] = useState({
    ai_provider: 'grok',
    ai_api_key: '',
    ai_base_url: '',
    ai_chat_model: '',
    ai_vision_model: '',
    vision_provider: '',
    vision_api_key: '',
    vision_base_url: '',
    vision_model: '',
  });

  const loadSettings = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/settings');
      setPrefs(data.preferences);
      setAiStatus(data.ai_config);
      setAiForm((prev) => ({
        ...prev,
        ai_provider: data.ai_config.ai_provider || 'grok',
        ai_base_url: data.ai_config.ai_base_url || '',
        ai_chat_model: data.ai_config.ai_chat_model || '',
        ai_vision_model: data.ai_config.ai_vision_model || '',
        vision_provider:
          data.ai_config.vision_provider !== data.ai_config.ai_provider
            ? data.ai_config.vision_provider
            : '',
        vision_base_url:
          data.ai_config.vision_provider !== data.ai_config.ai_provider
            ? data.ai_config.vision_base_url
            : '',
        vision_model:
          data.ai_config.vision_provider !== data.ai_config.ai_provider
            ? data.ai_config.vision_model
            : '',
      }));
    } catch {
      addToast('Could not load settings.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/settings', {
        preferences: prefs,
        ai_config: aiForm,
      });
      addToast('Settings saved securely on server.', 'success');
      setAiForm((prev) => ({ ...prev, ai_api_key: '', vision_api_key: '' }));
      await loadSettings();
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetAiOverrides = async () => {
    try {
      await api.put('/settings', { ai_config: { clear_custom_keys: true } });
      addToast('Reverted to backend .env AI configuration.', 'info');
      setInspectionResult(null);
      await loadSettings();
    } catch {
      addToast('Unable to reset overrides.', 'error');
    }
  };

  const handleInspectAi = async () => {
    setInspecting(true);
    try {
      const { data } = await api.post('/settings/inspect-ai');
      setInspectionResult(data);
    } catch {
      addToast('Failed to inspect AI provider capabilities.', 'error');
    } finally {
      setInspecting(false);
    }
  };

  if (loading) return <PageSkeleton />;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-forest-900">Settings</h1>
        <p className="text-sm text-forest-700/80 mt-1">
          Configure farm preferences and inspect or customize backend AI provider capabilities.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* General Farm Preferences */}
        <div className="bg-white rounded-3xl p-6 border border-emerald-100 shadow-card space-y-4">
          <h2 className="font-bold text-lg text-forest-900">Farm &amp; App Preferences</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
                Measurement Units
              </label>
              <select
                value={prefs.measurement_units}
                onChange={(e) => setPrefs({ ...prefs, measurement_units: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none"
              >
                <option value="metric">Metric (Hectares, kg, °C, mm)</option>
                <option value="imperial">Imperial (Acres, lbs, °F, in)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
                Default Growing Region
              </label>
              <input
                type="text"
                value={prefs.default_region}
                onChange={(e) => setPrefs({ ...prefs, default_region: e.target.value })}
                placeholder="e.g., Deccan Plateau / Indo-Gangetic Plain"
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            {[
              ['auto_compress_images', 'Automatically compress large crop photos (>1.5 MB) before upload'],
              ['disease_severity_alerts', 'Highlight high-severity fungal/bacterial alerts prominently'],
              ['email_alerts', 'Enable seasonal crop advisory digests'],
            ].map(([field, label]) => (
              <label key={field} className="flex items-center gap-3 text-sm text-forest-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(prefs[field])}
                  onChange={(e) => setPrefs({ ...prefs, [field]: e.target.checked })}
                  className="w-4 h-4 rounded text-emerald-600"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* AI Capabilities & Key Management */}
        <div className="bg-white rounded-3xl p-6 border border-emerald-100 shadow-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-lg text-forest-900 flex items-center gap-2">
                <Cpu className="w-5 h-5 text-emerald-600" />
                AI Provider &amp; Vision Model Capabilities
              </h2>
              <p className="text-xs text-forest-700/75 mt-0.5">
                API keys are stored securely on the Flask backend only—never exposed in browser JS bundles.
              </p>
            </div>
            <button
              type="button"
              onClick={handleInspectAi}
              disabled={inspecting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-forest-900 hover:bg-emerald-700 text-white text-xs font-bold self-start"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${inspecting ? 'animate-spin' : ''}`} />
              {inspecting ? 'Inspecting...' : 'Inspect Available Models'}
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-cream-100 border border-emerald-100 text-xs space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-forest-900">
              <Shield className="w-4 h-4 text-emerald-600" />
              Active Backend Configuration
            </div>
            <p>
              <strong>Primary Provider:</strong> {aiStatus.ai_provider} ({aiStatus.ai_base_url})
            </p>
            <p>
              <strong>Configured API Key:</strong>{' '}
              {aiStatus.has_ai_api_key ? (
                <code className="px-1.5 py-0.5 rounded bg-white border border-emerald-200">
                  {aiStatus.ai_api_key_masked}
                </code>
              ) : (
                <span className="text-red-700 font-semibold">Not set</span>
              )}
            </p>
            {aiStatus.has_vision_api_key && (
              <p>
                <strong>Separate Vision Override:</strong> {aiStatus.vision_provider} (
                <code>{aiStatus.vision_api_key_masked}</code>)
              </p>
            )}
          </div>

          {inspectionResult && (
            <div className="space-y-3">
              {[
                ['Primary (Chat / Vision) Provider Check', inspectionResult.chat_capabilities],
                ['Dedicated Vision Provider Check', inspectionResult.vision_capabilities],
              ].map(([title, cap]) => (
                <div
                  key={title}
                  className={`p-4 rounded-2xl border text-xs space-y-1.5 ${
                    cap?.ok
                      ? 'bg-emerald-50 border-emerald-200 text-forest-900'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    {cap?.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-red-600" />
                    )}
                    <span>{title}: {cap?.provider}</span>
                  </div>
                  {cap?.ok ? (
                    <>
                      <p>
                        <strong>Chat models:</strong> {cap.chat_models?.join(', ') || 'None'}
                      </p>
                      <p>
                        <strong>Vision-capable models:</strong>{' '}
                        {cap.vision_models?.length ? cap.vision_models.join(', ') : 'None detected'}
                      </p>
                    </>
                  ) : (
                    <p>
                      <strong>Error:</strong> {cap?.error}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Optional Custom Override Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-emerald-100">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
                Primary AI Provider (Chatbot)
              </label>
              <select
                value={aiForm.ai_provider}
                onChange={(e) => setAiForm({ ...aiForm, ai_provider: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none"
              >
                <option value="grok">Grok (xAI — api.x.ai)</option>
                <option value="openai">OpenAI (api.openai.com)</option>
                <option value="gemini">Google Gemini</option>
                <option value="groq">Groq (api.groq.com)</option>
                <option value="openrouter">OpenRouter</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
                Override Primary API Key (Optional)
              </label>
              <input
                type="password"
                value={aiForm.ai_api_key}
                onChange={(e) => setAiForm({ ...aiForm, ai_api_key: e.target.value })}
                placeholder="Leave blank to keep current key"
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
                Separate Vision Provider (Fallback if needed)
              </label>
              <select
                value={aiForm.vision_provider}
                onChange={(e) => setAiForm({ ...aiForm, vision_provider: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none"
              >
                <option value="">Use Primary Provider Vision Models</option>
                <option value="grok">Grok Vision (xAI)</option>
                <option value="gemini">Google Gemini Vision</option>
                <option value="openai">OpenAI GPT-4o Vision</option>
                <option value="groq">Groq Llama Vision</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
                Separate Vision API Key (Optional)
              </label>
              <input
                type="password"
                value={aiForm.vision_api_key}
                onChange={(e) => setAiForm({ ...aiForm, vision_api_key: e.target.value })}
                placeholder="Only needed if using separate vision provider"
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>

            {aiStatus.using_custom_override && (
              <button
                type="button"
                onClick={handleResetAiOverrides}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-forest-900 text-xs font-bold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset to .env Defaults
              </button>
            )}
          </div>
        </div>
      </form>
    </motion.div>
  );
}
