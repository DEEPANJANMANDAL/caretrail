import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Send,
  FileSearch,
  Upload,
  AlertTriangle,
  HelpCircle,
  MessageSquareHeart
} from 'lucide-react';
import { apiFetch, useScrollReveal } from '../utils/helpers.ts';
import type { LangCode, NavTab, PatientContext } from '../types.ts';

interface AiAssistantBoxProps {
  patientId: string;
  lang: LangCode;
  reports: PatientContext['reports'];
  onNavigate: (tab: NavTab) => void;
  onToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

interface ReportExplanation {
  plainExplanation: string;
  abnormalHighlights: Array<{
    label: string;
    value: string;
    status: string;
    note: string;
  }>;
  doctorQuestions: string[];
  disclaimer?: string;
}

export default function AiAssistantBox({
  patientId,
  lang,
  reports,
  onNavigate,
  onToast
}: AiAssistantBoxProps) {
  const [revealRef, visible] = useScrollReveal();
  const [mode, setMode] = useState<'chat' | 'explainer'>('chat');

  // Chat state
  const [input, setInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [messages, setMessages] = useState<
    Array<{ role: 'user' | 'assistant'; text: string; suggestedView?: NavTab; disclaimer?: string }>
  >([]);

  // Report Explainer state
  const [selectedReportText, setSelectedReportText] = useState('');
  const [selectedReportName, setSelectedReportName] = useState('CBC (Complete Blood Count)');
  const [explaining, setExplaining] = useState(false);
  const [explanation, setExplanation] = useState<ReportExplanation | null>(null);

  useEffect(() => {
    setMessages([
      {
        role: 'assistant',
        text:
          lang === 'bn'
            ? 'নমস্কার! আমি CareTrail AI। আপনার অ্যালার্জি, সর্বশেষ CBC রিপোর্ট বা ওষুধ সম্পর্কে যেকোনো প্রশ্ন করুন অথবা রিপোর্ট ব্যাখ্যা দেখুন।'
            : lang === 'hi'
            ? 'नमस्ते! मैं CareTrail AI हूं। अपनी एलर्जी, नवीनतम रिपोर्ट या दवाओं के बारे में पूछें या रिपोर्ट सरल भाषा में समझें।'
            : 'Hello! I am CareTrail AI. Ask about drug allergies, newest lab reports, active medicines, or switch to AI Report Explainer to decode any blood test in plain language.'
      }
    ]);
  }, [lang, patientId]);

  const sendPrompt = async (text = input) => {
    if (!text.trim()) return;
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setInput('');
    setChatLoading(true);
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
      setChatLoading(false);
    }
  };

  const runReportExplainer = async (
    reportName = selectedReportName,
    reportText = selectedReportText,
    imageBase64 = '',
    imageMimeType = ''
  ) => {
    setExplaining(true);
    try {
      const res = await apiFetch<ReportExplanation>(`/api/patient/${patientId}/explain-report`, {
        method: 'POST',
        body: JSON.stringify({ reportName, reportText, lang, imageBase64, imageMimeType })
      });
      setExplanation(res);
      onToast(`Plain-language explanation ready for ${reportName}`, 'success');
    } catch (err) {
      onToast((err as Error).message, 'error');
    } finally {
      setExplaining(false);
    }
  };

  const handleUploadReport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedReportName(file.name);
    let imageBase64 = '';
    let imageMimeType = '';
    let text = file.name;
    if (file.type.startsWith('image/')) {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
      });
      const idx = dataUrl.indexOf(',');
      if (idx !== -1) {
        imageBase64 = dataUrl.slice(idx + 1);
        imageMimeType = file.type;
      }
    } else if (file.type.startsWith('text/')) {
      text = await file.text();
    }
    setSelectedReportText(text);
    await runReportExplainer(file.name, text, imageBase64, imageMimeType);
    e.target.value = '';
  };

  return (
    <section
      id="caretrail-ai-box"
      ref={revealRef}
      aria-label="CareTrail AI Chat & Report Explainer"
      className={`reveal-section ${visible ? 'is-visible' : ''} neo-card bg-white overflow-hidden`}
    >
      <div className="bg-fuchsia-300 px-5 sm:px-6 py-4 border-b-2 border-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-slate-950 bg-white text-fuchsia-700 shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-slate-950">
              CareTrail AI Chat & Report Explainer
            </h2>
            <p className="text-xs font-bold text-slate-900">
              Grounded in verified patient records ({lang.toUpperCase()}) · Educational only, never diagnostic
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('chat')}
            className={`neo-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black ${
              mode === 'chat' ? 'bg-slate-950 text-white' : 'bg-white text-slate-950 hover:bg-fuchsia-100'
            }`}
          >
            <MessageSquareHeart className="h-3.5 w-3.5" />
            AI Health Chat
          </button>
          <button
            type="button"
            onClick={() => setMode('explainer')}
            className={`neo-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black ${
              mode === 'explainer'
                ? 'bg-slate-950 text-white'
                : 'bg-white text-slate-950 hover:bg-fuchsia-100'
            }`}
          >
            <FileSearch className="h-3.5 w-3.5" />
            AI Report Explainer
          </button>
        </div>
      </div>

      {mode === 'chat' ? (
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Quick Suggested Prompts */}
          <div className="neo-card-sm bg-[#fff9e6] p-4 space-y-3">
            <p className="text-xs font-black uppercase text-slate-950">Quick Questions to Ask AI</p>
            <div className="flex flex-col gap-2">
              {[
                'Can I take Amoxicillin safely?',
                'What is my newest CBC report?',
                'Summarize my active medicines & timings',
                'When is my next hospital follow-up?'
              ].map((q) => (
                <button
                  type="button"
                  key={q}
                  onClick={() => sendPrompt(q)}
                  className="text-left rounded-xl border-2 border-slate-950 bg-white hover:bg-fuchsia-100 px-3 py-2.5 text-xs font-bold text-slate-900 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-100/80 p-3 text-[11px] font-semibold text-amber-950">
              AI answers strictly from confirmed hospital memory—never invents prescriptions.
            </div>
          </div>

          {/* Interactive Chat Area */}
          <div className="lg:col-span-2 flex flex-col rounded-2xl border-2 border-slate-950 bg-slate-50 overflow-hidden">
            <div className="flex-1 max-h-72 min-h-[220px] overflow-y-auto p-4 space-y-3">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`max-w-[88%] rounded-2xl p-3.5 text-xs leading-relaxed border-2 border-slate-950 ${
                    m.role === 'user'
                      ? 'ml-auto bg-fuchsia-600 text-white'
                      : 'mr-auto bg-white text-slate-900'
                  }`}
                >
                  <p className="font-medium">{m.text}</p>
                  {m.disclaimer && (
                    <p className="mt-1.5 text-[10px] text-slate-500 italic">{m.disclaimer}</p>
                  )}
                  {m.suggestedView && (
                    <button
                      type="button"
                      onClick={() => onNavigate(m.suggestedView!)}
                      className="mt-2 inline-block rounded-lg border border-slate-950 bg-amber-200 px-2.5 py-1 text-[11px] font-black text-slate-950 hover:bg-amber-300"
                    >
                      Open {m.suggestedView} →
                    </button>
                  )}
                </div>
              ))}
              {chatLoading && (
                <div className="mr-auto w-44 h-10 animate-pulse rounded-xl bg-slate-200 border border-slate-300" />
              )}
            </div>

            <div className="border-t-2 border-slate-950 p-3 bg-white flex gap-2">
              <label htmlFor="ai-box-prompt" className="sr-only">
                Ask CareTrail AI
              </label>
              <input
                id="ai-box-prompt"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendPrompt()}
                placeholder="Ask in Bengali, English, Hindi, Odia, Tamil or Nepali..."
                className="flex-1 rounded-xl border-2 border-slate-950 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => sendPrompt()}
                disabled={chatLoading}
                className="neo-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-black btn-ai shrink-0"
              >
                <Send className="h-3.5 w-3.5" />
                Ask AI
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Select existing report or upload blood test */}
          <div className="neo-card-sm bg-[#fff9e6] p-4 space-y-3">
            <p className="text-xs font-black uppercase text-slate-950">
              1. Pick Existing Report or Upload Lab PDF
            </p>
            <div className="space-y-2">
              {reports.slice(0, 4).map((rep) => (
                <button
                  type="button"
                  key={rep.id}
                  onClick={() => {
                    setSelectedReportName(rep.name);
                    setSelectedReportText(`${rep.name}: ${rep.result} (${rep.hospital})`);
                    runReportExplainer(rep.name, `${rep.name}: ${rep.result} (${rep.hospital})`);
                  }}
                  className="w-full text-left rounded-xl border-2 border-slate-950 bg-white hover:bg-sky-50 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-black text-slate-950">{rep.name}</span>
                    {rep.isNewest && (
                      <span className="rounded bg-emerald-200 px-1.5 py-0.5 text-[10px] font-black">
                        NEWEST
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">{rep.result}</p>
                </button>
              ))}
            </div>

            <label className="neo-btn flex items-center justify-center gap-2 w-full rounded-xl py-2.5 text-xs font-black btn-capture cursor-pointer">
              <Upload className="h-4 w-4" />
              <span>Upload Blood Test / Lab Photo</span>
              <input
                type="file"
                accept="image/*,.pdf,.txt"
                onChange={handleUploadReport}
                className="sr-only"
              />
            </label>
          </div>

          {/* Plain-Language Output */}
          <div className="lg:col-span-2 neo-card-sm bg-sky-50 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black uppercase text-slate-950">
                2. Plain-Language Report Breakdown ({selectedReportName})
              </h3>
              <button
                type="button"
                onClick={() => runReportExplainer()}
                disabled={explaining}
                className="neo-btn rounded-xl px-3.5 py-1.5 text-xs font-black btn-ai"
              >
                {explaining ? 'Analyzing...' : 'Explain Selected Report'}
              </button>
            </div>

            {!explanation ? (
              <div className="rounded-xl border-2 border-dashed border-slate-950 bg-white p-6 text-center text-xs font-semibold text-slate-600">
                Select any lab report on the left or upload a blood test slip to highlight abnormal values and generate questions for your doctor.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border-2 border-slate-950 bg-white p-4">
                  <p className="text-[11px] font-black uppercase text-indigo-800 mb-1">
                    Simple-Language Explanation
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-slate-900 leading-relaxed">
                    {explanation.plainExplanation}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border-2 border-slate-950 bg-amber-50 p-3.5 space-y-2">
                    <p className="text-[11px] font-black uppercase text-amber-950 flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                      Highlighted Values
                    </p>
                    {explanation.abnormalHighlights.map((h, i) => (
                      <div key={i} className="rounded-lg bg-white border border-amber-300 p-2 text-xs">
                        <div className="flex items-center justify-between font-black">
                          <span>{h.label}</span>
                          <span className="text-rose-700">{h.value}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          <strong>{h.status}:</strong> {h.note}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border-2 border-slate-950 bg-emerald-50 p-3.5 space-y-2">
                    <p className="text-[11px] font-black uppercase text-emerald-950 flex items-center gap-1.5">
                      <HelpCircle className="h-3.5 w-3.5 text-emerald-700" />
                      Questions to Ask Your Doctor
                    </p>
                    <ul className="space-y-1.5 text-xs font-semibold text-slate-800">
                      {explanation.doctorQuestions.map((q, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-emerald-700 font-black">•</span>
                          <span>{q}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {explanation.disclaimer && (
                  <p className="text-[11px] font-bold text-slate-600 italic">
                    {explanation.disclaimer}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
