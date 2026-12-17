import React, { useState, useRef } from 'react';
import {
  Camera,
  Mic,
  MicOff,
  FileText,
  Sparkles,
  CheckCircle2,
  ShieldAlert,
  Upload,
  AlertTriangle
} from 'lucide-react';
import { LANGUAGES, type TranslationBundle } from '../i18n/translations.ts';
import { apiFetch, useScrollReveal } from '../utils/helpers.ts';
import type { LangCode, NavTab } from '../types.ts';

interface CaptureStudioViewProps {
  patientId: string;
  lang: LangCode;
  t: TranslationBundle;
  onToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
  onRefresh: () => Promise<void> | void;
  onNavigate: (tab: NavTab) => void;
}

export default function CaptureStudioView({
  patientId,
  lang,
  t,
  onToast,
  onRefresh,
  onNavigate
}: CaptureStudioViewProps) {
  const [mode, setMode] = useState<'ocr' | 'voice' | 'text'>('ocr');
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [imageMimeType, setImageMimeType] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);

  const [draft, setDraft] = useState<any>(null);
  const [preAlerts, setPreAlerts] = useState<any[]>([]);
  const [confirmedChecked, setConfirmedChecked] = useState(false);

  const recognitionRef = useRef<any>(null);
  const [revealRef, visible] = useScrollReveal();

  const currentLangObj = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  const handleVoiceToggle = () => {
    const win = window as any;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      const sample =
        lang === 'bn'
          ? 'NRS হাসপাতালে জ্বরের জন্য Amoxicillin 500mg এবং CBC টেস্ট লিখেছেন।'
          : 'Visited NRS OPD for sinusitis, doctor wrote Amoxicillin 500mg and repeat CBC.';
      setRawText((prev) => (prev ? `${prev} ${sample}` : sample));
      onToast('Browser speech engine unavailable — inserted sample transcript for editing', 'info');
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = currentLangObj.speechLocale;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event: any) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript + ' ';
      }
      setRawText(transcript.trim());
    };
    rec.onerror = () => {
      setIsListening(false);
      onToast('Microphone unavailable — please type or edit clinical text directly', 'info');
    };
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
    onToast(`Listening in ${currentLangObj.native} (${currentLangObj.speechLocale})...`, 'info');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    if (file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const commaIdx = result.indexOf(',');
        if (commaIdx !== -1) {
          setImageBase64(result.slice(commaIdx + 1));
          setImageMimeType(file.type);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setPreviewUrl('');
      setImageBase64('');
      setImageMimeType('');
    }
    onToast(`Loaded "${file.name}" — click Run OCR & Extract`, 'info');
  };

  const runOcrExtraction = async (sampleType = '') => {
    setExtracting(true);
    setConfirmedChecked(false);
    try {
      const res = await apiFetch(`/api/patient/${patientId}/ocr-extract`, {
        method: 'POST',
        body: JSON.stringify({
          rawText,
          sampleType,
          fileName,
          imageBase64: sampleType ? '' : imageBase64,
          imageMimeType: sampleType ? '' : imageMimeType
        })
      });
      setDraft(res.draft);
      setPreAlerts(res.preCheckAlerts || []);
      onToast('Extraction ready — please review & confirm before saving', 'success');
    } catch (err) {
      onToast((err as Error).message, 'error');
    } finally {
      setExtracting(false);
    }
  };

  const handleConfirmedSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || !confirmedChecked) {
      onToast('Please tick the confirmation checkbox before saving', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch(`/api/patient/${patientId}/memories`, {
        method: 'POST',
        body: JSON.stringify({
          ...draft,
          sourceType: mode,
          confirmed: true
        })
      });
      onToast('Confirmed & saved to Patient Memory Space!', 'success');
      if (res.safetyAlerts?.length > 0) {
        onToast(`Safety Alert Triggered: ${res.safetyAlerts[0].type}`, 'error');
      }
      setDraft(null);
      setRawText('');
      setFileName('');
      setPreviewUrl('');
      setImageBase64('');
      setConfirmedChecked(false);
      await onRefresh();
      onNavigate('briefing');
    } catch (err) {
      onToast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="neo-card neo-card-cream p-5 sm:p-6">
        <h1 className="text-2xl font-black uppercase tracking-tight text-slate-950">{t.capture.title}</h1>
        <p className="text-sm font-semibold text-slate-700 mt-1">{t.capture.subtitle}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode('ocr')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
              mode === 'ocr' ? 'btn-capture' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Camera className="h-4 w-4" />
            Photo / Document OCR
          </button>
          <button
            type="button"
            onClick={() => setMode('voice')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
              mode === 'voice' ? 'btn-ai' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Mic className="h-4 w-4" />
            Voice Speech-to-Text ({currentLangObj.native})
          </button>
          <button
            type="button"
            onClick={() => setMode('text')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
              mode === 'text' ? 'btn-save' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileText className="h-4 w-4" />
            Typed Clinical Note
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            {mode === 'ocr' && (
              <div className="rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/40 p-5 text-center">
                <Upload className="mx-auto h-8 w-8 text-amber-600" />
                <p className="mt-2 text-sm font-bold text-slate-800">
                  Upload Handwritten OPD Prescription or Lab Report
                </p>
                <p className="text-xs text-slate-500 mt-0.5">JPG, PNG, or PDF</p>
                <input
                  aria-label="Upload prescription or lab report"
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleFileChange}
                  className="mt-3 block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-amber-600 file:px-4 file:py-2 file:text-xs file:font-bold file:text-white hover:file:bg-amber-700"
                />
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Uploaded prescription preview"
                    className="mt-3 mx-auto max-h-40 rounded-xl border border-slate-200 object-contain"
                  />
                )}
                {fileName && !previewUrl && (
                  <p className="mt-2 text-xs font-bold text-amber-800">Selected: {fileName}</p>
                )}
              </div>
            )}

            {mode === 'voice' && (
              <div className="rounded-2xl border border-fuchsia-200 bg-fuchsia-50/50 p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-extrabold text-fuchsia-950">
                    Speech-to-Text ({currentLangObj.native})
                  </p>
                  <p className="text-xs text-fuchsia-800">
                    Speak medicine names, hospital, or symptoms in {currentLangObj.label}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleVoiceToggle}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold shrink-0 ${
                    isListening ? 'btn-emergency' : 'btn-ai'
                  }`}
                >
                  {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  {isListening ? 'Stop Mic' : 'Start Mic'}
                </button>
              </div>
            )}

            <div>
              <label htmlFor="capture-raw-text" className="block text-xs font-bold text-slate-700 mb-1">
                Live Transcript / Clinical Note (Editable)
              </label>
              <textarea
                id="capture-raw-text"
                rows={4}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="e.g. Visited NRS OPD. Prescribed Amoxicillin 500mg TID and repeat CBC..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => runOcrExtraction('')}
                disabled={extracting}
                className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold btn-capture disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {extracting ? 'Extracting...' : t.actions.runOcr}
              </button>

              <button
                type="button"
                onClick={() => runOcrExtraction('nrs_amoxicillin_clash')}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold btn-emergency"
              >
                Demo Sample: NRS Rx (Amoxicillin Clash)
              </button>

              <button
                type="button"
                onClick={() => runOcrExtraction('cmc_cbc_lab')}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold btn-pharmacy"
              >
                Demo Sample: Newer CBC Lab Slip
              </button>
            </div>
          </div>

          {/* Mandatory Staff/Patient Confirmation Screen */}
          <div
            ref={revealRef}
            className={`reveal-section ${visible ? 'is-visible' : ''} neo-card-sm bg-white p-5`}
          >
            {!draft ? (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center text-slate-400">
                <CheckCircle2 className="h-10 w-10 mb-2 text-slate-300" />
                <p className="text-sm font-bold text-slate-700">
                  Staff / Patient Confirmation Panel
                </p>
                <p className="text-xs max-w-xs mt-1 text-slate-500">
                  Run OCR or enter notes on the left. Unconfirmed guesses are never saved automatically.
                </p>
              </div>
            ) : (
              <form onSubmit={handleConfirmedSave} className="space-y-3">
                <div className="rounded-xl bg-amber-100 border border-amber-300 p-3 text-xs font-bold text-amber-950 flex items-center justify-between gap-2">
                  <span>{t.capture.confirmBanner}</span>
                  {draft.ocrConfidence && (
                    <span className="font-mono text-amber-900 shrink-0 tabular-nums">
                      OCR {Math.round(draft.ocrConfidence * 100)}%
                    </span>
                  )}
                </div>

                {preAlerts.map((al, i) => (
                  <div
                    key={i}
                    className={`rounded-xl border p-3 text-xs font-bold flex items-start gap-2 ${
                      al.severity === 'CRITICAL'
                        ? 'bg-rose-50 border-rose-300 text-rose-900'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    {al.severity === 'CRITICAL' ? (
                      <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <span>{al.message}</span>
                  </div>
                ))}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="draft-hospital" className="text-[11px] font-bold text-slate-600">
                      Hospital / Clinic
                    </label>
                    <input
                      id="draft-hospital"
                      required
                      value={draft.hospital}
                      onChange={(e) => setDraft({ ...draft, hospital: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label htmlFor="draft-date" className="text-[11px] font-bold text-slate-600">
                      Visit Date
                    </label>
                    <input
                      id="draft-date"
                      type="date"
                      required
                      value={draft.visitDate}
                      onChange={(e) => setDraft({ ...draft, visitDate: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="draft-doctor" className="text-[11px] font-bold text-slate-600">
                      Doctor
                    </label>
                    <input
                      id="draft-doctor"
                      value={draft.doctor}
                      onChange={(e) => setDraft({ ...draft, doctor: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label htmlFor="draft-diagnosis" className="text-[11px] font-bold text-slate-600">
                      Diagnosis
                    </label>
                    <input
                      id="draft-diagnosis"
                      required
                      value={draft.diagnosis}
                      onChange={(e) => setDraft({ ...draft, diagnosis: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="draft-meds" className="text-[11px] font-bold text-slate-600">
                    Extracted Medicines (comma-separated)
                  </label>
                  <input
                    id="draft-meds"
                    value={(draft.medicines || []).map((m: any) => m.name).join(', ')}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        medicines: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .map((name) => ({ name, dose: 'As prescribed', status: 'ACTIVE', daysRemaining: 5 }))
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label htmlFor="draft-tests" className="text-[11px] font-bold text-slate-600">
                    Extracted Tests (comma-separated)
                  </label>
                  <input
                    id="draft-tests"
                    value={(draft.tests || [])
                      .map((tst: any) => `${tst.name}${tst.result ? `: ${tst.result}` : ''}`)
                      .join(', ')}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        tests: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .map((entry) => {
                            const [name, result] = entry.split(':');
                            return {
                              name: name.trim(),
                              category: name.trim().split(' ')[0].toUpperCase(),
                              result: (result || 'Ordered').trim()
                            };
                          })
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                  />
                </div>

                <label className="flex items-start gap-2.5 rounded-xl bg-white border border-teal-200 p-3 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmedChecked}
                    onChange={(e) => setConfirmedChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-teal-600"
                  />
                  <span className="font-semibold text-slate-800">
                    I confirm these extracted fields are accurate and ready to save to Patient Memory Space.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl px-4 py-2.5 text-xs font-extrabold btn-save disabled:opacity-60"
                >
                  {saving ? 'Saving...' : t.actions.confirmSave}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
