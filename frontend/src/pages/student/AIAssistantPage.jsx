import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Send,
  Plus,
  MessageSquare,
  Trash2,
  ExternalLink,
  AlertCircle,
  Bot,
  User as UserIcon,
  Menu,
  X
} from 'lucide-react';
import { assistantService } from '../../services/campusService';
import LoadingSkeleton from '../../components/LoadingSkeleton';

const QUICK_SUGGESTIONS = [
  "Show today's notices.",
  'What events are coming up?',
  'Where is the computer laboratory?',
  'Show bus timings.',
  'Help me find a project teammate.',
];

const renderFormattedLines = (text) => {
  return (text || '').split('\n').map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={lineIdx} className={line.trim() === '' ? 'h-2' : 'leading-relaxed'}>
        {parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={pIdx} className="font-bold text-slate-900 dark:text-white">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <span key={pIdx}>{part}</span>;
        })}
      </p>
    );
  });
};

const AIAssistantPage = () => {
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const endRef = useRef(null);

  const loadConversations = async (selectId = null) => {
    setLoadingConvs(true);
    try {
      const list = await assistantService.getConversations();
      setConversations(list);
      const targetId = selectId || activeConvId || (list[0]?.id ?? null);
      if (targetId) {
        await openConversation(targetId);
      } else {
        setActiveConvId(null);
        setMessages([]);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to load conversation history.');
    } finally {
      setLoadingConvs(false);
    }
  };

  const openConversation = async (convId) => {
    setLoadingMessages(true);
    setErrorMsg('');
    try {
      const detail = await assistantService.getConversation(convId);
      setActiveConvId(detail.id);
      setMessages(detail.messages || []);
      setHistoryOpen(false);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Could not load conversation.');
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleNewConversation = async () => {
    setErrorMsg('');
    try {
      const created = await assistantService.createConversation('New Campus Conversation');
      setConversations((prev) => [
        {
          id: created.id,
          title: created.title,
          message_count: 0,
          last_message: null,
          created_at: created.created_at,
          updated_at: created.updated_at,
        },
        ...prev,
      ]);
      setActiveConvId(created.id);
      setMessages([]);
      setHistoryOpen(false);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Could not start a new conversation.');
    }
  };

  const handleDeleteConversation = async (e, convId) => {
    e.stopPropagation();
    try {
      await assistantService.deleteConversation(convId);
      const remaining = conversations.filter((c) => c.id !== convId);
      setConversations(remaining);
      if (activeConvId === convId) {
        if (remaining.length > 0) {
          openConversation(remaining[0].id);
        } else {
          setActiveConvId(null);
          setMessages([]);
        }
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to delete conversation.');
    }
  };

  const handleSend = async (customText = null) => {
    const queryText = (customText ?? input).trim();
    if (!queryText || sending) return;

    setErrorMsg('');
    if (!customText) setInput('');

    const optimisticUser = {
      id: `temp-${Date.now()}`,
      sender: 'USER',
      content: queryText,
      links: [],
      suggestions: [],
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setSending(true);

    try {
      const res = await assistantService.sendMessage(queryText, activeConvId);
      setActiveConvId(res.conversation_id);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        res.user_message,
        res.assistant_message,
      ]);
      const list = await assistantService.getConversations().catch(() => null);
      if (list) setConversations(list);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
      setErrorMsg(err.response?.data?.detail || 'CampusPilot AI could not process that request. Please retry.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs font-semibold mb-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Live Campus Knowledge Retrieval
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            CampusPilot AI Assistant
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Ask natural-language questions backed by live Notices, Events, Bus Timings, Rooms/Labs, Navigation & Teams.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setHistoryOpen(!historyOpen)}
            className="lg:hidden px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
          >
            {historyOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            History ({conversations.length})
          </button>
          <button
            onClick={handleNewConversation}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-glow-sm"
          >
            <Plus className="w-4 h-4" />
            New Conversation
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg('')} className="font-semibold hover:underline">Dismiss</button>
        </div>
      )}

      {/* Main Split Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Conversation History Sidebar */}
        <div
          className={`lg:col-span-4 xl:col-span-3 glass-panel rounded-3xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col max-h-[640px] ${
            historyOpen ? 'block' : 'hidden lg:flex'
          }`}
        >
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Conversations
            </span>
            <button
              onClick={handleNewConversation}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              + New
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {loadingConvs ? (
              <LoadingSkeleton count={2} type="table" />
            ) : conversations.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">
                No conversations yet. Ask a question or tap a quick suggestion to begin!
              </p>
            ) : (
              conversations.map((conv) => {
                const active = conv.id === activeConvId;
                return (
                  <div
                    key={conv.id}
                    onClick={() => openConversation(conv.id)}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-start justify-between gap-2 group ${
                      active
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-500/40'
                        : 'bg-slate-50/70 dark:bg-slate-950/60 border-slate-100 dark:border-slate-800 hover:border-indigo-300'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                          {conv.title}
                        </p>
                      </div>
                      {conv.last_message && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-1">
                          {conv.last_message}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={(e) => handleDeleteConversation(e, conv.id)}
                      title="Delete conversation"
                      className="p-1 text-slate-400 hover:text-rose-600 opacity-80 group-hover:opacity-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Active Chat Panel */}
        <div className="lg:col-span-8 xl:col-span-9 glass-panel rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-col h-[640px] overflow-hidden">
          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {loadingMessages ? (
              <LoadingSkeleton count={2} />
            ) : messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto space-y-4 py-8">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-glow-sm">
                  <Bot className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    How can I help on campus today?
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    I retrieve real-time facts from Notices, Events, Buses, Labs & Classrooms, Navigation, and Team Builder.
                  </p>
                </div>

                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  {QUICK_SUGGESTIONS.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => handleSend(prompt)}
                      className="px-3.5 py-2 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-200/80 dark:border-indigo-500/30 text-xs font-semibold text-indigo-700 dark:text-indigo-300 transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.sender === 'USER';
                return (
                  <div key={msg.id} className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
                    {!isUser && (
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-4 h-4" />
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] sm:max-w-[78%] rounded-2xl p-4 text-xs sm:text-[13px] space-y-3 ${
                        isUser
                          ? 'bg-indigo-600 text-white rounded-tr-sm'
                          : 'bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 rounded-tl-sm'
                      }`}
                    >
                      {isUser ? (
                        <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <div className="space-y-1">{renderFormattedLines(msg.content)}</div>
                      )}

                      {/* Relevant Campus Module Links */}
                      {!isUser && msg.links?.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                          {msg.links.map((lnk, idx) => (
                            <Link
                              key={idx}
                              to={lnk.path}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/30 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors"
                            >
                              <span>{lnk.label}</span>
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>

                    {isUser && (
                      <div className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                        <UserIcon className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {sending && (
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce"></span>
                  <span>Searching campus records...</span>
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Quick Suggestion Strip + Input */}
          <div className="border-t border-slate-100 dark:border-slate-800 p-3 sm:p-4 bg-white/80 dark:bg-slate-900/80 space-y-2.5">
            {messages.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {QUICK_SUGGESTIONS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    disabled={sending}
                    className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-[11px] font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about notices, events, labs, classrooms, buses, or teammates..."
                className="flex-1 px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIAssistantPage;
