import React, { useState } from 'react';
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
          ? 'Hi! I am SiswaBajet AI. Ask me about your daily safe-to-spend, campus meal savings, or settling up with housemates.'
          : 'Hai! Saya SiswaBajet AI. Tanya saya tentang bajet selamat dibelanja harian, tip jimat makan kampus, atau bil rakan serumah.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const starterPrompts =
    lang === 'en'
      ? [
          'Can I afford a RM 25 dinner tonight?',
          'How do I hit my RM 100 tabung goal faster?',
          'Summarize my housemate debts',
        ]
      : [
          'Mampu tak saya makan malam RM 25 malam ini?',
          'Macam mana nak capai tabung RM 100 lebih cepat?',
          'Ringkaskan hutang rumah sewa saya',
        ];

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextMessages,
          lang,
          context: financialContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to get AI response.');
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to contact AI assistant.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-background/35 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        className="w-full max-w-xl glass-card bg-surface-container-lowest/95 rounded-2xl shadow-2xl border border-surface-container-lowest/70 flex flex-col max-h-[85vh] overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-outline-variant/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center">
              <span className="material-symbols-outlined">smart_toy</span>
            </div>
            <div>
              <h2 className="text-base font-bold text-on-surface">{t(lang, 'ask_ai_assistant')}</h2>
              <p className="text-xs text-on-surface-variant">
                {lang === 'en'
                  ? 'Grounded in your live SiswaBajet numbers'
                  : 'Berdasarkan angka bajet semasa anda'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-primary text-on-primary rounded-br-sm'
                    : 'bg-surface-container-low text-on-surface rounded-bl-sm'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-surface-container-low text-on-surface-variant rounded-2xl px-4 py-3 text-xs font-medium flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] animate-spin">
                  progress_activity
                </span>
                <span>{lang === 'en' ? 'Thinking...' : 'Sedang berfikir...'}</span>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-error-container text-on-error-container text-xs font-medium">
              {error}
            </div>
          )}
        </div>

        {/* Starter chips */}
        <div className="px-6 pb-2 flex flex-wrap gap-1.5">
          {starterPrompts.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => sendMessage(p)}
              className="px-3 py-1.5 rounded-full bg-surface-container-low hover:bg-surface-container text-xs font-medium text-primary transition-colors"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-outline-variant/30 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              lang === 'en' ? 'Ask about your budget...' : 'Tanya tentang bajet anda...'
            }
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-surface-container-low/70 border border-outline-variant/60 text-sm focus:outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container disabled:opacity-50 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">send</span>
          </button>
        </form>
      </section>
    </div>
  );
};
