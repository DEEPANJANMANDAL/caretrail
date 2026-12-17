import React, { useState } from 'react';
import {
  MessageSquare,
  Send,
  ShieldCheck,
  ShieldAlert,
  Pill,
  AlertTriangle
} from 'lucide-react';
import { apiFetch, useScrollReveal } from '../utils/helpers.ts';
import type { TranslationBundle } from '../i18n/translations.ts';
import type { LangCode, PatientContext } from '../types.ts';

interface WhatsAppPharmacyViewProps {
  context: PatientContext;
  lang: LangCode;
  t: TranslationBundle;
  onToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
  onRefresh: () => Promise<void> | void;
}

export default function WhatsAppPharmacyView({
  context,
  lang,
  t,
  onToast,
  onRefresh
}: WhatsAppPharmacyViewProps) {
  const [waInput, setWaInput] = useState('');
  const [sendingWa, setSendingWa] = useState(false);

  const [rxInput, setRxInput] = useState('Amoxicillin 500mg, Metformin 500mg');
  const [pharmResult, setPharmResult] = useState<any>(null);
  const [checkingRx, setCheckingRx] = useState(false);

  const [revealRef, visible] = useScrollReveal();

  const sendWaMessage = async (msgText = waInput) => {
    if (!msgText.trim()) return;
    setSendingWa(true);
    try {
      await apiFetch(`/api/patient/${context.patient.id}/whatsapp-webhook`, {
        method: 'POST',
        body: JSON.stringify({ message: msgText, lang })
      });
      setWaInput('');
      onToast('WhatsApp Front Desk replied using Patient Memory', 'success');
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'error');
    } finally {
      setSendingWa(false);
    }
  };

  const runPharmacyCheck = async (drugsCsv = rxInput) => {
    if (!drugsCsv.trim()) {
      onToast('Enter at least one medicine name to check', 'error');
      return;
    }
    setCheckingRx(true);
    try {
      const proposedDrugs = drugsCsv
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await apiFetch<any>(`/api/patient/${context.patient.id}/pharmacy-check`, {
        method: 'POST',
        body: JSON.stringify({ proposedDrugs })
      });
      setPharmResult(res);
      onToast(
        res.safeToDispense
          ? 'Pharmacy Check Passed — Safe to dispense'
          : 'CRITICAL ALLERGY CLASH BLOCKED!',
        res.safeToDispense ? 'success' : 'error'
      );
    } catch (err) {
      onToast((err as Error).message, 'error');
    } finally {
      setCheckingRx(false);
    }
  };

  return (
    <div
      ref={revealRef}
      className={`reveal-section ${visible ? 'is-visible' : ''} grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch`}
    >
      {/* WhatsApp Front Desk Simulator */}
      <section className="neo-card bg-white overflow-hidden flex flex-col">
        <div className="flex items-center justify-between bg-emerald-300 border-b-2 border-slate-950 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-slate-950 bg-white text-slate-950 shrink-0">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950">{t.whatsapp.deskTitle}</h2>
              <p className="text-xs font-bold text-slate-800">{t.whatsapp.deskSubtitle}</p>
            </div>
          </div>
          <span className="font-mono text-[11px] font-black text-slate-950">SIMULATOR</span>
        </div>
        <div className="p-5 flex-1 flex flex-col">

        <div className="flex-1 space-y-3 rounded-xl bg-slate-100 p-4 max-h-80 overflow-y-auto">
          {(context.whatsappThread || []).map((msg) => (
            <div
              key={msg.id}
              className={`max-w-[85%] rounded-2xl p-3 text-xs ${
                msg.sender === 'patient'
                  ? 'ml-auto bg-emerald-700 text-white'
                  : 'mr-auto bg-white text-slate-800 border border-slate-200'
              }`}
            >
              <p className="font-medium leading-relaxed">{msg.text}</p>
              <p
                className={`mt-1 text-[10px] tabular-nums ${
                  msg.sender === 'patient' ? 'text-emerald-100' : 'text-slate-400'
                }`}
              >
                {msg.timestamp}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {[
            'Amar follow-up kobe?',
            'Can I take Amoxicillin 500mg?',
            'Summarize my last visit'
          ].map((quick) => (
            <button
              type="button"
              key={quick}
              onClick={() => sendWaMessage(quick)}
              className="rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1.5 text-xs font-semibold text-emerald-900"
            >
              {quick}
            </button>
          ))}
        </div>

        <div className="mt-3 flex gap-2">
          <label htmlFor="wa-message-input" className="sr-only">
            WhatsApp message
          </label>
          <input
            id="wa-message-input"
            type="text"
            value={waInput}
            onChange={(e) => setWaInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendWaMessage()}
            placeholder="Type WhatsApp message (e.g. follow-up date or medicine check)..."
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:outline-none focus:border-emerald-500"
          />
          <button
            type="button"
            onClick={() => sendWaMessage()}
            disabled={sendingWa}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold btn-whatsapp shrink-0"
          >
            <Send className="h-3.5 w-3.5" />
            Send
          </button>
        </div>
        </div>
      </section>

      {/* Pharmacy Pre-Dispense Safety Check */}
      <section className="neo-card neo-card-cream overflow-hidden flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3 bg-sky-300 border-b-2 border-slate-950 px-5 py-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-slate-950 bg-white text-slate-950 shrink-0">
              <Pill className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950">{t.whatsapp.pharmacyTitle}</h2>
              <p className="text-xs font-bold text-slate-800">{t.whatsapp.pharmacySubtitle}</p>
            </div>
          </div>
          <div className="p-5">

          <label htmlFor="pharmacy-rx-input" className="block text-xs font-bold text-slate-700 mb-1.5">
            Enter Proposed / Handwritten Prescription Drugs (comma-separated)
          </label>
          <textarea
            id="pharmacy-rx-input"
            rows={2}
            value={rxInput}
            onChange={(e) => setRxInput(e.target.value)}
            className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-sky-500 focus:outline-none"
          />

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => runPharmacyCheck(rxInput)}
              disabled={checkingRx}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold btn-pharmacy"
            >
              <ShieldCheck className="h-4 w-4" />
              {checkingRx ? 'Checking...' : t.whatsapp.checkBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                const safeRx = 'Azithromycin 500mg, Paracetamol 650mg';
                setRxInput(safeRx);
                runPharmacyCheck(safeRx);
              }}
              className="rounded-xl bg-slate-100 hover:bg-slate-200 px-3.5 py-2.5 text-xs font-bold text-slate-800"
            >
              Test Safe Alternative (Azithromycin)
            </button>
          </div>

          {pharmResult && (
            <div className="mt-5 space-y-3">
              <div
                className={`rounded-xl border p-4 ${
                  pharmResult.safeToDispense
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                    : 'border-rose-300 bg-rose-50 text-rose-950'
                }`}
              >
                <div className="flex items-center gap-2 font-extrabold text-sm">
                  {pharmResult.safeToDispense ? (
                    <>
                      <ShieldCheck className="h-5 w-5 text-emerald-600" />
                      SAFE TO DISPENSE — No Allergy Clash Found
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-5 w-5 text-rose-600" />
                      DO NOT DISPENSE — Critical Allergy Clash Detected
                    </>
                  )}
                </div>
                <p className="text-xs mt-1 opacity-85 tabular-nums">
                  Checked against {pharmResult.checkedAgainstAllergies} recorded allergies and{' '}
                  {pharmResult.checkedAgainstActiveMeds} active medications.
                </p>
              </div>

              {pharmResult.allergyClashes?.map((c: any, idx: number) => (
                <div
                  key={idx}
                  className="rounded-xl bg-rose-100 border border-rose-300 p-3 text-xs font-bold text-rose-950"
                >
                  {c.message}
                </div>
              ))}

              {pharmResult.duplicateAlerts?.map((d: any, idx: number) => (
                <div
                  key={idx}
                  className="rounded-xl bg-amber-50 border border-amber-300 p-3 text-xs font-bold text-amber-950 flex items-start gap-2"
                >
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{d.message}</span>
                </div>
              ))}
            </div>
          )}
          </div>
        </div>
      </section>
    </div>
  );
}
