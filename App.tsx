import React, { useState, useEffect, useCallback } from 'react';
import { TRANSLATIONS } from './i18n/translations.ts';
import { apiFetch } from './utils/helpers.ts';
import HeaderMenu from './components/HeaderMenu.tsx';
import PatientTimelineView from './components/PatientTimelineView.tsx';
import DoctorBriefingView from './components/DoctorBriefingView.tsx';
import CaptureStudioView from './components/CaptureStudioView.tsx';
import WhatsAppPharmacyView from './components/WhatsAppPharmacyView.tsx';
import DemoShowcaseView from './components/DemoShowcaseView.tsx';
import NearbyMapEmergencyView from './components/NearbyMapEmergencyView.tsx';
import AiAssistantDrawer from './components/AiAssistantDrawer.tsx';
import SettingsPrivacyCloudView from './components/SettingsPrivacyCloudView.tsx';
import AppReviewBox from './components/AppReviewBox.tsx';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import type { LangCode, NavTab, PatientContext } from './types.ts';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMsg: string;
}

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }
  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMsg: error?.message || 'Unexpected UI error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-lg text-center space-y-3">
            <h2 className="text-lg font-extrabold text-rose-700">Something went wrong</h2>
            <p className="text-xs text-slate-600">{this.state.errorMsg}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl px-4 py-2 text-xs font-bold btn-save"
            >
              Reload CareTrail
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [patientId, setPatientId] = useState('pat_anirban_01');
  const [activeTab, setActiveTab] = useState<NavTab>('timeline');
  const [lang, setLang] = useState<LangCode>('en');
  const [context, setContext] = useState<PatientContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [isResetting, setIsResetting] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [toasts, setToasts] = useState<
    Array<{ id: number; message: string; type: 'info' | 'success' | 'error' }>
  >([]);

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  const pushToast = useCallback((message: string, type: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const fetchContext = useCallback(
    async (targetId = patientId) => {
      try {
        const data = await apiFetch<PatientContext>(`/api/patient/${targetId}/context`);
        setContext(data);
      } catch (err) {
        pushToast(`API Error: ${(err as Error).message}`, 'error');
      } finally {
        setLoading(false);
      }
    },
    [patientId, pushToast]
  );

  useEffect(() => {
    fetchContext(patientId);
  }, [fetchContext, patientId]);

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const handleSwitchPatient = (newId: string) => {
    setPatientId(newId);
    pushToast('Switched Family Health Vault profile', 'info');
  };

  const handleResetDemo = async () => {
    setIsResetting(true);
    try {
      const data = await apiFetch<PatientContext>(`/api/patient/${patientId}/reset-demo`, {
        method: 'POST'
      });
      setContext(data);
      pushToast('Demo data reset to fresh SSKM → NRS → Medical College loop', 'success');
    } catch (err) {
      pushToast((err as Error).message, 'error');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col text-slate-900">
        {mapsQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <HeaderMenu
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          lang={lang}
          setLang={(newLang) => {
            setLang(newLang);
            pushToast(`Language switched to ${newLang.toUpperCase()}`, 'info');
          }}
          t={t}
          onOpenEmergency={() => setActiveTab('map')}
          patientId={patientId}
          familyProfiles={context?.familyProfiles || []}
          onSwitchPatient={handleSwitchPatient}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-6 space-y-6">
          {loading || !context ? (
            <div className="space-y-4">
              <div className="h-36 animate-pulse rounded-2xl bg-slate-200" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="h-44 animate-pulse rounded-2xl bg-slate-200" />
                <div className="h-44 animate-pulse rounded-2xl bg-slate-200" />
                <div className="h-44 animate-pulse rounded-2xl bg-slate-200" />
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'timeline' && (
                <PatientTimelineView
                  context={context}
                  lang={lang}
                  t={t}
                  onNavigate={setActiveTab}
                  onSwitchPatient={handleSwitchPatient}
                  onResetDemo={handleResetDemo}
                  isResetting={isResetting}
                  onToast={pushToast}
                  onRefresh={() => fetchContext(patientId)}
                />
              )}

              {activeTab === 'briefing' && (
                <DoctorBriefingView
                  patientId={patientId}
                  t={t}
                  onToast={pushToast}
                  onRefresh={() => fetchContext(patientId)}
                />
              )}

              {activeTab === 'capture' && (
                <CaptureStudioView
                  patientId={patientId}
                  lang={lang}
                  t={t}
                  onToast={pushToast}
                  onRefresh={() => fetchContext(patientId)}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'whatsapp' && (
                <WhatsAppPharmacyView
                  context={context}
                  lang={lang}
                  t={t}
                  onToast={pushToast}
                  onRefresh={() => fetchContext(patientId)}
                />
              )}

              {activeTab === 'demo' && (
                <DemoShowcaseView t={t} onNavigate={setActiveTab} onToast={pushToast} />
              )}

              {activeTab === 'map' && (
                <NearbyMapEmergencyView
                  patient={context.patient}
                  lang={lang}
                  t={t}
                  onToast={pushToast}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsPrivacyCloudView
                  context={context}
                  lang={lang}
                  setLang={setLang}
                  t={t}
                  onToast={pushToast}
                  onRefresh={() => fetchContext(patientId)}
                  onResetDemo={handleResetDemo}
                />
              )}

              {/* Dedicated Bottom Review Box for Patients & Users */}
              <AppReviewBox
                patientId={patientId}
                reviews={context.reviews}
                onRefresh={() => fetchContext(patientId)}
                onToast={pushToast}
              />
            </>
          )}
        </main>

        <AiAssistantDrawer
          isOpen={aiOpen}
          onClose={() => setAiOpen(false)}
          patientId={patientId}
          lang={lang}
          onNavigate={setActiveTab}
          onToast={pushToast}
        />

        {/* Toast Notification Stack */}
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm no-print"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-xs font-bold shadow-lg border ${
                toast.type === 'success'
                  ? 'bg-emerald-900 text-white border-emerald-700'
                  : toast.type === 'error'
                  ? 'bg-rose-900 text-white border-rose-700'
                  : 'bg-slate-900 text-white border-slate-700'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
              ) : toast.type === 'error' ? (
                <AlertCircle className="h-4 w-4 text-rose-300 shrink-0" />
              ) : (
                <Info className="h-4 w-4 text-teal-300 shrink-0" />
              )}
              <span className="flex-1">{toast.message}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== toast.id))}
                className="text-white/70 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </ErrorBoundary>
  );
}
