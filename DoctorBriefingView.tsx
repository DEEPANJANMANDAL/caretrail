import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Stethoscope,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Pill,
  FlaskConical,
  Brain,
  Edit3,
  Clock,
  Activity,
  RotateCcw,
  Info,
  X
} from 'lucide-react';
import { apiFetch, useScrollReveal } from '../utils/helpers.ts';
import {
  buildDoctorHistoryMilestones,
  computeChartGeometry,
  computeTooltipAnchor,
  type ChartPointInput
} from '../utils/chartGeometry.ts';
import type { TranslationBundle } from '../i18n/translations.ts';

interface DoctorBriefingViewProps {
  patientId: string;
  t: TranslationBundle;
  onToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
  onRefresh: () => Promise<void> | void;
}

export default function DoctorBriefingView({
  patientId,
  t,
  onToast,
  onRefresh
}: DoctorBriefingViewProps) {
  const [cue, setCue] = useState('Sinusitis fever check — considering Amoxicillin and repeat CBC');
  const [briefing, setBriefing] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyAnimKey, setHistoryAnimKey] = useState(0);
  const [hoveredMilestoneIdx, setHoveredMilestoneIdx] = useState<number | null>(null);
  const [pinnedMilestoneIdx, setPinnedMilestoneIdx] = useState<number | null>(null);
  const [correctingId, setCorrectingId] = useState<string | null>(null);
  const [correctionNotes, setCorrectionNotes] = useState('');
  const [revealRef, visible] = useScrollReveal();
  const historyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerHistoryTransition = useCallback(() => {
    if (historyTimerRef.current) clearTimeout(historyTimerRef.current);
    setHistoryLoading(true);
    setHoveredMilestoneIdx(null);
    setPinnedMilestoneIdx(null);
    historyTimerRef.current = setTimeout(() => {
      setHistoryAnimKey((k) => k + 1);
      setHistoryLoading(false);
    }, 220);
  }, []);

  useEffect(() => {
    return () => {
      if (historyTimerRef.current) clearTimeout(historyTimerRef.current);
    };
  }, []);

  const loadBriefing = useCallback(
    async (customCue = cue) => {
      setLoading(true);
      setHistoryLoading(true);
      setHoveredMilestoneIdx(null);
      setPinnedMilestoneIdx(null);
      try {
        const data = await apiFetch(
          `/api/patient/${patientId}/briefing?cue=${encodeURIComponent(customCue)}`
        );
        setBriefing(data);
        triggerHistoryTransition();
      } catch (err) {
        onToast((err as Error).message, 'error');
        setHistoryLoading(false);
      } finally {
        setLoading(false);
      }
    },
    [patientId, cue, onToast, triggerHistoryTransition]
  );

  useEffect(() => {
    loadBriefing(cue);
  }, [patientId]);

  const milestones = useMemo(() => {
    const visits =
      briefing?.visitTimeline && briefing.visitTimeline.length > 0
        ? briefing.visitTimeline
        : briefing?.lastVisit
        ? [briefing.lastVisit]
        : [];
    return buildDoctorHistoryMilestones(visits, briefing?.activeAllergies || []);
  }, [briefing]);

  const trajectoryGeometry = useMemo(() => {
    const raw: ChartPointInput[] = milestones.map((m, idx) => ({
      label: `V${m.stepNumber} · ${m.shortHospital.split(' ')[0]}`,
      val: 40 + idx * 20 + (m.hasAllergyOrigin ? 6 : 12),
      display: m.visitDate,
      hospital: m.hospital,
      doctor: m.doctor,
      date: m.visitDate,
      clinicalNote: m.diagnosis,
      statusTag: m.hasAllergyOrigin ? 'ALLERGY ORIGIN' : m.category.toUpperCase()
    }));
    return computeChartGeometry(raw, {
      width: 580,
      height: 168,
      padX: 74,
      padY: 32,
      min: 20,
      max: Math.max(115, 40 + milestones.length * 24)
    });
  }, [milestones]);

  const activeMilestoneIdx = hoveredMilestoneIdx ?? pinnedMilestoneIdx;
  const activeMilestone =
    activeMilestoneIdx !== null && milestones[activeMilestoneIdx]
      ? milestones[activeMilestoneIdx]
      : null;
  const activeGeoPoint =
    activeMilestoneIdx !== null && trajectoryGeometry.points[activeMilestoneIdx]
      ? trajectoryGeometry.points[activeMilestoneIdx]
      : null;
  const activeTooltipAnchor = activeGeoPoint
    ? computeTooltipAnchor(activeGeoPoint.pctX, activeGeoPoint.pctY)
    : null;

  const handleSaveCorrection = async (memoryId: string) => {
    if (!correctionNotes.trim()) {
      onToast('Please enter updated clinical notes before saving', 'error');
      return;
    }
    try {
      await apiFetch(`/api/patient/${patientId}/memories/${memoryId}/correct`, {
        method: 'PATCH',
        body: JSON.stringify({ notes: correctionNotes })
      });
      setCorrectingId(null);
      onToast('Clinical correction saved to Patient Memory Space', 'success');
      await loadBriefing(cue);
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'error');
    }
  };

  if (loading && !briefing) {
    return (
      <div className="space-y-4">
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 30-Second Doctor Briefing Banner + Cue Selector */}
      <section className="neo-card bg-slate-900 p-6 text-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-teal-300 mb-1.5 tabular-nums">
              <Clock className="h-3.5 w-3.5" />
              30-SECOND OPD BRIEFING · Retrieved in {briefing?.generatedInMs || 42}ms
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {t.briefing.title}
            </h1>
            <p className="text-sm text-slate-300 mt-1">{t.briefing.subtitle}</p>
          </div>
          <div className="rounded-xl bg-white/5 px-4 py-3 text-xs border border-white/10 tabular-nums shrink-0">
            <p className="font-bold text-teal-300 text-sm">{briefing?.patient?.name}</p>
            <p className="text-slate-300 mt-0.5">
              {briefing?.patient?.age}y {briefing?.patient?.gender} · Blood {briefing?.patient?.bloodGroup}
            </p>
            <p className="text-slate-400 mt-0.5">
              {briefing?.memoryStats?.totalVisits} visits ·{' '}
              {briefing?.memoryStats?.hospitalsLinked?.length || 0} hospitals linked
            </p>
          </div>
        </div>

        <div className="mt-5">
          <label
            htmlFor="briefing-cue-input"
            className="block text-xs font-bold text-indigo-200 mb-1.5"
          >
            {t.briefing.cueLabel}
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="briefing-cue-input"
              type="text"
              value={cue}
              onChange={(e) => setCue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadBriefing(cue)}
              placeholder="e.g. Fever & sinusitis — considering Amoxicillin and CBC"
              className="flex-1 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <button
              type="button"
              onClick={() => loadBriefing(cue)}
              className="rounded-xl px-5 py-2.5 text-xs font-bold btn-briefing shrink-0"
            >
              Update Briefing Focus
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {[
              'Considering Amoxicillin & repeat CBC',
              'Diabetes review & HbA1c check',
              'Chest wheeze follow-up'
            ].map((preset) => (
              <button
                type="button"
                key={preset}
                onClick={() => {
                  setCue(preset);
                  loadBriefing(preset);
                }}
                className="rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-medium text-indigo-100"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Critical Safety Alerts */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-rose-600" />
          {t.briefing.safetyAlerts}
        </h2>
        {briefing?.safetyAlerts?.length > 0 ? (
          <div className="grid grid-cols-1 gap-3">
            {briefing.safetyAlerts.map((alert: any, idx: number) => (
              <div
                key={idx}
                className={`rounded-2xl border p-4 flex items-start gap-3 ${
                  alert.severity === 'CRITICAL'
                    ? 'border-rose-300 bg-rose-50 text-rose-950'
                    : 'border-amber-300 bg-amber-50 text-amber-950'
                }`}
              >
                {alert.severity === 'CRITICAL' ? (
                  <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wide">
                    {alert.severity} · {alert.type.replace('_', ' ')}
                  </p>
                  <p className="text-sm font-bold mt-0.5">{alert.message}</p>
                  {alert.reaction && (
                    <p className="text-xs mt-1 text-rose-900">Prior Reaction: {alert.reaction}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-2.5 text-sm font-bold text-emerald-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            No allergy clashes or repeat-test flags detected for this visit cue.
          </div>
        )}
      </section>

      {/* Doctor History & Cross-Hospital Trajectory Visualization */}
      <section className="neo-card bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
              <Activity className="h-5 w-5 text-indigo-600" />
              Doctor History & Cross-Hospital Trajectory
            </h2>
            <p className="text-xs font-medium text-slate-600">
              Interactive clinical progression across {milestones.length} documented visits — hover or click any visit marker
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-bold rounded-lg border-2 border-slate-950 bg-sky-200 px-2.5 py-1 text-slate-950 tabular-nums">
              {milestones.length} Visits Linked
            </span>
            <button
              type="button"
              onClick={triggerHistoryTransition}
              className="neo-btn inline-flex items-center gap-1.5 rounded-xl bg-amber-300 hover:bg-amber-200 px-3 py-1.5 text-xs font-extrabold text-slate-950"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay Trail
            </button>
          </div>
        </div>

        <div className="relative rounded-xl border-2 border-slate-950 bg-slate-50/90 p-3">
          {historyLoading ? (
            <div
              data-testid="doctor-history-loading"
              className="h-44 w-full flex flex-col justify-between rounded-lg bg-white/80 p-3 animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div className="h-3 w-40 rounded bg-slate-200" />
                <div className="h-3 w-24 rounded bg-indigo-200" />
              </div>
              <div className="flex items-center justify-around gap-3 py-4">
                <div className="h-8 w-8 rounded-full bg-amber-200 border border-slate-300" />
                <div className="h-1 flex-1 rounded bg-slate-200" />
                <div className="h-8 w-8 rounded-full bg-sky-200 border border-slate-300" />
                <div className="h-1 flex-1 rounded bg-slate-200" />
                <div className="h-8 w-8 rounded-full bg-emerald-200 border border-slate-300" />
              </div>
              <div className="h-3 w-56 rounded bg-slate-200 mx-auto" />
            </div>
          ) : milestones.length === 0 ? (
            <div className="h-32 flex items-center justify-center text-xs font-bold text-slate-500">
              No longitudinal visits recorded yet for this patient.
            </div>
          ) : (
            <div>
              <div className="overflow-x-auto">
                <svg
                  key={historyAnimKey}
                  viewBox="0 0 580 168"
                  className="w-full min-w-[440px] sm:min-w-0 h-40 sm:h-44 overflow-visible"
                  role="img"
                  aria-label="Doctor history cross-hospital trajectory chart"
                >
                  <defs>
                    <linearGradient id="doctor-history-area" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity="0.24" />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Gridlines */}
                  {[38, 78, 118].map((gy) => (
                    <line
                      key={gy}
                      x1="32"
                      y1={gy}
                      x2="548"
                      y2={gy}
                      stroke="#e2e8f0"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                      className="pointer-events-none"
                    />
                  ))}

                  {/* Shaded Area & Animated Trajectory Line */}
                  <path
                    d={trajectoryGeometry.areaPathStr}
                    fill="url(#doctor-history-area)"
                    className="pointer-events-none chart-fade-area"
                  />
                  <polyline
                    fill="none"
                    stroke="#4f46e5"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={trajectoryGeometry.polylineStr}
                    className="pointer-events-none chart-draw-line"
                  />

                  {/* Vertical Crosshair When a Milestone Marker Is Active */}
                  {activeGeoPoint && (
                    <line
                      x1={activeGeoPoint.x}
                      y1={24}
                      x2={activeGeoPoint.x}
                      y2={140}
                      stroke="#0f172a"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                      className="pointer-events-none"
                    />
                  )}

                  {/* Animated Travelling Data Pulse */}
                  {trajectoryGeometry.points.length > 1 && (
                    <circle
                      r="4.5"
                      fill="#ec4899"
                      stroke="#0f172a"
                      strokeWidth="1.5"
                      className="pointer-events-none animate-flow-dot"
                      style={{
                        offsetPath: `path('${trajectoryGeometry.linePathStr}')`,
                        animationDuration: '3.2s'
                      }}
                    />
                  )}

                  {/* X-Axis Visit Date Labels (outside marker hit targets) */}
                  <g className="pointer-events-none">
                    {trajectoryGeometry.points.map((pt, idx) => {
                      const m = milestones[idx];
                      const isSelected = activeMilestoneIdx === idx;
                      return (
                        <text
                          key={`date-${m.id}`}
                          x={pt.x}
                          y="158"
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight={isSelected ? '900' : '700'}
                          fill={isSelected ? '#312e81' : '#475569'}
                        >
                          {m.visitDate}
                        </text>
                      );
                    })}
                  </g>

                  {/* Interactive Doctor Visit Milestone Markers */}
                  {trajectoryGeometry.points.map((pt, idx) => {
                    const m = milestones[idx];
                    const isSelected = activeMilestoneIdx === idx;
                    const fillColor = m.hasAllergyOrigin
                      ? '#fde047'
                      : m.stoppedMedsCount > 0
                      ? '#fbcfe8'
                      : '#a7f3d0';
                    return (
                      <g
                        key={m.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`Inspect Visit ${m.stepNumber} at ${m.hospital} with ${m.doctor} on ${m.visitDate}`}
                        className="cursor-pointer focus:outline-none chart-marker-in"
                        style={{ animationDelay: `${idx * 110}ms` }}
                        onMouseEnter={() => setHoveredMilestoneIdx(idx)}
                        onMouseLeave={() => setHoveredMilestoneIdx(null)}
                        onFocus={() => setHoveredMilestoneIdx(idx)}
                        onBlur={() => setHoveredMilestoneIdx(null)}
                        onClick={() => setPinnedMilestoneIdx((prev) => (prev === idx ? null : idx))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setPinnedMilestoneIdx((prev) => (prev === idx ? null : idx));
                          }
                        }}
                      >
                        {/* Active Outer Halo (fixed slot via opacity) */}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="15"
                          fill="rgba(99, 102, 241, 0.22)"
                          stroke="#4f46e5"
                          strokeWidth="2"
                          opacity={isSelected ? 1 : 0}
                          className="pointer-events-none"
                        />

                        {/* Allergy Origin Ring (fixed slot via opacity) */}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="11.5"
                          fill="none"
                          stroke="#e11d48"
                          strokeWidth="2"
                          strokeDasharray="3 2"
                          opacity={m.hasAllergyOrigin ? 1 : 0}
                          className="pointer-events-none"
                        />

                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isSelected ? '8.5' : '7.5'}
                          fill={isSelected ? '#4f46e5' : fillColor}
                          stroke="#0f172a"
                          strokeWidth="2.5"
                          className="pointer-events-none"
                        />
                        <text
                          x={pt.x}
                          y={pt.y + 3}
                          textAnchor="middle"
                          fontSize="8.5"
                          fontWeight="900"
                          fill={isSelected ? '#ffffff' : '#0f172a'}
                          className="pointer-events-none"
                        >
                          V{m.stepNumber}
                        </text>

                        {/* Doctor / Hospital Label with clean clearance above halo */}
                        <text
                          x={pt.x}
                          y={pt.y - 20}
                          textAnchor="middle"
                          fontSize="12"
                          fontWeight="800"
                          fill="#0f172a"
                          className="pointer-events-none"
                        >
                          {m.shortHospital}
                        </text>

                        {/* Stable Last-Child Transparent Hit Target */}
                        <circle cx={pt.x} cy={pt.y} r="20" fill="transparent" />
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Anchored Interactive Doctor Visit Tooltip Inspector (zero overlap with alerts or markers) */}
              {activeMilestone && (
                <div
                  role="tooltip"
                  data-testid="doctor-history-tooltip"
                  className="mt-3 rounded-xl border-2 border-slate-950 bg-[#fff9e6] p-3.5 shadow-[4px_4px_0px_#0f172a] chart-fade-area"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded border border-slate-950 bg-indigo-500 px-2 py-0.5 text-[10px] font-black uppercase text-white">
                          Visit {activeMilestone.stepNumber} · {activeMilestone.category}
                        </span>
                        {activeMilestone.hasAllergyOrigin && (
                          <span className="rounded border border-slate-950 bg-rose-500 px-2 py-0.5 text-[10px] font-black uppercase text-white">
                            Allergy Logged
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm font-black text-slate-950">
                        {activeMilestone.hospital}
                      </p>
                      <p className="text-xs font-bold text-indigo-800">
                        {activeMilestone.doctor} · {activeMilestone.department} · {activeMilestone.visitDate}
                      </p>
                      <p className="text-xs font-semibold text-slate-900">
                        Dx: {activeMilestone.diagnosis}
                      </p>
                      <p className="text-[11px] text-slate-800 leading-snug">
                        <span className="font-bold text-slate-950">Rx:</span> {activeMilestone.medicinesSummary}
                      </p>
                      <p className="text-[11px] text-teal-900 leading-snug">
                        <span className="font-bold">Labs:</span> {activeMilestone.labsSummary}
                      </p>
                    </div>
                    {pinnedMilestoneIdx !== null && (
                      <button
                        type="button"
                        aria-label="Close doctor visit tooltip"
                        onClick={() => setPinnedMilestoneIdx(null)}
                        className="rounded-lg border border-slate-950 bg-white p-1 text-slate-700 hover:bg-slate-100 shrink-0"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Legend & Quick Visit Selector Pills */}
          <div className="mt-3 pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-yellow-300 border border-rose-600" />
                Allergy Origin
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-pink-200 border border-slate-950" />
                Med Stopped/Changed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-200 border border-slate-950" />
                Active Continuity
              </span>
            </div>
            <span className="text-[11px] font-semibold text-indigo-700 inline-flex items-center gap-1">
              <Info className="h-3.5 w-3.5" />
              Hover or tap any V1–V{milestones.length || 1} marker
            </span>
          </div>
        </div>
      </section>

      {/* 4-Quadrant Clinical Grid */}
      <section
        ref={revealRef}
        className={`reveal-section ${visible ? 'is-visible' : ''} grid grid-cols-1 md:grid-cols-2 gap-5`}
      >
        <div className="neo-card bg-white overflow-hidden">
          <div className="bg-pink-300 px-5 py-3 border-b-2 border-slate-950">
            <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-slate-950" />
              {t.briefing.allergies}
            </h3>
          </div>
          <div className="p-5 divide-y-2 divide-slate-900/10">
            {briefing?.activeAllergies?.map((a: any) => (
              <div key={a.id} className="py-2.5 first:pt-0">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-rose-950">{a.substance}</span>
                  <span className="text-xs font-bold text-rose-700">{a.severity}</span>
                </div>
                <p className="text-xs text-slate-700 mt-0.5">{a.reaction}</p>
                <p className="text-[11px] font-medium text-rose-800 mt-0.5 tabular-nums">
                  {a.sourceHospital} · {a.recordedDate}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="neo-card bg-white overflow-hidden">
          <div className="bg-sky-300 px-5 py-3 border-b-2 border-slate-950">
            <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-slate-950" />
              {t.briefing.newestReports}
            </h3>
          </div>
          <div className="p-5 divide-y-2 divide-slate-900/10">
            {briefing?.newestReports?.map((r: any) => (
              <div key={r.id} className="py-2.5 first:pt-0">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-slate-900">{r.name}</span>
                  <span className="font-mono text-[11px] font-bold text-sky-700">NEWEST</span>
                </div>
                <p className="text-xs font-semibold text-sky-950 mt-0.5 tabular-nums">{r.result}</p>
                <p className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
                  {r.hospital} · {r.date}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="neo-card bg-white overflow-hidden">
          <div className="bg-emerald-300 px-5 py-3 border-b-2 border-slate-950">
            <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
              <Pill className="h-5 w-5 text-slate-950" />
              {t.briefing.currentMeds}
            </h3>
          </div>
          <div className="p-5 divide-y-2 divide-slate-900/10">
            {briefing?.activeMedicines?.map((m: any, i: number) => (
              <div key={i} className="py-2.5 first:pt-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">{m.name}</span>
                  <span className="text-xs font-semibold text-teal-800">{m.dose}</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
                  {m.hospital} · {m.visitDate}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="neo-card bg-white overflow-hidden">
          <div className="bg-amber-300 px-5 py-3 border-b-2 border-slate-950">
            <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-slate-950" />
              {t.briefing.stoppedMeds}
            </h3>
          </div>
          <div className="p-5 divide-y-2 divide-slate-900/10">
            {briefing?.stoppedMedicines?.map((m: any, i: number) => (
              <div key={i} className="py-2.5 first:pt-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-600 line-through">{m.name}</span>
                  <span className="text-xs font-bold text-rose-700">{m.status}</span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">Reason: {m.reason}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Memory Inspector + Medicine/Note Correction */}
      <section className="neo-card neo-card-cream p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
            <Brain className="h-5 w-5 text-slate-950" />
            {t.briefing.memoryInspector}
          </h3>
          {briefing?.lastVisit && (
            <button
              type="button"
              onClick={() => {
                setCorrectingId(briefing.lastVisit.id);
                setCorrectionNotes(briefing.lastVisit.notes);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold btn-capture"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Correct Last Visit Note
            </button>
          )}
        </div>

        {correctingId && (
          <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2.5">
            <label htmlFor="correction-notes-input" className="text-xs font-bold text-amber-950">
              Update Clinical Notes / Dose Correction:
            </label>
            <textarea
              id="correction-notes-input"
              rows={2}
              value={correctionNotes}
              onChange={(e) => setCorrectionNotes(e.target.value)}
              className="w-full rounded-xl border border-amber-300 bg-white p-2.5 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleSaveCorrection(correctingId)}
                className="rounded-xl px-4 py-2 text-xs font-bold btn-save"
              >
                Save Correction
              </button>
              <button
                type="button"
                onClick={() => setCorrectingId(null)}
                className="rounded-xl px-4 py-2 text-xs font-bold bg-slate-200 text-slate-800"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="rounded-xl bg-slate-900 text-slate-100 p-4 text-xs font-mono space-y-1 overflow-x-auto">
          <p className="text-teal-300 font-bold">
            space_for("{briefing?.patient?.id}").briefing("{briefing?.cue}")
          </p>
          <p>
            Allergies: {briefing?.activeAllergies?.map((a: any) => `${a.substance} [${a.sourceHospital}]`).join(' | ')}
          </p>
          <p>Hospitals Linked: {briefing?.memoryStats?.hospitalsLinked?.join(' → ')}</p>
          <p className="tabular-nums">
            Newest Report Wins: {briefing?.memoryStats?.newestReportWinsCount} active,{' '}
            {briefing?.memoryStats?.supersededCount} superseded
          </p>
        </div>
      </section>
    </div>
  );
}
