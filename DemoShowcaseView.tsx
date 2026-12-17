import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  Video,
  CheckCircle2,
  ArrowRight,
  BarChart3
} from 'lucide-react';
import { useScrollReveal } from '../utils/helpers.ts';
import type { TranslationBundle } from '../i18n/translations.ts';
import type { NavTab } from '../types.ts';

interface DemoShowcaseViewProps {
  t: TranslationBundle;
  onNavigate: (tab: NavTab) => void;
  onToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export default function DemoShowcaseView({
  t,
  onNavigate,
  onToast
}: DemoShowcaseViewProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');
  const [uploadedVideoSrc, setUploadedVideoSrc] = useState('');
  const [revealRef, visible] = useScrollReveal();

  const steps = t.demoSteps || [];
  const stepRoutes: NavTab[] = ['capture', 'timeline', 'briefing', 'whatsapp'];

  useEffect(() => {
    if (!isPlaying || steps.length === 0) return;
    const timer = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % steps.length);
    }, 3800);
    return () => clearInterval(timer);
  }, [isPlaying, steps.length]);

  const handleVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedVideoSrc(URL.createObjectURL(file));
    onToast(`Loaded demo video "${file.name}"`, 'success');
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return '';
    if (url.includes('youtube.com/watch?v=')) {
      const id = url.split('v=')[1]?.split('&')[0];
      return id ? `https://www.youtube.com/embed/${id}` : '';
    }
    if (url.includes('youtu.be/')) {
      const id = url.split('youtu.be/')[1]?.split('?')[0];
      return id ? `https://www.youtube.com/embed/${id}` : '';
    }
    return url;
  };

  const embedUrl = getEmbedUrl(videoUrl);

  return (
    <div className="space-y-6">
      {/* Guided 4-Step Judging Loop Player */}
      <section className="neo-card bg-slate-900 text-white p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono font-bold text-teal-300">
              INTERACTIVE 4-STEP JUDGING LOOP · WORKS OFFLINE
            </p>
            <h1 className="text-2xl font-extrabold mt-1">CareTrail Demo & Pitch Showcase</h1>
            <p className="text-xs text-slate-300 mt-1">
              1. Save → 2. Return → 3. Retrieve → 4. Continue (with live captions & one-click jumps)
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsPlaying(!isPlaying);
                onToast(!isPlaying ? 'Demo Walkthrough Playing' : 'Demo Walkthrough Paused', 'info');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold btn-save"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isPlaying ? 'Pause' : 'Auto-Play Loop'}
            </button>
            <button
              type="button"
              onClick={() => setStepIdx((stepIdx + 1) % steps.length)}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold btn-briefing"
            >
              <SkipForward className="h-4 w-4" />
              Next Step
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {steps.map((s, idx) => {
            const active = idx === stepIdx;
            return (
              <div
                key={idx}
                className={`rounded-2xl p-4 border flex flex-col justify-between transition-colors ${
                  active ? 'border-teal-400 bg-teal-950/60' : 'border-white/10 bg-white/5'
                }`}
              >
                <div>
                  <button
                    type="button"
                    onClick={() => setStepIdx(idx)}
                    className="text-left w-full focus:outline-none"
                  >
                    <span className="text-xs font-mono font-extrabold text-teal-300">{s.step}</span>
                    <h3 className="text-sm font-extrabold mt-1 text-white">{s.title}</h3>
                  </button>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{s.caption}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(stepRoutes[idx])}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-amber-300 hover:text-amber-200 self-start"
                >
                  Open Live Screen <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Embedded Custom Demo Video / Recording Upload */}
      <section className="neo-card neo-card-cream p-5 sm:p-6">
        <h2 className="text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2 mb-4">
          <Video className="h-5 w-5 text-slate-950" />
          Hackathon Video Player (MP4 Upload or YouTube / Video URL)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
          <div className="space-y-4">
            <div>
              <label htmlFor="demo-video-url" className="block text-xs font-bold text-slate-700 mb-1">
                Paste MP4 or YouTube URL
              </label>
              <input
                id="demo-video-url"
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="demo-video-upload" className="block text-xs font-bold text-slate-700 mb-1">
                Or Upload Local Demo Video (.mp4 / .webm)
              </label>
              <input
                id="demo-video-upload"
                type="file"
                accept="video/*"
                onChange={handleVideoFile}
                className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-slate-800 file:px-4 file:py-2 file:text-xs file:font-bold file:text-white"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-950 aspect-video flex items-center justify-center overflow-hidden">
            {uploadedVideoSrc ? (
              <video
                src={uploadedVideoSrc}
                controls
                onPlay={() => onToast('Playing uploaded hackathon demo video', 'info')}
                className="h-full w-full"
              />
            ) : embedUrl && embedUrl.includes('youtube.com/embed') ? (
              <iframe
                src={embedUrl}
                title="CareTrail Demo Video"
                className="h-full w-full"
                allowFullScreen
              />
            ) : embedUrl ? (
              <video
                src={embedUrl}
                controls
                onPlay={() => onToast('Playing hackathon demo video', 'info')}
                className="h-full w-full"
              />
            ) : (
              <div className="text-center p-6 text-slate-400">
                <Video className="mx-auto h-10 w-10 mb-2 text-slate-600" />
                <p className="text-xs font-semibold">
                  Plug in your recorded pitch video URL or MP4 file anytime, or use the Interactive 4-Step Loop above.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Pitch Deck Impact & Capabilities Matrix (Labeled Illustrative Demo Targets) */}
      <section
        ref={revealRef}
        className={`reveal-section ${visible ? 'is-visible' : ''} grid grid-cols-1 lg:grid-cols-2 gap-6`}
      >
        <div className="neo-card bg-white overflow-hidden">
          <div className="bg-amber-300 px-5 py-3.5 border-b-2 border-slate-950 flex items-center justify-between">
            <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950">Clinical Gaps Targeted</h3>
            <span className="text-[11px] font-black text-slate-950">ILLUSTRATIVE TARGETS</span>
          </div>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              { gap: 'Lost Paper Files', fix: 'Portable Longitudinal Trail + QR Pass' },
              { gap: 'Repeat Lab Tests', fix: '6-Week Repeat Check + Newest Report Wins' },
              { gap: 'Missed Drug Allergies', fix: 'Drug-Class Clash Rules (Penicillin/Amox)' },
              { gap: 'Failed Follow-Ups', fix: 'WhatsApp Front Desk + Caregiver Reminders' }
            ].map((item) => (
              <div key={item.gap} className="neo-card-sm bg-[#fff9e6] p-3.5">
                <p className="font-extrabold text-rose-700">{item.gap}</p>
                <p className="text-slate-700 mt-1 flex items-start gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                  <span>{item.fix}</span>
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="neo-card bg-white overflow-hidden">
          <div className="bg-pink-300 px-5 py-3.5 border-b-2 border-slate-950 flex items-center justify-between">
            <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-slate-950" />
              Doctor History Visibility Across Visits (V1–V5)
            </h3>
            <span className="text-[11px] font-black text-slate-950">ILLUSTRATIVE TARGET</span>
          </div>
          <div className="p-5 space-y-3 text-xs tabular-nums">
            {[
              { visit: 'V1 (SSKM)', paper: 20, caretrail: 100 },
              { visit: 'V2 (NRS)', paper: 35, caretrail: 100 },
              { visit: 'V3 (Med College)', paper: 25, caretrail: 100 },
              { visit: 'V4 (Private OPD)', paper: 15, caretrail: 100 },
              { visit: 'V5 (Pharmacy)', paper: 10, caretrail: 100 }
            ].map((row) => (
              <div key={row.visit} className="space-y-1">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>{row.visit}</span>
                  <span>
                    Paper: {row.paper}% · CareTrail: {row.caretrail}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                  <div className="bg-slate-400 h-full" style={{ width: `${row.paper}%` }} />
                  <div
                    className="bg-teal-600 h-full"
                    style={{ width: `${row.caretrail - row.paper}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
