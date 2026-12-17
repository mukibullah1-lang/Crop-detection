import React, { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  ScanLine,
  Settings,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../components/ToastContext';

const CROP_OPTIONS = [
  'Auto-detect (Recommended)',
  'Tomato',
  'Potato',
  'Rice',
  'Wheat',
  'Maize',
  'Banana',
  'Mango',
  'Coconut',
  'Sugarcane',
  'Cotton',
  'Groundnut',
  'Chilli',
  'Brinjal',
  'Onion',
  'Turmeric',
  'Ginger',
  'Fruits',
  'Vegetables',
  'Flowers',
  'Medicinal plants',
  'Other unidentified crops',
];

const ACCEPTED_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

async function compressImageIfNeeded(file) {
  if (file.size <= 1.5 * 1024 * 1024) return file;
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return resolve(file);
          resolve(new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' }));
        },
        'image/jpeg',
        0.86
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

const PROGRESS_STEPS = [
  'Optimizing & validating crop image...',
  'Uploading image securely to TITANS server...',
  'Inspecting visual symptoms with Vision AI...',
  'Generating treatment, organic & irrigation plan...',
];

export default function DetectPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const inputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [cropHint, setCropHint] = useState('Auto-detect (Recommended)');
  const [customCropHint, setCustomCropHint] = useState('');
  const [userNotes, setUserNotes] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [progressStage, setProgressStage] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFile = useCallback(
    (file) => {
      setErrorMsg('');
      if (!file) return;
      const extOk = /\.(jpe?g|png|webp)$/i.test(file.name);
      if (!ACCEPTED_MIME.includes(file.type) && !extOk) {
        setErrorMsg('Unsupported file format. Please select a JPG, JPEG, PNG, or WEBP image.');
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        setErrorMsg('Image exceeds 15 MB limit. Please choose a smaller file.');
        return;
      }
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    },
    [previewUrl]
  );

  const handleRemove = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    setErrorMsg('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    handleFile(file);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setErrorMsg('');
    setAnalyzing(true);
    setProgressStage(0);
    setProgressPct(15);

    const timer = setInterval(() => {
      setProgressStage((prev) => (prev < 3 ? prev + 1 : prev));
      setProgressPct((prev) => (prev < 88 ? prev + 12 : prev));
    }, 1100);

    try {
      const preparedFile = await compressImageIfNeeded(selectedFile);
      setProgressStage(1);
      setProgressPct(38);

      const formData = new FormData();
      formData.append('image', preparedFile);
      const effectiveHint =
        cropHint === 'Other unidentified crops'
          ? customCropHint.trim() || 'Other / Unidentified crop'
          : cropHint === 'Auto-detect (Recommended)'
          ? ''
          : cropHint;
      if (effectiveHint) formData.append('crop_hint', effectiveHint);
      if (userNotes.trim()) formData.append('user_notes', userNotes.trim());

      const { data } = await api.post('/detections/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      clearInterval(timer);
      setProgressStage(3);
      setProgressPct(100);
      addToast('Crop analysis complete!', 'success');
      navigate(`/results/${data.detection.id}`);
    } catch (err) {
      clearInterval(timer);
      const msg = err.response?.data?.error || 'Analysis failed. Please check your AI API configuration.';
      setErrorMsg(msg);
      addToast(msg, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-forest-900 tracking-tight">
            Crop Disease Detection
          </h1>
          <p className="text-sm text-forest-700/80 mt-1">
            Upload any real plant, leaf, fruit, or stem image for live Vision AI pathology diagnosis.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold self-start">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
          JPG, JPEG, PNG, WEBP supported
        </span>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Unable to Complete Vision Analysis</p>
              <p className="text-xs sm:text-sm mt-0.5">{errorMsg}</p>
            </div>
          </div>
          <Link
            to="/settings"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold shrink-0"
          >
            <Settings className="w-3.5 h-3.5" />
            Check AI Settings
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upload Dropzone & Preview */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-5 sm:p-6 border border-emerald-100 shadow-card space-y-5">
          {!previewUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 sm:p-12 text-center transition-all ${
                dragActive
                  ? 'border-emerald-500 bg-emerald-50/80 scale-[1.01]'
                  : 'border-emerald-200 bg-cream-50 hover:border-emerald-400 hover:bg-emerald-50/40'
              }`}
            >
              <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4 shadow-sm">
                <UploadCloud className="w-8 h-8" />
              </div>
              <h2 className="text-lg font-bold text-forest-900">Drag &amp; drop your crop image here</h2>
              <p className="text-sm text-forest-700/75 mt-1 max-w-sm mx-auto">
                Or click to browse from your device. Capture close-up photos in bright natural light for best accuracy.
              </p>
              <button
                type="button"
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-forest-900 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
              >
                <ImagePlus className="w-4 h-4 text-sun-200" />
                Browse Image
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative rounded-2xl overflow-hidden bg-forest-950 border border-emerald-200">
                <img
                  src={previewUrl}
                  alt="Crop preview"
                  className="w-full max-h-[380px] object-contain mx-auto"
                />
                {!analyzing && (
                  <button
                    type="button"
                    onClick={handleRemove}
                    className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600/90 hover:bg-red-700 text-white text-xs font-semibold shadow-md backdrop-blur-sm"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove Image
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-cream-100 border border-emerald-100 text-xs text-forest-800">
                <span className="font-semibold truncate max-w-[260px]">{selectedFile?.name}</span>
                <span>{((selectedFile?.size || 0) / (1024 * 1024)).toFixed(2)} MB</span>
              </div>
            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={(e) => handleFile(e.target.files?.[0])}
            className="hidden"
          />

          {/* Analysis Progress Indicator */}
          <AnimatePresence>
            {analyzing && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="p-4 rounded-2xl bg-forest-900 text-white space-y-3"
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="flex items-center gap-2 text-sun-200">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {PROGRESS_STEPS[progressStage]}
                  </span>
                  <span>{progressPct}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-forest-700 overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-emerald-400 to-sun-300"
                    animate={{ width: `${progressPct}%` }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Options & Supported Crops */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-emerald-100 shadow-card space-y-4">
            <h2 className="text-base font-bold text-forest-900">Crop Details (Optional)</h2>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-700 mb-1.5">
                Crop Category / Hint
              </label>
              <select
                value={cropHint}
                onChange={(e) => setCropHint(e.target.value)}
                disabled={analyzing}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 focus:border-emerald-600 outline-none text-sm text-forest-900"
              >
                {CROP_OPTIONS.map((crop) => (
                  <option key={crop} value={crop}>
                    {crop}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-forest-700/70 mt-1.5">
                Works universally across any plant or crop—even varieties outside this list.
              </p>
            </div>

            {cropHint === 'Other unidentified crops' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-forest-700 mb-1.5">
                  Describe Plant (if known)
                </label>
                <input
                  type="text"
                  value={customCropHint}
                  onChange={(e) => setCustomCropHint(e.target.value)}
                  placeholder="e.g., Papaya, Cardamom, Hibiscus"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-700 mb-1.5">
                Observed Field Notes
              </label>
              <textarea
                rows={3}
                value={userNotes}
                onChange={(e) => setUserNotes(e.target.value)}
                disabled={analyzing}
                placeholder="e.g., Yellowing started on lower leaves after 3 days of rain..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 focus:border-emerald-600 outline-none text-sm resize-none"
              />
            </div>

            <button
              type="button"
              disabled={!selectedFile || analyzing}
              onClick={handleAnalyze}
              className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-forest-800 to-emerald-600 hover:from-forest-900 hover:to-emerald-700 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4.5 h-4.5 animate-spin" />
                  <span>Analyzing Image...</span>
                </>
              ) : (
                <>
                  <ScanLine className="w-4.5 h-4.5 text-sun-200" />
                  <span>Analyze Image with Vision AI</span>
                </>
              )}
            </button>
          </div>

          {/* Supported Crops Quick Tags */}
          <div className="bg-cream-50 rounded-3xl p-5 border border-emerald-100">
            <div className="flex items-center gap-2 mb-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-forest-800">
                Supported Crop Ecosystem
              </h3>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CROP_OPTIONS.slice(1).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCropHint(c)}
                  className={`text-[11px] px-2.5 py-1 rounded-full border transition-colors ${
                    cropHint === c
                      ? 'bg-emerald-600 text-white border-emerald-600 font-semibold'
                      : 'bg-white text-forest-800 border-emerald-200 hover:border-emerald-400'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
