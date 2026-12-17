import React, { useState } from 'react';
import {
  ShieldCheck,
  Cloud,
  Download,
  Trash2,
  Cpu,
  Star,
  RotateCcw,
  Lock,
  Database
} from 'lucide-react';
import { LANGUAGES, type TranslationBundle } from '../i18n/translations.ts';
import {
  apiFetch,
  exportAsJsonFile,
  exportVisitsAsCsv,
  useScrollReveal
} from '../utils/helpers.ts';
import type { LangCode, PatientContext } from '../types.ts';

interface SettingsPrivacyCloudViewProps {
  context: PatientContext;
  lang: LangCode;
  setLang: (lang: LangCode) => void;
  t: TranslationBundle;
  onToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
  onRefresh: () => Promise<void> | void;
  onResetDemo: () => Promise<void> | void;
}

export default function SettingsPrivacyCloudView({
  context,
  lang,
  setLang,
  t,
  onToast,
  onRefresh,
  onResetDemo
}: SettingsPrivacyCloudViewProps) {
  const [confirmForget, setConfirmForget] = useState(false);
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState(['30s Briefing Clear', 'Allergy Catch']);
  const [comment, setComment] = useState('');
  const [dataFilter, setDataFilter] = useState('');
  const [revealRef, visible] = useScrollReveal();

  const { patient, consents, settings, memories, reviews } = context;

  const toggleConsent = async (consentId: string, allowed: boolean) => {
    try {
      await apiFetch(`/api/patient/${patient.id}/consent`, {
        method: 'PATCH',
        body: JSON.stringify({ consentId, allowed })
      });
      onToast(`Hospital consent ${allowed ? 'granted' : 'revoked'}`, 'success');
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'error');
    }
  };

  const revokeAllQr = async () => {
    try {
      await apiFetch(`/api/patient/${patient.id}/qr-pass/revoke-all`, { method: 'POST' });
      onToast('All active QR Consent Passes revoked', 'info');
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'error');
    }
  };

  const triggerCloudSync = async () => {
    try {
      await apiFetch(`/api/patient/${patient.id}/cloud-sync`, { method: 'POST' });
      onToast('Encrypted Health Bundle synced to Cloud Vault', 'success');
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'error');
    }
  };

  const updateSettings = async (patch: Record<string, unknown>) => {
    try {
      await apiFetch(`/api/patient/${patient.id}/settings`, {
        method: 'PATCH',
        body: JSON.stringify(patch)
      });
      onToast('Settings updated', 'success');
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'error');
    }
  };

  const handleForgetSpace = async () => {
    try {
      await apiFetch(`/api/patient/${patient.id}/forget-space`, { method: 'POST' });
      setConfirmForget(false);
      onToast('Patient Memory Space wiped cleanly', 'info');
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'error');
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/api/patient/${patient.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, tags: selectedTags, comment })
      });
      setComment('');
      onToast('Thank you! Feedback recorded.', 'success');
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'error');
    }
  };

  const filteredMemories = memories.filter((m) =>
    JSON.stringify(m).toLowerCase().includes(dataFilter.toLowerCase())
  );

  return (
    <div
      ref={revealRef}
      className={`reveal-section ${visible ? 'is-visible' : ''} space-y-6`}
    >
      {/* Privacy, Consent & Forget Space */}
      <section className="neo-card neo-card-cream p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-teal-600" />
              {t.settings.privacyTitle}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Synthetic Test-Data Mode Active · Per-hospital access toggles & instant QR revocation
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={revokeAllQr}
              className="rounded-xl px-3.5 py-2 text-xs font-bold btn-qr"
            >
              Revoke All QR Passes
            </button>
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold btn-cloud"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Data
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {consents.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{c.hospital}</p>
                <p className="text-[11px] text-slate-500">Scope: {c.scope}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleConsent(c.id, !c.allowed)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                  c.allowed ? 'btn-save' : 'bg-slate-300 text-slate-800'
                }`}
              >
                {c.allowed ? 'Consent ON' : 'Revoked'}
              </button>
            </div>
          ))}
        </div>

        <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-extrabold text-rose-950">
              Delete History / Wipe Patient Memory Space
            </p>
            <p className="text-xs text-rose-800">
              Clears all visits, allergies, and active passes for {patient.name}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmForget(true)}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold btn-emergency shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            Delete Memory Space
          </button>
        </div>
      </section>

      {/* Cloud Storage & AI/Capture Settings */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="neo-card bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
              <Cloud className="h-5 w-5 text-cyan-700" />
              {t.settings.cloudTitle}
            </h2>
            <span className="font-mono text-xs font-bold text-cyan-700">
              {settings.cloudSync?.connected ? 'CONNECTED' : 'OFFLINE'}
            </span>
          </div>

          <div className="rounded-xl bg-cyan-50/60 border border-cyan-200 p-3.5 text-xs space-y-1 tabular-nums">
            <p className="font-bold text-slate-900">{settings.cloudSync?.provider}</p>
            <p className="text-slate-600">
              Sync Frequency: {settings.cloudSync?.frequency} · Bundles:{' '}
              {settings.cloudSync?.totalEncryptedBundles}
            </p>
            <p className="text-slate-500">
              Last Synced: {new Date(settings.cloudSync?.lastSyncedAt).toLocaleString()}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={triggerCloudSync}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold btn-cloud"
            >
              <Cloud className="h-4 w-4" />
              Sync Encrypted Vault Now
            </button>
            <button
              type="button"
              onClick={() => {
                exportAsJsonFile('caretrail-patient-bundle.json', context);
                onToast('JSON health record downloaded', 'success');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold btn-save"
            >
              <Download className="h-4 w-4" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => {
                exportVisitsAsCsv(memories);
                onToast('CSV visits table downloaded', 'success');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold btn-pharmacy"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="neo-card bg-white p-5 space-y-4">
          <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
            <Cpu className="h-5 w-5 text-indigo-700" />
            {t.settings.aiTitle}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label htmlFor="settings-lang" className="block font-bold text-slate-700 mb-1">
                Language
              </label>
              <select
                id="settings-lang"
                value={lang}
                onChange={(e) => setLang(e.target.value as LangCode)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.native}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="settings-lookback" className="block font-bold text-slate-700 mb-1">
                Repeat Lookback
              </label>
              <select
                id="settings-lookback"
                value={settings.repeatTestLookbackWeeks || 6}
                onChange={(e) =>
                  updateSettings({ repeatTestLookbackWeeks: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
              >
                <option value={4}>4 Weeks</option>
                <option value={6}>6 Weeks</option>
                <option value={12}>12 Weeks</option>
              </select>
            </div>
            <div>
              <label htmlFor="settings-verbosity" className="block font-bold text-slate-700 mb-1">
                AI Detail Level
              </label>
              <select
                id="settings-verbosity"
                value={settings.aiVerbosity || 'standard'}
                onChange={(e) => updateSettings({ aiVerbosity: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
              >
                <option value="concise">Concise</option>
                <option value="standard">Standard</option>
                <option value="detailed">Detailed</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl bg-slate-900 text-slate-200 p-3.5 text-xs space-y-1">
            <p className="font-bold text-teal-300 flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" /> AI Details & Safety Architecture
            </p>
            <p>• Credentials stay strictly server-side; deterministic fallback runs offline.</p>
            <p>• Confirmation-before-save rule: unconfirmed OCR/AI guesses are never saved.</p>
            <p>• Deterministic Safety Engine verifies Penicillin/Sulfa drug classes.</p>
          </div>
        </div>
      </section>

      {/* Structured Data Explorer + Review & Feedback */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="neo-card bg-white p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
              <Database className="h-4 w-4 text-indigo-600" />
              Structured Memory Explorer
            </h2>
            <label htmlFor="memory-filter" className="sr-only">
              Filter memories
            </label>
            <input
              id="memory-filter"
              type="text"
              value={dataFilter}
              onChange={(e) => setDataFilter(e.target.value)}
              placeholder="Filter hospital / drug..."
              className="rounded-xl border-2 border-slate-950 bg-white px-3 py-1.5 text-xs font-semibold"
            />
          </div>
          <div className="divide-y-2 divide-slate-900/10 max-h-60 overflow-y-auto">
            {filteredMemories.map((m) => (
              <div key={m.id} className="py-2.5 first:pt-0 text-xs">
                <div className="flex justify-between font-bold text-slate-900 tabular-nums">
                  <span>{m.hospital}</span>
                  <span className="text-slate-500">{m.visitDate}</span>
                </div>
                <p className="text-slate-600 mt-0.5">{m.diagnosis}</p>
              </div>
            ))}
            {filteredMemories.length === 0 && (
              <p className="text-xs text-slate-500 py-4 text-center">No matching records.</p>
            )}
          </div>
        </div>

        <div className="neo-card neo-card-yellow p-5">
          <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2 mb-3">
            <Star className="h-4 w-4 text-slate-950" />
            {t.settings.reviewTitle}
          </h2>
          <form onSubmit={submitReview} className="space-y-3">
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-label={`Rate ${n} stars`}
                  onClick={() => setRating(n)}
                  className={`p-1 ${n <= rating ? 'text-amber-500' : 'text-slate-300'}`}
                >
                  <Star className="h-5 w-5 fill-current" />
                </button>
              ))}
              <span className="ml-2 text-xs font-bold text-slate-600 tabular-nums">{rating}/5</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['30s Briefing Clear', 'Allergy Catch', 'Bengali Voice Accurate', 'Fast QR'].map(
                (tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      type="button"
                      key={tag}
                      onClick={() =>
                        setSelectedTags(
                          active ? selectedTags.filter((x) => x !== tag) : [...selectedTags, tag]
                        )
                      }
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                        active ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                }
              )}
            </div>

            <div className="flex gap-2">
              <label htmlFor="review-comment" className="sr-only">
                Review comment
              </label>
              <input
                id="review-comment"
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share usability or clinical feedback..."
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <button type="submit" className="rounded-xl px-4 py-2 text-xs font-bold btn-capture">
                Submit
              </button>
            </div>
          </form>

          <div className="mt-3 space-y-1.5 max-h-28 overflow-y-auto">
            {(reviews || []).map((r) => (
              <div key={r.id} className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-700">
                <span className="font-bold text-amber-600">{'★'.repeat(r.rating)}</span> ·{' '}
                {r.comment || r.tags?.join(', ')}
              </div>
            ))}
          </div>
        </div>
      </section>

      {confirmForget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete memory space"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="max-w-sm w-full rounded-2xl bg-white p-6 shadow-2xl border border-rose-200 space-y-4">
            <h3 className="text-lg font-extrabold text-rose-950">Delete Memory Space?</h3>
            <p className="text-xs text-slate-600">
              This removes all visits, allergies, and passes for {patient.name}. You can restore demo data anytime via Reset Demo Data.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmForget(false)}
                className="rounded-xl px-4 py-2 text-xs font-bold bg-slate-200 text-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleForgetSpace}
                className="rounded-xl px-4 py-2 text-xs font-bold btn-emergency"
              >
                Yes, Delete History
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
