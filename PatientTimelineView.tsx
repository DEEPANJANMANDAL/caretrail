import React, { useState } from 'react';
import QRCode from 'qrcode';
import {
  QrCode,
  HeartHandshake,
  ShieldAlert,
  Building2,
  CalendarClock,
  Pill,
  FlaskConical,
  CheckCircle2,
  BookOpenCheck,
  ArrowRightLeft,
  Printer,
  X,
  Copy,
  Stethoscope,
  Plus,
  PlayCircle,
  Camera,
  Activity,
  Clock,
  ClipboardCopy,
  Sparkles,
  RotateCcw,
  Bell,
  Ban,
  Check,
  FileText,
  Zap,
  ShieldOff
} from 'lucide-react';
import { PLAIN_MEDICAL_GLOSSARY, type TranslationBundle } from '../i18n/translations.ts';
import { useScrollReveal, apiFetch } from '../utils/helpers.ts';
import CareTrailLiveChartsAndGraph from './CareTrailLiveChartsAndGraph.tsx';
import AiAssistantBox from './AiAssistantBox.tsx';
import CloudStorageVaultBox from './CloudStorageVaultBox.tsx';
import type { LangCode, NavTab, PatientContext } from '../types.ts';

interface PatientTimelineViewProps {
  context: PatientContext;
  lang: LangCode;
  t: TranslationBundle;
  onNavigate: (tab: NavTab) => void;
  onSwitchPatient: (id: string) => void;
  onResetDemo: () => Promise<void> | void;
  isResetting: boolean;
  onToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
  onRefresh: () => Promise<void> | void;
}

function RevealBlock({
  children,
  delayMs = 0,
  className = ''
}: {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const [ref, visible] = useScrollReveal<HTMLDivElement>(delayMs);
  return (
    <div ref={ref} className={`reveal-section ${visible ? 'is-visible' : ''} ${className}`}>
      {children}
    </div>
  );
}

export default function PatientTimelineView({
  context,
  lang,
  t,
  onNavigate,
  onSwitchPatient,
  onResetDemo,
  isResetting,
  onToast,
  onRefresh
}: PatientTimelineViewProps) {
  const [caregiverMode, setCaregiverMode] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [shareExpiryMins, setShareExpiryMins] = useState<number>(context?.settings?.qrExpiryMinutes || 60);
  const [shareScopes, setShareScopes] = useState<string[]>([
    'Allergies',
    'Active Meds',
    'Newest Labs',
    'Visit Timeline'
  ]);
  const [activeQrPass, setActiveQrPass] = useState<{
    token: string;
    expiresAt: string;
    sharedScopes?: string[];
  } | null>(null);
  const [selectedVisitDoc, setSelectedVisitDoc] = useState<PatientContext['memories'][number] | null>(
    null
  );
  const [showTranslator, setShowTranslator] = useState(false);
  const [quickOcrBusy, setQuickOcrBusy] = useState(false);
  const [quickOcrDraft, setQuickOcrDraft] = useState<any>(null);
  const [quickOcrConfirmed, setQuickOcrConfirmed] = useState(false);

  const [vitals, setVitals] = useState([
    { label: 'Blood Pressure', value: '134/86 mmHg', note: 'Down from 146/92 at NRS', hospital: 'Home / Follow-up' },
    { label: 'Hemoglobin (CBC)', value: '12.6 g/dL', note: 'Up from 12.1 at SSKM', hospital: 'NRS Medical College' },
    { label: 'HbA1c (3-Mo Sugar)', value: '7.4%', note: 'Target < 7.0%', hospital: 'SSKM Hospital' }
  ]);
  const [newBp, setNewBp] = useState('');

  const [checkedChecklist, setCheckedChecklist] = useState({
    allergies: true,
    meds: true,
    newest: true,
    consent: true
  });

  const {
    patient,
    relationLabel,
    allergies,
    memories,
    reports,
    activeMedicines,
    upcomingFollowUps,
    safetyAlerts,
    medicationLogs = {}
  } = context;

  const generateQrPass = async (customExpiry = shareExpiryMins, customScopes = shareScopes) => {
    try {
      const res = await apiFetch<{
        pass: { token: string; expiresAt: string; sharedScopes?: string[] };
      }>(`/api/patient/${patient.id}/qr-pass`, {
        method: 'POST',
        body: JSON.stringify({ expiryMinutes: customExpiry, sharedScopes: customScopes })
      });
      setActiveQrPass(res.pass);
      const qrPayload = JSON.stringify({
        caretrailPass: res.pass.token,
        patientId: patient.id,
        name: patient.name,
        sharedScopes: customScopes,
        allergies: allergies.map((a) => a.substance),
        expiresAt: res.pass.expiresAt
      });
      const url = await QRCode.toDataURL(qrPayload, { width: 220, margin: 2 });
      setQrDataUrl(url);
      setShowQrModal(true);
      onToast('Doctor Share Link & QR Pass generated', 'success');
      onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'error');
    }
  };

  const revokeShareAccess = async () => {
    try {
      await apiFetch(`/api/patient/${patient.id}/qr-pass/revoke-all`, { method: 'POST' });
      setActiveQrPass(null);
      setQrDataUrl('');
      onToast('All temporary doctor access links & QR passes revoked', 'info');
      onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'error');
    }
  };

  const handleMedTrackerAction = async (
    medName: string,
    patch: { status?: 'TAKEN' | 'SKIPPED' | 'PENDING'; reminderEnabled?: boolean }
  ) => {
    try {
      await apiFetch(`/api/patient/${patient.id}/medication-log`, {
        method: 'PATCH',
        body: JSON.stringify({ medName, ...patch })
      });
      onToast(
        patch.status
          ? `${medName} marked ${patch.status}`
          : `Reminder ${patch.reminderEnabled ? 'enabled' : 'muted'} for ${medName}`,
        patch.status === 'SKIPPED' ? 'info' : 'success'
      );
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'error');
    }
  };

  const handleQuickOcrFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQuickOcrBusy(true);
    setQuickOcrConfirmed(false);
    try {
      let imageBase64 = '';
      let imageMimeType = '';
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
      }
      const res = await apiFetch<any>(`/api/patient/${patient.id}/ocr-extract`, {
        method: 'POST',
        body: JSON.stringify({ fileName: file.name, imageBase64, imageMimeType })
      });
      setQuickOcrDraft({ ...res.draft, preCheckAlerts: res.preCheckAlerts || [] });
      onToast(`OCR extracted "${file.name}" — please confirm before saving`, 'info');
    } catch (err) {
      onToast((err as Error).message, 'error');
    } finally {
      setQuickOcrBusy(false);
    }
  };

  const handleSaveQuickOcr = async () => {
    if (!quickOcrDraft || !quickOcrConfirmed) {
      onToast('Tick confirmation checkbox before saving OCR record', 'error');
      return;
    }
    try {
      await apiFetch(`/api/patient/${patient.id}/memories`, {
        method: 'POST',
        body: JSON.stringify({ ...quickOcrDraft, sourceType: 'ocr', confirmed: true })
      });
      setQuickOcrDraft(null);
      setQuickOcrConfirmed(false);
      onToast('Confirmed OCR record saved to timeline!', 'success');
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'error');
    }
  };

  const copyPortableSummary = () => {
    const summary = [
      `CareTrail 30s Summary: ${patient.name} (${patient.age}y ${patient.gender}, Blood ${patient.bloodGroup})`,
      `ALLERGIES: ${allergies.map((a) => `${a.substance} [${a.sourceHospital}, ${a.recordedDate}]`).join('; ')}`,
      `ACTIVE MEDS: ${activeMedicines.map((m) => `${m.name} (${m.dose})`).join(', ')}`,
      `NEWEST REPORTS: ${reports
        .filter((r) => r.isNewest)
        .map((r) => `${r.name}: ${r.result} (${r.hospital}, ${r.date})`)
        .join(' | ')}`
    ].join('\n');
    navigator.clipboard?.writeText(summary);
    onToast('Portable 30s clinical summary copied for WhatsApp / OPD', 'success');
  };

  const handleAddBpReading = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBp.trim()) return;
    setVitals((prev) => [
      { label: 'Blood Pressure (Latest)', value: newBp.trim(), note: 'Logged today', hospital: 'Patient / Caregiver' },
      ...prev.filter((v) => !v.label.includes('Blood Pressure'))
    ]);
    setNewBp('');
    onToast('Blood pressure reading added to trend tracker', 'success');
  };

  const scrollToAiBox = () => {
    const el = document.getElementById('caretrail-ai-box');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const lowRefillMeds = activeMedicines.filter((m) => (m.daysRemaining ?? 99) <= 7);

  const getTimingCue = (medName: string, dose: string) => {
    const lower = `${medName} ${dose}`.toLowerCase();
    if (lower.includes('metformin')) return 'Morning & Night (After Meals)';
    if (lower.includes('telmisartan')) return 'Morning (Before/After Breakfast)';
    if (lower.includes('atorvastatin')) return 'Night at Bedtime (HS)';
    if (lower.includes('levothyroxine')) return 'Early Morning (Empty Stomach)';
    if (lower.includes('inhaler')) return 'SOS / Rinse Mouth After Puffs';
    return dose;
  };

  return (
    <div className="space-y-6">
      {/* 1. Clean Patient Identity Card (Uncluttered — Actions Moved to Separate Action Center Box) */}
      <section className="neo-card neo-card-cream p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 font-medium tabular-nums">
              <span className="rounded-md border border-slate-950 bg-emerald-200 px-2 py-0.5 text-[11px] font-black text-slate-950">
                {relationLabel || 'Primary Profile'}
              </span>
              <span className="font-mono text-teal-800 font-bold">ABHA {patient.abhaId}</span>
              <span aria-hidden="true">·</span>
              <span>{t.syntheticBadge}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
              {patient.name}
            </h1>
            <p className="text-sm text-slate-700 tabular-nums">
              {patient.age} yrs · {patient.gender} · Blood Group{' '}
              <strong className="text-rose-700">{patient.bloodGroup}</strong> · Continuity across{' '}
              <strong className="text-slate-950">
                SSKM → NRS → Calcutta Medical College → Private Clinics
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="rounded-xl border-2 border-slate-950 bg-white px-3.5 py-2 text-center shadow-[2px_2px_0px_#0f172a]">
              <p className="text-[10px] font-black uppercase text-slate-500">Allergies</p>
              <p className="text-base font-black text-rose-600 tabular-nums">{allergies.length}</p>
            </div>
            <div className="rounded-xl border-2 border-slate-950 bg-white px-3.5 py-2 text-center shadow-[2px_2px_0px_#0f172a]">
              <p className="text-[10px] font-black uppercase text-slate-500">Linked Visits</p>
              <p className="text-base font-black text-indigo-700 tabular-nums">{memories.length}</p>
            </div>
            <div className="rounded-xl border-2 border-slate-950 bg-white px-3.5 py-2 text-center shadow-[2px_2px_0px_#0f172a]">
              <p className="text-[10px] font-black uppercase text-slate-500">Active Meds</p>
              <p className="text-base font-black text-teal-700 tabular-nums">{activeMedicines.length}</p>
            </div>
          </div>
        </div>

        {/* Inline Quick OCR Upload Strip */}
        <div className="mt-5 neo-card-sm neo-card-yellow p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-slate-950 bg-pink-400 text-slate-950 shrink-0">
              <Camera className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-amber-950">
                Quick Prescription & Lab Slip OCR
              </p>
              <p className="text-xs text-amber-900">
                Snap or upload a slip right here for instant extraction & allergy pre-check before saving.
              </p>
            </div>
          </div>
          <label className="neo-btn inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black btn-capture cursor-pointer shrink-0">
            <Camera className="h-3.5 w-3.5" />
            <span>{quickOcrBusy ? 'Running OCR...' : 'Upload Slip (OCR)'}</span>
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={handleQuickOcrFile}
              className="sr-only"
            />
          </label>
        </div>

        {quickOcrDraft && (
          <div className="mt-4 rounded-xl border-2 border-slate-950 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-slate-900">
                OCR Draft Extracted — Confirmation Required ({quickOcrDraft.hospital})
              </p>
              <button
                type="button"
                onClick={() => setQuickOcrDraft(null)}
                className="text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Dismiss
              </button>
            </div>
            <p className="text-xs text-slate-700">
              <strong>Diagnosis:</strong> {quickOcrDraft.diagnosis} ·{' '}
              <strong>Medicines:</strong>{' '}
              {(quickOcrDraft.medicines || []).map((m: any) => m.name).join(', ') || 'None'}
            </p>
            {quickOcrDraft.preCheckAlerts?.map((al: any, i: number) => (
              <div key={i} className="rounded-lg bg-rose-50 border border-rose-300 p-2.5 text-xs font-bold text-rose-900">
                {al.message}
              </div>
            ))}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={quickOcrConfirmed}
                  onChange={(e) => setQuickOcrConfirmed(e.target.checked)}
                  className="h-4 w-4 accent-teal-600"
                />
                I confirm these OCR fields are accurate
              </label>
              <button
                type="button"
                onClick={handleSaveQuickOcr}
                className="neo-btn rounded-xl px-4 py-2 text-xs font-black btn-save"
              >
                {t.actions.confirmSave}
              </button>
            </div>
          </div>
        )}

        {safetyAlerts.length > 0 && (
          <div className="mt-4 rounded-xl border-2 border-slate-950 bg-rose-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-black text-rose-950">{safetyAlerts[0].message}</p>
                <p className="text-xs font-semibold text-rose-900 mt-0.5">
                  Cause-and-Effect Link: Earlier allergy record automatically protects subsequent prescriptions.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('briefing')}
              className="neo-btn rounded-xl px-4 py-2 text-xs font-black btn-emergency shrink-0"
            >
              Inspect in 30s Briefing
            </button>
          </div>
        )}
      </section>

      {/* 2. Separate Quick Actions Box (Moved out of crowded top bar so every button is clear & easy to find) */}
      <section aria-label="Quick Actions Center" className="neo-card bg-white overflow-hidden">
        <div className="bg-indigo-200 px-5 py-3 border-b-2 border-slate-950 flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
            <Zap className="h-4 w-4 text-slate-950" />
            Quick Actions & Patient Controls
          </h2>
          <span className="text-[11px] font-bold text-slate-800">1-Click Tools</span>
        </div>

        <div className="p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          <button
            type="button"
            onClick={() => generateQrPass()}
            className="neo-btn flex flex-col items-center justify-center gap-1.5 rounded-xl p-3 text-center text-xs font-black btn-qr"
          >
            <QrCode className="h-4 w-4" />
            <span>Doctor Share / QR</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('capture')}
            className="neo-btn flex flex-col items-center justify-center gap-1.5 rounded-xl p-3 text-center text-xs font-black btn-capture"
          >
            <Camera className="h-4 w-4" />
            <span>Scan Rx / Voice</span>
          </button>

          <button
            type="button"
            onClick={scrollToAiBox}
            className="neo-btn flex flex-col items-center justify-center gap-1.5 rounded-xl p-3 text-center text-xs font-black btn-ai"
          >
            <Sparkles className="h-4 w-4" />
            <span>AI Chat & Reports</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCaregiverMode(!caregiverMode);
              onToast(
                !caregiverMode ? 'Caregiver Family View enabled' : 'Standard Patient View restored',
                'info'
              );
            }}
            className={`neo-btn flex flex-col items-center justify-center gap-1.5 rounded-xl p-3 text-center text-xs font-black ${
              caregiverMode ? 'btn-whatsapp ring-2 ring-slate-950' : 'btn-save'
            }`}
          >
            <HeartHandshake className="h-4 w-4" />
            <span>Caregiver: {caregiverMode ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('briefing')}
            className="neo-btn flex flex-col items-center justify-center gap-1.5 rounded-xl p-3 text-center text-xs font-black btn-briefing"
          >
            <Stethoscope className="h-4 w-4" />
            <span>30s Doctor View</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTranslator(!showTranslator)}
            className="neo-btn flex flex-col items-center justify-center gap-1.5 rounded-xl p-3 text-center text-xs font-black btn-pharmacy"
          >
            <BookOpenCheck className="h-4 w-4" />
            <span>Med Glossary</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('demo')}
            className="neo-btn flex flex-col items-center justify-center gap-1.5 rounded-xl p-3 text-center text-xs font-black btn-demo"
          >
            <PlayCircle className="h-4 w-4" />
            <span>{t.actions.watchDemo}</span>
          </button>

          <button
            type="button"
            onClick={() => onResetDemo()}
            disabled={isResetting}
            className="neo-btn flex flex-col items-center justify-center gap-1.5 rounded-xl p-3 text-center text-xs font-black btn-cloud disabled:opacity-60"
          >
            <RotateCcw className={`h-4 w-4 ${isResetting ? 'animate-spin' : ''}`} />
            <span>{t.actions.resetDemo}</span>
          </button>
        </div>

        <div className="px-4 sm:px-5 pb-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
          <p className="text-xs font-semibold text-slate-600">
            Need a quick text summary for WhatsApp or OPD desk?
          </p>
          <button
            type="button"
            onClick={copyPortableSummary}
            className="neo-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black bg-[#fff9e6] hover:bg-amber-100 text-slate-950"
          >
            <ClipboardCopy className="h-3.5 w-3.5" />
            Copy 30s Summary
          </button>
        </div>
      </section>

      {/* 3. Live Animated Counters, Interactive Continuity Graph & Moving Charts */}
      <CareTrailLiveChartsAndGraph
        context={context}
        onToast={onToast}
        onOpenBriefing={() => onNavigate('briefing')}
      />

      {/* Plain-Language Multilingual Medical Term Translator */}
      {showTranslator && (
        <section className="neo-card bg-amber-50 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <BookOpenCheck className="h-5 w-5 text-amber-700" />
              {t.timeline.glossaryTitle} ({lang.toUpperCase()})
            </h2>
            <button
              type="button"
              onClick={() => setShowTranslator(false)}
              className="text-xs font-bold text-slate-700 hover:text-slate-950 px-2.5 py-1 rounded-lg bg-white border border-slate-950"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {PLAIN_MEDICAL_GLOSSARY.map((item) => (
              <div key={item.term} className="rounded-xl bg-white p-4 border-2 border-slate-950">
                <p className="text-xs font-extrabold text-indigo-700">{item.term}</p>
                <p className="text-sm text-slate-800 mt-1 leading-relaxed">{item[lang] || item.en}</p>
                {lang !== 'en' && (
                  <p className="text-xs text-slate-500 mt-1">Clinical EN: {item.en}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. 3-Column Operational Readiness Row */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Card 1: Follow-Up & Refill Readiness */}
        <RevealBlock delayMs={0}>
          <div className="h-full neo-card bg-white overflow-hidden">
            <div className="flex items-center justify-between bg-emerald-300 px-5 py-3.5 border-b-2 border-slate-950">
              <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
                <CalendarClock className="h-5 w-5 text-slate-950 shrink-0" />
                {t.timeline.followUpTitle}
              </h2>
              {caregiverMode && (
                <span className="text-[11px] font-black text-slate-950 bg-white px-2 py-0.5 rounded border border-slate-950">
                  FAMILY
                </span>
              )}
            </div>
            <div className="p-5 space-y-2.5 divide-y-2 divide-slate-900/10">
              {upcomingFollowUps.slice(0, 2).map((fu) => (
                <div key={fu.memoryId} className="pt-2.5 first:pt-0">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900 tabular-nums">
                    <span>{fu.hospital}</span>
                    <span className="text-emerald-800 font-mono">{fu.followUpDate}</span>
                  </div>
                  <p className="text-xs text-slate-700 mt-0.5">
                    {fu.doctor} · {fu.reason}
                  </p>
                </div>
              ))}

              {lowRefillMeds.map((m, idx) => (
                <div key={idx} className="pt-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900">{m.name}</p>
                    <p className="text-xs text-slate-600">{m.dose}</p>
                  </div>
                  <span className="font-mono text-xs font-extrabold text-slate-950 bg-amber-300 border border-slate-950 px-2 py-0.5 rounded-md tabular-nums shrink-0">
                    {m.daysRemaining}d left
                  </span>
                </div>
              ))}
            </div>
          </div>
        </RevealBlock>

        {/* Card 2: Before You Walk In */}
        <RevealBlock delayMs={140}>
          <div className="h-full neo-card bg-white overflow-hidden">
            <div className="bg-amber-300 px-5 py-3.5 border-b-2 border-slate-950">
              <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-slate-950 shrink-0" />
                {t.timeline.checklistTitle}
              </h2>
            </div>
            <div className="p-5 space-y-2 text-xs">
              {[
                {
                  key: 'allergies' as const,
                  label: `Allergies verified (${allergies.map((a) => a.substance).join(', ') || 'None'})`
                },
                {
                  key: 'meds' as const,
                  label: `Active medications reviewed (${activeMedicines.length} active)`
                },
                {
                  key: 'newest' as const,
                  label: `Newest lab reports marked (${reports.filter((r) => r.isNewest).length} active)`
                },
                {
                  key: 'consent' as const,
                  label: 'Hospital consent & QR pass ready'
                }
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2.5 rounded-xl bg-slate-50 border border-slate-300 px-3 py-2.5 cursor-pointer hover:bg-amber-50"
                >
                  <input
                    type="checkbox"
                    checked={checkedChecklist[item.key]}
                    onChange={(e) =>
                      setCheckedChecklist({ ...checkedChecklist, [item.key]: e.target.checked })
                    }
                    className="h-4 w-4 accent-indigo-600 rounded"
                  />
                  <span className="font-semibold text-slate-800">{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        </RevealBlock>

        {/* Card 3: Newest Report Wins */}
        <RevealBlock delayMs={280}>
          <div className="h-full neo-card bg-white overflow-hidden">
            <div className="bg-sky-300 px-5 py-3.5 border-b-2 border-slate-950">
              <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
                <FlaskConical className="h-5 w-5 text-slate-950 shrink-0" />
                {t.timeline.newestTitle}
              </h2>
            </div>
            <div className="p-5 divide-y-2 divide-slate-900/10 max-h-60 overflow-y-auto">
              {reports.map((rep) => (
                <div
                  key={rep.id}
                  className={`py-2.5 first:pt-0 text-xs ${rep.isNewest ? '' : 'opacity-65'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{rep.name}</span>
                    <span
                      className={`font-mono text-[11px] font-bold ${
                        rep.isNewest ? 'text-sky-700' : 'text-slate-500'
                      }`}
                    >
                      {rep.isNewest ? 'NEWEST' : 'SUPERSEDED'}
                    </span>
                  </div>
                  <p className="text-slate-800 mt-0.5 tabular-nums">{rep.result}</p>
                  <p className="text-[11px] text-slate-600 tabular-nums">
                    {rep.hospital} · {rep.date}
                  </p>
                  {rep.supersededBy && (
                    <p className="text-[11px] font-semibold text-indigo-700 mt-0.5">
                      Superseded by {rep.supersededBy.hospital} ({rep.supersededBy.date})
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* 5. Vitals Snapshot + Interactive Smart Medication Tracker */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <RevealBlock delayMs={0}>
          <div className="h-full neo-card neo-card-cream overflow-hidden">
            <div className="bg-pink-300 px-5 py-3.5 border-b-2 border-slate-950 flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
                <Activity className="h-5 w-5 text-slate-950" />
                Vitals Snapshot & Quick BP Log
              </h2>
              <span className="text-xs font-black text-slate-950">Trend Analyzer</span>
            </div>
            <div className="p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {vitals.map((v, i) => (
                  <div key={i} className="neo-card-sm bg-white p-3">
                    <p className="text-[11px] font-bold text-slate-600">{v.label}</p>
                    <p className="text-base font-black text-slate-950 mt-0.5 tabular-nums">{v.value}</p>
                    <p className="text-[11px] font-bold text-emerald-700 mt-0.5">{v.note}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddBpReading} className="flex gap-2 pt-1">
                <label htmlFor="quick-bp-input" className="sr-only">
                  Log new BP reading
                </label>
                <input
                  id="quick-bp-input"
                  type="text"
                  value={newBp}
                  onChange={(e) => setNewBp(e.target.value)}
                  placeholder="Log today's BP (e.g. 128/82 mmHg)..."
                  className="flex-1 rounded-xl border-2 border-slate-950 bg-white px-3 py-2 text-xs font-semibold"
                />
                <button type="submit" className="neo-btn rounded-xl px-3.5 py-2 text-xs font-extrabold btn-qr shrink-0">
                  Log Vital
                </button>
              </form>
            </div>
          </div>
        </RevealBlock>

        {/* Smart Medication Tracker (Schedule, Dose Reminders, Taken/Skipped, Refill & Expiry Alerts) */}
        <RevealBlock delayMs={150}>
          <div className="h-full neo-card bg-white overflow-hidden">
            <div className="bg-teal-300 px-5 py-3.5 border-b-2 border-slate-950 flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
                <Clock className="h-5 w-5 text-slate-950" />
                Smart Medication Tracker
              </h2>
              <span className="text-xs font-black text-slate-950">{activeMedicines.length} Active</span>
            </div>
            <div className="p-5 space-y-2.5 max-h-80 overflow-y-auto">
              {activeMedicines.map((med, i) => {
                const log = medicationLogs[med.name];
                const status = log?.status || 'PENDING';
                const reminderOn = log?.reminderEnabled ?? true;
                const lowRefill = (med.daysRemaining ?? 99) <= 7;
                return (
                  <div
                    key={i}
                    className="neo-card-sm bg-[#fff9e6] p-3 space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-black text-slate-950">{med.name}</p>
                          {lowRefill && (
                            <span className="rounded bg-amber-300 border border-slate-950 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
                              Refill in {med.daysRemaining}d
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-semibold text-indigo-800">
                          {getTimingCue(med.name, med.dose)} · {med.hospital}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleMedTrackerAction(med.name, { reminderEnabled: !reminderOn })
                        }
                        className={`inline-flex items-center gap-1 rounded-lg border border-slate-950 px-2 py-1 text-[10px] font-black ${
                          reminderOn ? 'bg-amber-200 text-slate-950' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        <Bell className="h-3 w-3" />
                        {reminderOn ? 'Reminder ON' : 'Muted'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-900/10">
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                          status === 'TAKEN'
                            ? 'bg-emerald-300 text-slate-950'
                            : status === 'SKIPPED'
                            ? 'bg-rose-200 text-rose-950'
                            : 'bg-white border border-slate-300 text-slate-700'
                        }`}
                      >
                        Today: {status}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleMedTrackerAction(med.name, { status: 'TAKEN' })}
                          className={`inline-flex items-center gap-1 rounded-lg border border-slate-950 px-2.5 py-1 text-[11px] font-black ${
                            status === 'TAKEN' ? 'bg-emerald-400 text-slate-950' : 'bg-white hover:bg-emerald-100'
                          }`}
                        >
                          <Check className="h-3 w-3" /> Taken
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMedTrackerAction(med.name, { status: 'SKIPPED' })}
                          className={`inline-flex items-center gap-1 rounded-lg border border-slate-950 px-2.5 py-1 text-[11px] font-black ${
                            status === 'SKIPPED' ? 'bg-rose-300 text-slate-950' : 'bg-white hover:bg-rose-100'
                          }`}
                        >
                          <Ban className="h-3 w-3" /> Skip
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* Caregiver Medication Schedule */}
      {caregiverMode && (
        <RevealBlock delayMs={50}>
          <section className="neo-card bg-emerald-50 p-5">
            <h2 className="text-base sm:text-lg font-extrabold text-emerald-950 flex items-center gap-2 mb-3">
              <Pill className="h-5 w-5 text-emerald-700" />
              Caregiver Daily Medicine & Dose Schedule
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeMedicines.map((med, i) => (
                <div key={i} className="rounded-xl bg-white p-4 border-2 border-slate-950">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">{med.name}</span>
                    <span className="text-[11px] font-bold text-emerald-700">ACTIVE</span>
                  </div>
                  <p className="text-xs font-semibold text-indigo-700 mt-1">{med.dose}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {med.hospital} · {med.visitDate}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </RevealBlock>
      )}

      {/* 6. Longitudinal Smart Medical Timeline (Clickable cards open full structured medical document) */}
      <section className="neo-card bg-white overflow-hidden">
        <div className="bg-[#fff9e6] px-5 sm:px-6 py-4 border-b-2 border-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
              <Building2 className="h-5 w-5 text-slate-950" />
              {t.timeline.timelineTitle}
            </h2>
            <p className="text-xs font-semibold text-slate-700">
              Click any event card to inspect its original medical document · SSKM, NRS, Medical College & Private
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('capture')}
            className="neo-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold btn-capture shrink-0"
          >
            <Plus className="h-4 w-4" />
            {t.timeline.addVisit}
          </button>
        </div>

        <div className="p-5 sm:p-6">
          <div className="mb-6 rounded-xl border-2 border-slate-950 bg-slate-900 text-white p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <ArrowRightLeft className="h-5 w-5 text-amber-300 shrink-0" />
              <p className="text-xs leading-relaxed">
                <strong className="text-amber-300">Timeline Diff Link: </strong>
                {allergies[0]?.sourceHospital || 'Primary'} {allergies[0]?.substance || 'Allergy'} (
                {allergies[0]?.recordedDate || 'Earlier'}) → automatically cross-checked at{' '}
                <strong className="text-pink-300">Subsequent Clinics</strong> &{' '}
                <strong className="text-sky-300">Pharmacy Dispense</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('whatsapp')}
              className="neo-btn rounded-xl px-3.5 py-2 text-xs font-extrabold btn-pharmacy shrink-0"
            >
              Test Pharmacy Clash Check
            </button>
          </div>

          {memories.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-slate-950 bg-[#fff9e6] p-8 text-center">
              <p className="text-sm font-bold text-slate-700">No visits stored in this memory space</p>
              <p className="text-xs text-slate-500 mt-1">
                Add a new visit via Capture Studio or restore synthetic demo records.
              </p>
            </div>
          ) : (
            <div className="relative space-y-5 before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-950">
              {memories.map((mem, idx) => (
                <RevealBlock key={mem.id} delayMs={idx * 90}>
                  <div className="relative pl-9">
                    <div
                      className={`absolute left-1.5 top-5 h-4 w-4 rounded-full border-2 border-slate-950 ${
                        idx === 0 ? 'bg-emerald-400' : idx % 2 === 1 ? 'bg-amber-300' : 'bg-pink-400'
                      }`}
                    />
                    <div
                      className={`neo-card-sm p-4 transition-colors ${
                        idx === 0
                          ? 'bg-emerald-50'
                          : idx % 2 === 1
                          ? 'bg-sky-50'
                          : 'bg-[#fff9e6]'
                      }`}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded border border-slate-950 bg-white px-2 py-0.5 text-[10px] font-black uppercase text-slate-950">
                              {mem.visitCategory || 'Hospital Visit'}
                            </span>
                            <p className="text-xs font-mono text-teal-700 font-semibold tabular-nums">
                              {mem.visitDate} · {mem.sourceType?.toUpperCase()} CONFIRMED
                            </p>
                          </div>
                          <h3 className="text-base font-extrabold text-slate-900 mt-1">
                            {mem.hospital} — {mem.department}
                          </h3>
                          <p className="text-xs text-slate-600">{mem.doctor}</p>
                        </div>

                        <div className="flex flex-col items-end gap-1.5">
                          <span className="text-xs font-bold text-indigo-800">{mem.diagnosis}</span>
                          <button
                            type="button"
                            onClick={() => setSelectedVisitDoc(mem)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-950 bg-white hover:bg-amber-100 px-2.5 py-1 text-[11px] font-black text-slate-950"
                          >
                            <FileText className="h-3 w-3" /> Open Document
                          </button>
                        </div>
                      </div>

                      <p className="mt-2.5 text-sm text-slate-700 leading-relaxed">{mem.notes}</p>

                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                        {(mem.medicines || []).map((m, mIdx) => (
                          <span
                            key={mIdx}
                            className={`inline-flex items-center gap-1 font-semibold ${
                              m.status === 'STOPPED' ? 'text-rose-700 line-through' : 'text-teal-900'
                            }`}
                          >
                            <Pill className="h-3.5 w-3.5 shrink-0" />
                            {m.name} ({m.dose})
                          </span>
                        ))}
                        {(mem.tests || []).map((tst) => (
                          <span
                            key={tst.id}
                            className="inline-flex items-center gap-1 font-semibold text-sky-900"
                          >
                            <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                            {tst.name}: {tst.result}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </RevealBlock>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 7. Dedicated Standalone AI Chat & Report Explainer Box */}
      <AiAssistantBox
        patientId={patient.id}
        lang={lang}
        reports={reports}
        onNavigate={onNavigate}
        onToast={onToast}
      />

      {/* 8. Dedicated Cloud Storage & Family Health Vault Box */}
      <CloudStorageVaultBox
        context={context}
        onSwitchPatient={onSwitchPatient}
        onRefresh={onRefresh}
        onToast={onToast}
      />

      {/* Visit Document Viewer Modal */}
      {selectedVisitDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Medical Document ${selectedVisitDoc.hospital}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-lg neo-card bg-[#fff9e6] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b-2 border-slate-950 pb-3">
              <div>
                <span className="rounded border border-slate-950 bg-amber-300 px-2 py-0.5 text-[10px] font-black uppercase">
                  {selectedVisitDoc.visitCategory || 'Hospital Visit'}
                </span>
                <h3 className="text-lg font-black text-slate-950 mt-1">
                  {selectedVisitDoc.hospital}
                </h3>
                <p className="text-xs font-bold text-slate-600">
                  {selectedVisitDoc.department} · {selectedVisitDoc.doctor} · {selectedVisitDoc.visitDate}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close document"
                onClick={() => setSelectedVisitDoc(null)}
                className="rounded-lg border-2 border-slate-950 bg-white p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border-2 border-slate-950 bg-white p-4 space-y-2.5 text-xs">
              <p>
                <strong>Patient:</strong> {patient.name} ({patient.age}y {patient.gender}, ABHA {patient.abhaId})
              </p>
              <p>
                <strong>Reason:</strong> {selectedVisitDoc.reason}
              </p>
              <p>
                <strong>Diagnosis:</strong> {selectedVisitDoc.diagnosis}
              </p>
              <p className="text-slate-700 leading-relaxed">
                <strong>Clinical Notes:</strong> {selectedVisitDoc.notes}
              </p>
              {(selectedVisitDoc.medicines || []).length > 0 && (
                <div>
                  <p className="font-black text-slate-950 mb-1">Prescribed Medicines:</p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {selectedVisitDoc.medicines.map((m, idx) => (
                      <li key={idx}>
                        {m.name} — {m.dose} ({m.status})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {(selectedVisitDoc.tests || []).length > 0 && (
                <div>
                  <p className="font-black text-slate-950 mb-1">Lab / Diagnostic Reports:</p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {selectedVisitDoc.tests.map((tst) => (
                      <li key={tst.id}>
                        {tst.name}: {tst.result}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="neo-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black btn-qr"
              >
                <Printer className="h-3.5 w-3.5" /> Print Document
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced One-Click Doctor Sharing & QR Pass Modal */}
      {showQrModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="CareTrail One-Click Doctor Sharing"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="w-full max-w-lg neo-card bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-950 flex items-center gap-2">
                <QrCode className="h-5 w-5 text-violet-600" />
                One-Click Doctor Sharing & QR Pass
              </h3>
              <button
                type="button"
                aria-label="Close QR Modal"
                onClick={() => setShowQrModal(false)}
                className="rounded-lg border border-slate-950 p-1.5 text-slate-700 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Granular Record Selection + Expiry */}
            <div className="rounded-xl border-2 border-slate-950 bg-[#fff9e6] p-3.5 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-black text-slate-950">Select Records to Share:</span>
                <select
                  aria-label="Share link expiry"
                  value={shareExpiryMins}
                  onChange={(e) => {
                    const nextMins = Number(e.target.value);
                    setShareExpiryMins(nextMins);
                    generateQrPass(nextMins, shareScopes);
                  }}
                  className="rounded-lg border border-slate-950 bg-white px-2.5 py-1 font-bold"
                >
                  <option value={15}>Expires in 15 mins</option>
                  <option value={60}>Expires in 1 hour</option>
                  <option value={1440}>Expires in 24 hours</option>
                </select>
              </div>
              <div className="flex flex-wrap gap-2">
                {['Allergies', 'Active Meds', 'Newest Labs', 'Visit Timeline'].map((scope) => {
                  const checked = shareScopes.includes(scope);
                  return (
                    <label
                      key={scope}
                      className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-950 px-2.5 py-1 font-bold cursor-pointer ${
                        checked ? 'bg-emerald-200 text-slate-950' : 'bg-white text-slate-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const next = checked
                            ? shareScopes.filter((s) => s !== scope)
                            : [...shareScopes, scope];
                          setShareScopes(next);
                        }}
                        className="accent-teal-700"
                      />
                      {scope}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border-2 border-dashed border-violet-400 bg-violet-50/50 p-4 text-center">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="CareTrail QR Consent Pass"
                  className="mx-auto h-40 w-40 rounded-lg bg-white p-2 border-2 border-slate-950"
                />
              ) : (
                <div className="mx-auto h-40 w-40 flex items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-500">
                  Access Revoked
                </div>
              )}
              <p className="mt-2.5 text-sm font-black text-slate-950">{patient.name}</p>
              <p className="text-xs font-mono font-bold text-violet-700">
                {activeQrPass?.token || 'NO ACTIVE TOKEN'}
              </p>
              {activeQrPass && (
                <p className="text-[11px] text-slate-600 tabular-nums mt-0.5">
                  Scopes: {(activeQrPass.sharedScopes || shareScopes).join(', ')} · Expires{' '}
                  {new Date(activeQrPass.expiresAt).toLocaleTimeString()}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2 justify-between no-print">
              <button
                type="button"
                onClick={revokeShareAccess}
                className="neo-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black btn-emergency"
              >
                <ShieldOff className="h-3.5 w-3.5" /> Revoke Access
              </button>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const link = `${window.location.origin}/?qr=${activeQrPass?.token || ''}`;
                    navigator.clipboard?.writeText(link);
                    onToast('Temporary doctor share link copied', 'success');
                  }}
                  className="neo-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black btn-pharmacy"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy Link
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="neo-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black btn-qr"
                >
                  <Printer className="h-3.5 w-3.5" /> Print
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowQrModal(false);
                    onNavigate('briefing');
                  }}
                  className="neo-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black btn-briefing"
                >
                  Open Briefing →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
