import React, { useState, useEffect } from 'react';
import { Sparkles, X, Send } from 'lucide-react';
import { apiFetch } from '../utils/helpers.ts';
import type { LangCode, NavTab } from '../types.ts';

interface AiAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  lang: LangCode;
  onNavigate: (tab: NavTab) => void;
  onToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export default function AiAssistantDrawer({
  isOpen,
  onClose,
  patientId,
  lang,
  onNavigate,
  onToast
}: AiAssistantDrawerProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<
    Array<{ role: 'user' | 'assistant'; text: string; suggestedView?: NavTab; disclaimer?: string }>
  >([]);

  useEffect(() => {
    setMessages([
      {
        role: 'assistant',
        text:
          lang === 'bn'
            ? 'নমস্কার! আমি CareTrail AI। আপনার অ্যালার্জি, সর্বশেষ CBC রিপোর্ট বা ওষুধ সম্পর্কে যেকোনো প্রশ্ন করুন।'
            : lang === 'hi'
            ? 'नमस्ते! मैं CareTrail AI हूं। अपनी एलर्जी, नवीनतम रिपोर्ट या दवाओं के बारे में पूछें।'
            : 'Hello! I am CareTrail AI. Ask me about allergies, newest lab reports, active medicines, or hospital navigation.'
      }
    ]);
  }, [lang]);

  if (!isOpen) return null;

  const sendPrompt = async (text = input) => {
    if (!text.trim()) return;
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setInput('');
    setLoading(true);
    try {
      const res = await apiFetch<{
        reply: string;
        suggestedView?: NavTab;
        disclaimer?: string;
      }>(`/api/patient/${patientId}/ai-assistant`, {
        method: 'POST',
        body: JSON.stringify({ prompt: text, lang })
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.reply,
          suggestedView: res.suggestedView,
          disclaimer: res.disclaimer
        }
      ]);
    } catch (err) {
      onToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="CareTrail AI Assistant"
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl border-l border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 bg-fuchsia-950 text-white px-5 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-fuchsia-300" />
            <div>
              <h3 className="text-sm font-extrabold">CareTrail Clinical & Nav AI</h3>
              <p className="text-[11px] text-fuchsia-200">
                Grounded in Patient Memory · {lang.toUpperCase()}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close AI Assistant"
            onClick={onClose}
            className="rounded-lg p-1.5 text-fuchsia-200 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-[11px] font-semibold text-amber-900">
          Educational record guidance only — never replaces a licensed physician.
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`max-w-[88%] rounded-2xl p-3.5 text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'ml-auto bg-fuchsia-700 text-white'
                  : 'mr-auto bg-white border border-slate-200 text-slate-800'
              }`}
            >
              <p>{m.text}</p>
              {m.disclaimer && (
                <p className="mt-1.5 text-[10px] text-slate-500 italic">{m.disclaimer}</p>
              )}
              {m.suggestedView && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigate(m.suggestedView!);
                    onClose();
                  }}
                  className="mt-2 inline-block rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                >
                  Open {m.suggestedView} →
                </button>
              )}
            </div>
          ))}
          {loading && <div className="mr-auto w-36 h-10 animate-pulse rounded-xl bg-slate-200" />}
        </div>

        <div className="border-t border-slate-200 p-3 bg-white space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              'Can I take Amoxicillin?',
              'What is my newest CBC?',
              'Summarize my active medicines'
            ].map((q) => (
              <button
                type="button"
                key={q}
                onClick={() => sendPrompt(q)}
                className="rounded-lg bg-fuchsia-50 hover:bg-fuchsia-100 border border-fuchsia-200 px-2.5 py-1 text-[11px] font-semibold text-fuchsia-900"
              >
                {q}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <label htmlFor="ai-prompt-input" className="sr-only">
              Ask CareTrail AI
            </label>
            <input
              id="ai-prompt-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendPrompt()}
              placeholder="Ask in Bengali, English, Hindi..."
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-fuchsia-500 focus:outline-none"
            />
            <button
              type="button"
              aria-label="Send AI prompt"
              onClick={() => sendPrompt()}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-bold btn-ai"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
