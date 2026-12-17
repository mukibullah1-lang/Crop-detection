import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bot,
  Eraser,
  Menu,
  MessageSquarePlus,
  Send,
  Settings,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../components/ToastContext';
import MessageContent from '../components/MessageContent';

const SUGGESTED_QUESTIONS = [
  'How do I prevent Early Blight in tomato plants organically?',
  'Explain NPK fertilizer ratios for paddy rice at tillering stage.',
  'Write a Python function to calculate drip irrigation volume per acre.',
  'Solve: What is the derivative of f(x) = 3x^3 - 5x + 12?',
  'How do soil pH levels affect nutrient absorption in crops?',
  'Explain how neural networks classify plant leaf diseases.',
];

export default function ChatbotPage() {
  const { addToast } = useToast();
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [aiError, setAiError] = useState('');
  const endRef = useRef(null);

  const loadConversations = async (selectFirst = true) => {
    try {
      const { data } = await api.get('/chat/conversations?mode=general');
      const list = data.conversations || [];
      setConversations(list);
      if (selectFirst && list.length > 0 && !activeId) {
        setActiveId(list[0].id);
      }
    } catch {
      addToast('Failed to load chat history.', 'error');
    }
  };

  useEffect(() => {
    loadConversations(true);
  }, []);

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    setLoadingMsgs(true);
    api
      .get(`/chat/conversations/${activeId}/messages`)
      .then((res) => setMessages(res.data.messages || []))
      .catch(() => addToast('Could not load conversation messages.', 'error'))
      .finally(() => setLoadingMsgs(false));
  }, [activeId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleNewChat = async () => {
    setAiError('');
    try {
      const { data } = await api.post('/chat/conversations', {
        mode: 'general',
        title: 'New TITANS AI Chat',
      });
      setConversations((prev) => [data.conversation, ...prev]);
      setActiveId(data.conversation.id);
      setMessages([]);
      setHistoryOpen(false);
    } catch {
      addToast('Could not create new chat.', 'error');
    }
  };

  const handleClearConversation = async () => {
    if (!activeId) return;
    try {
      await api.delete(`/chat/conversations/${activeId}/messages`);
      setMessages([]);
      addToast('Conversation cleared.', 'info');
    } catch {
      addToast('Unable to clear conversation.', 'error');
    }
  };

  const handleDeleteConversation = async (convId, e) => {
    e.stopPropagation();
    try {
      await api.delete(`/chat/conversations/${convId}`);
      const next = conversations.filter((c) => c.id !== convId);
      setConversations(next);
      if (activeId === convId) {
        setActiveId(next[0]?.id || null);
      }
    } catch {
      addToast('Unable to delete chat.', 'error');
    }
  };

  const sendMessage = async (textOverride) => {
    const content = (textOverride ?? input).trim();
    if (!content || sending) return;
    setAiError('');

    let targetId = activeId;
    if (!targetId) {
      try {
        const { data } = await api.post('/chat/conversations', {
          mode: 'general',
          title: content.slice(0, 55),
        });
        targetId = data.conversation.id;
        setConversations((prev) => [data.conversation, ...prev]);
        setActiveId(targetId);
      } catch {
        addToast('Failed to start conversation.', 'error');
        return;
      }
    }

    const optimisticUser = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content,
    };
    setMessages((prev) => [...prev, optimisticUser]);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      const { data } = await api.post(`/chat/conversations/${targetId}/messages`, { content });
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        data.user_message,
        data.assistant_message,
      ]);
      loadConversations(false);
    } catch (err) {
      const msg = err.response?.data?.error || 'TITANS AI failed to respond.';
      setAiError(msg);
      addToast(msg, 'error');
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const HistorySidebar = () => (
    <div className="flex flex-col h-full bg-cream-50 border-r border-emerald-100">
      <div className="p-4 border-b border-emerald-100 flex items-center justify-between gap-2">
        <button
          onClick={handleNewChat}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-forest-900 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
        >
          <MessageSquarePlus className="w-4 h-4 text-sun-200" />
          New Chat
        </button>
        <button
          onClick={() => setHistoryOpen(false)}
          className="md:hidden p-2 rounded-lg text-forest-700 hover:bg-emerald-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {conversations.length === 0 ? (
          <p className="text-xs text-forest-700/60 text-center py-6 px-3">
            No conversations yet. Start asking anything!
          </p>
        ) : (
          conversations.map((c) => (
            <div
              key={c.id}
              onClick={() => {
                setActiveId(c.id);
                setHistoryOpen(false);
              }}
              className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer text-xs transition-colors ${
                activeId === c.id
                  ? 'bg-emerald-600 text-white font-semibold shadow-sm'
                  : 'text-forest-800 hover:bg-emerald-50'
              }`}
            >
              <span className="truncate flex-1">{c.title}</span>
              <button
                onClick={(e) => handleDeleteConversation(c.id, e)}
                className={`opacity-0 group-hover:opacity-100 p-1 rounded ${
                  activeId === c.id ? 'hover:bg-emerald-700 text-white' : 'hover:bg-red-100 text-red-600'
                }`}
                aria-label="Delete conversation"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="h-[calc(100vh-8.5rem)] min-h-[540px] bg-white rounded-3xl border border-emerald-100 shadow-card overflow-hidden flex relative"
    >
      {/* Desktop Chat History */}
      <div className="hidden md:block w-72 shrink-0 h-full">
        <HistorySidebar />
      </div>

      {/* Mobile Drawer */}
      {historyOpen && (
        <div className="absolute inset-0 z-30 md:hidden flex">
          <div className="w-72 h-full bg-cream-50 shadow-2xl">
            <HistorySidebar />
          </div>
          <div className="flex-1 bg-black/30" onClick={() => setHistoryOpen(false)} />
        </div>
      )}

      {/* Main Chat Pane */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-emerald-100 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setHistoryOpen(true)}
              className="md:hidden p-2 rounded-xl bg-cream-100 text-forest-900"
              aria-label="Open chat history"
            >
              <Menu className="w-4.5 h-4.5" />
            </button>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-forest-900 flex items-center justify-center text-sun-200">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-forest-900 text-base leading-tight">TITANS AI</h1>
              <p className="text-[11px] text-forest-700/75">
                Agriculture, Science, Math, Coding, Engineering &amp; Everyday Intelligence
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleNewChat}
              className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-forest-900 text-white text-xs font-semibold"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              New
            </button>
            {activeId && messages.length > 0 && (
              <button
                onClick={handleClearConversation}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cream-100 hover:bg-red-50 text-forest-800 hover:text-red-700 text-xs font-semibold border border-emerald-100 transition-colors"
              >
                <Eraser className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* AI Error Banner */}
        {aiError && (
          <div className="mx-4 mt-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center justify-between gap-3">
            <span>{aiError}</span>
            <Link
              to="/settings"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-700 text-white font-semibold shrink-0"
            >
              <Settings className="w-3 h-3" />
              Settings
            </Link>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-cream-50/40">
          {loadingMsgs ? (
            <div className="text-sm text-forest-700/60 text-center py-10">Loading conversation...</div>
          ) : messages.length === 0 ? (
            <div className="max-w-2xl mx-auto py-8 text-center space-y-6">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Sparkles className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-forest-900">Ask TITANS AI Anything</h2>
                <p className="text-sm text-forest-700/80 mt-1">
                  Powered by Grok API — ready for crop pathology, irrigation, soil science, mathematics, programming, engineering, and general knowledge.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => sendMessage(q)}
                    className="p-3 rounded-2xl bg-white hover:bg-emerald-50 border border-emerald-100 hover:border-emerald-300 text-xs font-medium text-forest-800 transition-all shadow-sm"
                  >
                    {q}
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
                    <div className="w-8 h-8 rounded-xl bg-forest-900 text-sun-200 flex items-center justify-center shrink-0 mt-1">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 shadow-sm ${
                      isUser
                        ? 'bg-emerald-600 text-white rounded-tr-sm'
                        : 'bg-white border border-emerald-100 text-forest-900 rounded-tl-sm'
                    }`}
                  >
                    <MessageContent content={m.content} />
                    {!isUser && m.ai_model && (
                      <p className="text-[10px] text-forest-700/50 mt-2">
                        {m.ai_provider} / {m.ai_model}
                      </p>
                    )}
                  </div>
                  {isUser && (
                    <div className="w-8 h-8 rounded-xl bg-sun-200 text-forest-900 flex items-center justify-center shrink-0 mt-1">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-forest-900 text-sun-200 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-white border border-emerald-100 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce [animation-delay:0.15s]" />
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce [animation-delay:0.3s]" />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input Bar */}
        <div className="p-3 sm:p-4 bg-white border-t border-emerald-100">
          <div className="flex items-end gap-2.5 max-w-4xl mx-auto">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about crops, fertilizers, math, science, programming, or anything... (Enter to send)"
              className="flex-1 px-4 py-3 rounded-2xl bg-cream-50 border border-emerald-200 focus:border-emerald-600 outline-none text-sm resize-none max-h-36"
            />
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || sending}
              className="p-3.5 rounded-2xl bg-forest-900 hover:bg-emerald-600 text-white transition-colors disabled:opacity-40 shrink-0"
              aria-label="Send message"
            >
              <Send className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
