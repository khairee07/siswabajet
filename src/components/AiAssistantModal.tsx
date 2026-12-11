import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, ChevronDown, ChevronUp, Loader2, RotateCcw, Send, Sparkles, Trash2, User, X } from 'lucide-react';
import { aiPost } from '../aiClient';
import { BUDGET_QUESTIONS } from '../budgetQuestions';
import { t } from '../i18n';
import type { Language } from '../types';

interface AiAssistantModalProps {
  lang: Language;
  isOpen: boolean;
  onClose: () => void;
  financialContext: Record<string, unknown>;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  lang,
  isOpen,
  onClose,
  financialContext,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text:
        lang === 'en'
          ? "Hi! I am your SiswaBajet Personal Budget Assistant. Ask me anything about your remaining money, daily safe-to-spend, custom weekly budgets, or savings goals. What's on your mind?"
          : "Hai! Saya Pembantu Bajet Peribadi SiswaBajet anda. Tanya saya apa sahaja tentang baki wang anda, had selamat harian, bajet mingguan tersuai, atau sasaran simpanan. Ada apa yang boleh saya bantu?",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [showAllQuestions, setShowAllQuestions] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const displayedQuestions = useMemo(() => {
    return showAllQuestions ? BUDGET_QUESTIONS : BUDGET_QUESTIONS.slice(0, 6);
  }, [showAllQuestions]);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen]);

  if (!isOpen) return null;

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const lastMsg = messages[messages.length - 1];
    const isRetry = lastMsg && lastMsg.role === 'user' && lastMsg.text === trimmed;
    const nextMessages: ChatMessage[] = isRetry
      ? messages
      : [...messages, { role: 'user', text: trimmed }];

    if (!isRetry) {
      setMessages(nextMessages);
      setInput('');
    }
    setLoading(true);
    setError(null);

    try {
      const data = await aiPost<{ reply?: string }>('chat', {
        message: trimmed,
        history: nextMessages,
        lang,
        context: financialContext,
      });
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: data.reply || 'Unable to generate a response right now.' },
      ]);
      setLastFailedPrompt(null);
    } catch (err) {
      setLastFailedPrompt(trimmed);
      setError(err instanceof Error ? err.message : 'Unable to contact AI assistant.');
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        role: 'assistant',
        text:
          lang === 'en'
            ? "Conversation cleared. How else can I help with your campus budget today?"
            : "Perbualan dibersihkan. Ada apa lagi yang boleh saya bantu mengenai bajet kampus anda hari ini?",
      },
    ]);
    setError(null);
    setLastFailedPrompt(null);
  };

  // Safe pure-React formatter for **bold** segments, RM currency amounts, and bullet lists (zero dangerouslySetInnerHTML)
  const renderInlineNodes = (lineText: string, isUser: boolean) => {
    const tokenRegex = /(\*\*[^*]+\*\*|RM\s*\d+(?:,\d{3})*(?:\.\d{1,2})?)/g;
    const parts = lineText.split(tokenRegex);
    return parts.map((part, idx) => {
      if (!part) return null;
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={idx} className="font-semibold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (/^RM\s*\d+(?:,\d{3})*(?:\.\d{1,2})?$/.test(part)) {
        return (
          <strong
            key={idx}
            className={isUser ? 'font-bold underline underline-offset-2' : 'text-primary font-semibold'}
          >
            {part}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const renderFormattedText = (content: string, isUser: boolean) => {
    const lines = content.split('\n');
    return lines.map((line, lineIdx) => {
      const trimmed = line.trim();
      const isBullet = trimmed.startsWith('- ') || trimmed.startsWith('• ');
      const cleanLine = isBullet ? trimmed.replace(/^[-•]\s*/, '') : line;

      return (
        <div key={lineIdx} className={isBullet ? 'flex items-start gap-2 pl-1 my-1' : 'my-0.5'}>
          {isBullet && (
            <span className={isUser ? 'mt-0.5 shrink-0' : 'text-primary mt-0.5 shrink-0'}>•</span>
          )}
          <span className="break-words min-w-0">{renderInlineNodes(cleanLine, isUser)}</span>
        </div>
      );
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-background/35 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        className="w-full max-w-2xl glass-card bg-surface-container-lowest/95 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-surface-container-lowest/70 flex flex-col max-h-[85dvh] pb-[env(safe-area-inset-bottom)] sm:pb-0 overflow-hidden sheet-enter"
      >
        <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto mt-2.5 sm:hidden shrink-0" />
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-outline-variant/30 flex items-center justify-between shrink-0 gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center shrink-0 shadow-sm">
              <Bot size={20} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-on-surface truncate">
                {lang === 'en' ? 'Personal Budget Assistant' : 'Pembantu Bajet Peribadi'}
              </h2>
              <p className="text-xs text-on-surface-variant flex items-center gap-1.5 truncate">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse shrink-0"></span>
                <span className="truncate">
                  {lang === 'en'
                    ? 'Gemini 3.5 Flash Lite • Live Math & Advice'
                    : 'Gemini 3.5 Flash Lite • Pengiraan & Nasihat'}
                </span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-label={lang === 'en' ? 'Clear conversation' : 'Kosongkan perbualan'}
              onClick={clearChat}
              title={lang === 'en' ? 'Clear conversation' : 'Kosongkan perbualan'}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors"
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={lang === 'en' ? 'Close' : 'Tutup'}
              onClick={onClose}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-3 ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs shadow-sm ${
                  m.role === 'user'
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-primary border border-outline-variant/30'
                }`}
              >
                {m.role === 'user' ? <User size={14} /> : <Bot size={15} />}
              </div>
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-primary text-on-primary rounded-br-sm shadow-sm'
                    : 'bg-surface-container-low text-on-surface rounded-bl-sm border border-outline-variant/20 shadow-xs'
                }`}
              >
                {renderFormattedText(m.text, m.role === 'user')}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-surface-container text-primary border border-outline-variant/30 flex items-center justify-center shrink-0 shadow-sm">
                <Bot size={15} />
              </div>
              <div className="bg-surface-container-low text-on-surface rounded-2xl px-4 py-3 text-xs font-medium flex items-center gap-3 border border-outline-variant/20 shadow-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]"></span>
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]"></span>
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce"></span>
                </div>
                <span className="text-on-surface-variant font-medium">
                  {lang === 'en' ? 'Thinking...' : 'Berfikir...'}
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-error-container text-on-error-container text-xs font-medium flex items-center justify-between gap-3 shadow-sm">
              <span className="flex-1 leading-relaxed">{error}</span>
              {lastFailedPrompt && (
                <button
                  type="button"
                  onClick={() => sendMessage(lastFailedPrompt)}
                  className="px-3 py-1.5 rounded-lg bg-on-error-container text-error-container hover:opacity-90 font-semibold text-xs flex items-center gap-1.5 shrink-0 transition-opacity"
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>{lang === 'bm' ? 'Cuba Semula' : 'Retry'}</span>
                </button>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Dynamic Suggested Questions (30+ questions with Show More / Less) */}
        <div className="px-6 py-3 border-t border-outline-variant/25 bg-surface-container-low/40 shrink-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant flex items-center gap-1.5">
              <Sparkles size={13} className="text-primary" />
              <span>{lang === 'en' ? 'Suggested Questions' : 'Cadangan Soalan'}</span>
            </span>
            <button
              type="button"
              onClick={() => setShowAllQuestions((v) => !v)}
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
            >
              <span>
                {showAllQuestions
                  ? lang === 'en'
                    ? 'Show Less'
                    : 'Tunjuk Sedikit'
                  : lang === 'en'
                    ? `Show More (${BUDGET_QUESTIONS.length - 6} more)`
                    : `Tunjuk Lagi (${BUDGET_QUESTIONS.length - 6} lagi)`}
              </span>
              {showAllQuestions ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pb-1">
            {displayedQuestions.map((q) => {
              const label = lang === 'bm' ? q.bm : q.en;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => sendMessage(label)}
                  className="px-3 py-1.5 rounded-full bg-surface-container-low hover:bg-surface-container text-xs font-medium text-on-surface transition-colors text-left border border-outline-variant/30"
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-outline-variant/30 flex items-center gap-2 shrink-0 bg-surface-container-lowest"
        >
          <input
            aria-label={lang === 'en' ? 'Ask anything about your budget' : 'Tanya apa sahaja tentang bajet anda'}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              lang === 'en'
                ? 'e.g. I have RM50 left. Can I survive for two weeks?'
                : 'cth. Saya ada baki RM50. Bolehkah bertahan dua minggu?'
            }
            className="flex-1 min-w-0 min-h-[48px] px-4 rounded-xl bg-surface-container-low/70 border border-outline-variant/60 text-base sm:text-sm focus:outline-none focus:border-primary text-on-surface placeholder:text-outline"
          />
          <button
            type="submit"
            aria-label={lang === 'en' ? 'Send message' : 'Hantar mesej'}
            disabled={loading || !input.trim()}
            className="min-h-[48px] min-w-[48px] px-4 sm:px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container disabled:opacity-50 flex items-center justify-center gap-1.5 shrink-0 shadow-sm"
          >
            <Send size={17} aria-hidden="true" />
            <span className="hidden sm:inline">{lang === 'bm' ? 'Hantar' : 'Send'}</span>
          </button>
        </form>
      </section>
    </div>
  );
};
