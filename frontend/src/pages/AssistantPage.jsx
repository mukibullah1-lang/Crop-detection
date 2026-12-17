import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  MessageSquarePlus,
  ScanLine,
  Send,
  Settings,
  Sparkles,
  Sprout,
  User,
} from 'lucide-react';
import api, { getDetectionImageUrl } from '../services/api';
import { useToast } from '../components/ToastContext';
import StatusBadge from '../components/StatusBadge';
import MessageContent from '../components/MessageContent';

const ASSISTANT_PROMPTS = [
  'Explain this disease report in simple farmer-friendly language.',
  'Give me a 7-day organic + safe treatment schedule for this crop.',
  'What irrigation & fertilizer changes should I make right now?',
  'How can I prevent this disease from spreading to nearby rows?',
];

export default function AssistantPage() {
  const [searchParams] = useSearchParams();
  const initialDetId = searchParams.get('detectionId');
  const { addToast } = useToast();

  const [detections, setDetections] = useState([]);
  const [selectedDetId, setSelectedDetId] = useState(initialDetId ? Number(initialDetId) : null);
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [aiError, setAiError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [detRes, convRes] = await Promise.all([
          api.get('/detections?limit=25'),
          api.get('/chat/conversations?mode=assistant'),
        ]);
        const dets = detRes.data.detections || [];
        const convs = convRes.data.conversations || [];
        setDetections(dets);
        setConversations(convs);

        if (initialDetId) {
          const idNum = Number(initialDetId);
          setSelectedDetId(idNum);
          const match = convs.find((c) => c.detection_id === idNum);
          if (match) setActiveConvId(match.id);
        } else {
          if (dets.length > 0) setSelectedDetId(dets[0].id);
          if (convs.length > 0) setActiveConvId(convs[0].id);
        }
      } catch {
        addToast('Failed to load AI Assistant context.', 'error');
      }
    };
    loadData();
  }, [initialDetId]);

  useEffect(() => {
    if (!activeConvId) {
      setMessages([]);
      return;
    }
    api
      .get(`/chat/conversations/${activeConvId}/messages`)
      .then((res) => setMessages(res.data.messages || []))
      .catch(() => {});
  }, [activeConvId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const selectedDetection = detections.find((d) => d.id === selectedDetId) || null;

  const handleNewAssistantSession = async (detIdOverride) => {
    const targetDetId = detIdOverride ?? selectedDetId;
    try {
      const { data } = await api.post('/chat/conversations', {
        mode: 'assistant',
        detection_id: targetDetId || null,
      });
      setConversations((prev) => [data.conversation, ...prev]);
      setActiveConvId(data.conversation.id);
      setMessages([]);
    } catch {
      addToast('Unable to create assistant session.', 'error');
    }
  };

  const handleSend = async (promptOverride) => {
    const content = (promptOverride ?? input).trim();
    if (!content || sending) return;
    setAiError('');

    let convId = activeConvId;
    if (!convId) {
      try {
        const { data } = await api.post('/chat/conversations', {
          mode: 'assistant',
          detection_id: selectedDetId || null,
        });
        convId = data.conversation.id;
        setConversations((prev) => [data.conversation, ...prev]);
        setActiveConvId(convId);
      } catch {
        addToast('Could not initialize assistant session.', 'error');
        return;
      }
    }

    const tempMsg = { id: `temp-${Date.now()}`, role: 'user', content };
    setMessages((prev) => [...prev, tempMsg]);
    if (!promptOverride) setInput('');
    setSending(true);

    try {
      const { data } = await api.post(`/chat/conversations/${convId}/messages`, {
        content,
        detection_id: selectedDetId || null,
      });
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempMsg.id),
        data.user_message,
        data.assistant_message,
      ]);
    } catch (err) {
      const msg = err.response?.data?.error || 'AI Assistant could not respond.';
      setAiError(msg);
      addToast(msg, 'error');
      setMessages((prev) => prev.filter((m) => m.id !== tempMsg.id));
    } finally {
      setSending(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-forest-900">Agronomy AI Assistant</h1>
          <p className="text-sm text-forest-700/80">
            Context-aware crop advisor that explains your disease reports, treatment steps, and follow-up care.
          </p>
        </div>
        <button
          onClick={() => handleNewAssistantSession()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-forest-900 hover:bg-emerald-700 text-white text-xs font-bold self-start"
        >
          <MessageSquarePlus className="w-4 h-4 text-sun-200" />
          New Advisory Session
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[560px]">
        {/* Left Context Selector */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-5 border border-emerald-100 shadow-card space-y-4 flex flex-col">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
              Active Crop Scan Context
            </label>
            <select
              value={selectedDetId || ''}
              onChange={(e) => setSelectedDetId(e.target.value ? Number(e.target.value) : null)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none"
            >
              <option value="">General Agronomy (No specific scan)</option>
              {detections.map((d) => (
                <option key={d.id} value={d.id}>
                  #{d.id} • {d.crop_name} ({d.health_status})
                </option>
              ))}
            </select>
          </div>

          {selectedDetection ? (
            <div className="p-3.5 rounded-2xl bg-cream-50 border border-emerald-100 space-y-3">
              <img
                src={getDetectionImageUrl(selectedDetection.id)}
                alt={selectedDetection.crop_name}
                className="w-full h-36 object-cover rounded-xl bg-forest-950"
              />
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-forest-900 text-sm">{selectedDetection.crop_name}</p>
                <StatusBadge status={selectedDetection.health_status} />
              </div>
              <p className="text-xs text-forest-800">
                <strong>Condition:</strong> {selectedDetection.disease_name || 'Healthy'}
              </p>
              <p className="text-xs text-forest-700/80 line-clamp-3">{selectedDetection.summary}</p>
              <Link
                to={`/results/${selectedDetection.id}`}
                className="inline-block text-xs font-bold text-emerald-700 hover:underline"
              >
                Open Full Diagnostic Report →
              </Link>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-cream-50 border border-emerald-100 text-center space-y-2">
              <Sprout className="w-7 h-7 mx-auto text-emerald-600" />
              <p className="text-xs text-forest-700/80">
                Upload a crop photo so the AI Assistant can tailor treatment guidance directly to your scan.
              </p>
              <Link
                to="/detect"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
              >
                <ScanLine className="w-3.5 h-3.5" />
                Scan Crop
              </Link>
            </div>
          )}

          {conversations.length > 0 && (
            <div className="pt-2 border-t border-emerald-100 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-forest-700/70">
                Previous Sessions
              </p>
              <div className="max-h-40 overflow-y-auto space-y-1">
                {conversations.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setActiveConvId(c.id);
                      if (c.detection_id) setSelectedDetId(c.detection_id);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs truncate transition-colors ${
                      activeConvId === c.id
                        ? 'bg-emerald-600 text-white font-semibold'
                        : 'bg-cream-50 hover:bg-emerald-50 text-forest-800'
                    }`}
                  >
                    {c.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Conversation Panel */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-emerald-100 shadow-card flex flex-col overflow-hidden h-[580px]">
          {aiError && (
            <div className="m-4 mb-0 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center justify-between gap-2">
              <span>{aiError}</span>
              <Link
                to="/settings"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-700 text-white font-semibold"
              >
                <Settings className="w-3 h-3" />
                Settings
              </Link>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-cream-50/40">
            {messages.length === 0 ? (
              <div className="py-8 text-center max-w-lg mx-auto space-y-4">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-sun-200 text-forest-900 flex items-center justify-center">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-extrabold text-forest-900">
                  Follow-up Agronomy Guidance
                </h2>
                <p className="text-xs sm:text-sm text-forest-700/80">
                  Ask questions about your selected crop diagnosis, treatment dosages, organic alternatives, or seasonal irrigation.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                  {ASSISTANT_PROMPTS.map((p) => (
                    <button
                      key={p}
                      onClick={() => handleSend(p)}
                      className="p-3 rounded-2xl bg-white hover:bg-emerald-50 border border-emerald-100 text-xs font-medium text-forest-800 transition-colors"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => {
                const isUser = m.role === 'user';
                return (
                  <div key={m.id} className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
                    {!isUser && (
                      <div className="w-8 h-8 rounded-xl bg-forest-900 text-sun-200 flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4" />
                      </div>
                    )}
                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                        isUser
                          ? 'bg-emerald-600 text-white rounded-tr-sm'
                          : 'bg-white border border-emerald-100 text-forest-900 rounded-tl-sm'
                      }`}
                    >
                      <MessageContent content={m.content} />
                    </div>
                    {isUser && (
                      <div className="w-8 h-8 rounded-xl bg-sun-200 text-forest-900 flex items-center justify-center shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                );
              })
            )}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-forest-700/70 pl-11">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                Reviewing your crop scan &amp; preparing guidance...
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="p-4 bg-white border-t border-emerald-100 flex items-end gap-2.5">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Ask a follow-up about treatment, dosage, or soil care..."
              className="flex-1 px-4 py-3 rounded-2xl bg-cream-50 border border-emerald-200 focus:border-emerald-600 outline-none text-sm resize-none"
            />
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || sending}
              className="p-3.5 rounded-2xl bg-forest-900 hover:bg-emerald-600 text-white disabled:opacity-40"
            >
              <Send className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
