import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
  X,
  Zap
} from 'lucide-react';
import {
  computeChartGeometry,
  computeTooltipAnchor,
  type ChartPointInput
} from '../utils/chartGeometry.ts';
import type { PatientContext } from '../types.ts';

interface CareTrailLiveChartsAndGraphProps {
  context: PatientContext;
  onToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
  onOpenBriefing: () => void;
}

type ScenarioId = 'amoxicillin' | 'cotrimoxazole' | 'repeat_cbc' | 'azithromycin';
type ChartMetricId = 'bp' | 'hb' | 'hba1c';
type FlowNodeId = 'sskm' | 'nrs' | 'cmc' | 'whatsapp' | 'gate';

const SCENARIO_META: Record<
  ScenarioId,
  {
    label: string;
    clash: boolean;
    warningOnly?: boolean;
    confidence: number;
    badgeText: string;
    headline: string;
    detail: string;
    affectedCount: number;
    blockedCostRs: number;
  }
> = {
  amoxicillin: {
    label: 'Amoxicillin 500mg (Penicillin Class)',
    clash: true,
    confidence: 98,
    badgeText: 'ALLERGY CLASH CAUGHT!',
    headline: 'SSKM PENICILLIN RECORD BLOCKED AMOXICILLIN',
    detail: 'Penicillin hypersensitivity logged at IPGMER & SSKM (2026-11-12) stopped unsafe Amoxicillin dispense across NRS & Pharmacy.',
    affectedCount: 4,
    blockedCostRs: 1450
  },
  cotrimoxazole: {
    label: 'Cotrimoxazole (Sulfa Drug Class)',
    clash: true,
    confidence: 96,
    badgeText: 'SULFA CLASH CAUGHT!',
    headline: 'SULFA ALLERGY RULE BLOCKED COTRIMOXAZOLE',
    detail: 'Recorded Sulfonamide allergy cross-checked instantaneously before dispensing.',
    affectedCount: 3,
    blockedCostRs: 980
  },
  repeat_cbc: {
    label: 'Repeat CBC Blood Test',
    clash: false,
    warningOnly: true,
    confidence: 94,
    badgeText: 'REPEAT TEST FLAGGED!',
    headline: 'RECENT CBC FROM NRS FOUND (WITHIN 6 WKS)',
    detail: 'Newest CBC (Hb 12.6 g/dL, WBC 7,800/µL at NRS) reused to avoid unnecessary needle prick and lab cost.',
    affectedCount: 2,
    blockedCostRs: 650
  },
  azithromycin: {
    label: 'Azithromycin 500mg (Safe Alternative)',
    clash: false,
    confidence: 99,
    badgeText: 'SAFE TO DISPENSE!',
    headline: 'ZERO ALLERGY CLASHES — VERIFIED ACROSS ALL HOSPITALS',
    detail: 'Macrolide antibiotic verified safe against Penicillin and Sulfa allergy history.',
    affectedCount: 0,
    blockedCostRs: 0
  }
};

export default function CareTrailLiveChartsAndGraph({
  context,
  onToast,
  onOpenBriefing
}: CareTrailLiveChartsAndGraphProps) {
  const [liveStreaming, setLiveStreaming] = useState(true);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [tick, setTick] = useState(0);

  // Live animated counter state (counts up smoothly on open & pulses live)
  const targetVisits = Math.max(context.memories.length, 3);
  const targetMeds = Math.max(context.activeMedicines.length, 4);
  const [eventsIngested, setEventsIngested] = useState(18);
  const [recordsSynced, setRecordsSynced] = useState(targetVisits * 6);
  const [safetyScore, setSafetyScore] = useState(91.2);
  const [repeatSaved, setRepeatSaved] = useState(2);

  // Interactive graph spread, smooth loading transitions & tooltip markers
  const [stage, setStage] = useState(4);
  const [replayingGraph, setReplayingGraph] = useState(false);
  const [selectedFacility, setSelectedFacility] = useState('NRS Medical College');
  const [selectedScenario, setSelectedScenario] = useState<ScenarioId>('amoxicillin');
  const [activeMetric, setActiveMetric] = useState<ChartMetricId>('bp');

  const [chartLoading, setChartLoading] = useState(true);
  const [chartAnimKey, setChartAnimKey] = useState(0);
  const [graphLoading, setGraphLoading] = useState(true);
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);
  const [pinnedPointIdx, setPinnedPointIdx] = useState<number | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<FlowNodeId | null>(null);
  const [pinnedNodeId, setPinnedNodeId] = useState<FlowNodeId | null>(null);

  const scenario = SCENARIO_META[selectedScenario];
  const activePointIdx = hoveredPointIdx ?? pinnedPointIdx;
  const activeNodeId = hoveredNodeId ?? pinnedNodeId;

  // Initial smooth loading transition for charts on mount
  useEffect(() => {
    const t1 = setTimeout(() => {
      setGraphLoading(false);
      setChartLoading(false);
    }, 240);
    return () => clearTimeout(t1);
  }, []);

  // Smooth loading transition when switching Clinical Recovery Chart metric
  const handleSelectMetric = (metric: ChartMetricId) => {
    if (metric === activeMetric) return;
    setHoveredPointIdx(null);
    setPinnedPointIdx(null);
    setChartLoading(true);
    setActiveMetric(metric);
    setTimeout(() => {
      setChartAnimKey((k) => k + 1);
      setChartLoading(false);
    }, 200);
  };

  // Live counting & streaming ticks
  useEffect(() => {
    if (!liveStreaming) return;
    const intervalMs = speed === 2 ? 750 : 1400;
    const timer = setInterval(() => {
      setTick((prev) => prev + 1);
      setEventsIngested((prev) => (prev >= 128 ? 42 : prev + 3));
      setRecordsSynced((prev) => (prev >= 36 ? targetVisits * 6 + 2 : prev + 1));
      setSafetyScore((prev) => {
        const base = scenario.clash ? 97.4 : scenario.warningOnly ? 95.8 : 99.1;
        const delta = Math.sin(Date.now() / 1200) * 0.6;
        const next = Number((base + delta).toFixed(1));
        return Math.min(99.9, Math.max(88.0, next || prev));
      });
      setRepeatSaved(scenario.warningOnly ? 3 : 2);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [liveStreaming, speed, targetVisits, scenario.clash, scenario.warningOnly]);

  // Replay graph step-by-step spread (1 -> 4)
  useEffect(() => {
    if (!replayingGraph) return;
    const stepTimer = setInterval(() => {
      setStage((prev) => {
        if (prev >= 4) {
          setReplayingGraph(false);
          return 4;
        }
        return prev + 1;
      });
    }, 800);
    return () => clearInterval(stepTimer);
  }, [replayingGraph]);

  const handleReplayJourney = () => {
    setEventsIngested(12);
    setRecordsSynced(4);
    setSafetyScore(84.0);
    setGraphLoading(true);
    setChartLoading(true);
    setHoveredNodeId(null);
    setPinnedNodeId(null);
    setStage(1);
    setTimeout(() => {
      setGraphLoading(false);
      setChartLoading(false);
      setChartAnimKey((k) => k + 1);
      setReplayingGraph(true);
    }, 220);
    setLiveStreaming(true);
    onToast('Replaying live cross-hospital care trail & safety propagation', 'info');
  };

  const handleTestPrescription = () => {
    setGraphLoading(true);
    setStage(1);
    setTimeout(() => {
      setGraphLoading(false);
      setReplayingGraph(true);
    }, 180);
    onToast(
      scenario.clash
        ? `Allergy Clash Blocked at ${selectedFacility}: ${scenario.label}`
        : scenario.warningOnly
        ? `Repeat Test Flagged at ${selectedFacility}: Using newer NRS CBC`
        : `Safe Verification Passed at ${selectedFacility}: ${scenario.label}`,
      scenario.clash ? 'error' : scenario.warningOnly ? 'info' : 'success'
    );
  };

  // Enriched doctor-history node metadata for interactive flow tooltips
  const flowNodeDetails: Record<
    FlowNodeId,
    {
      title: string;
      subtitle: string;
      date: string;
      status: string;
      tone: 'danger' | 'warn' | 'safe' | 'info';
      summary: string;
      pctX: number;
      pctY: number;
    }
  > = {
    sskm: {
      title: 'IPGMER & SSKM Hospital — General Medicine',
      subtitle: 'Dr. Soumyajit Sen · V1 Source Record',
      date: context.allergies[0]?.recordedDate || '2026-11-12',
      status: 'ALLERGY ORIGIN LOGGED',
      tone: 'warn',
      summary: `Logged ${context.allergies.map((a) => a.substance).join(' & ') || 'Penicillin'} hypersensitivity after urticaria. Baseline HbA1c 7.4% & CBC Hb 12.1 g/dL recorded.`,
      pctX: 16,
      pctY: 26
    },
    nrs: {
      title: 'NRS Medical College — Chest & Medicine OPD',
      subtitle: 'Dr. Rituparna Roy · V2 Follow-Up',
      date: context.memories[1]?.visitDate || '2026-11-26',
      status: 'NEWEST CBC WINS',
      tone: 'info',
      summary: 'Newer CBC normalized (Hb 12.6 g/dL, WBC 7,800/µL), superseding SSKM CBC. Started Telmisartan 40mg & bronchodilator inhaler.',
      pctX: 50,
      pctY: 26
    },
    cmc: {
      title: 'Calcutta Medical College — Endocrinology',
      subtitle: 'Dr. Debashis Ghosh · V3 Specialist Care',
      date: context.memories[0]?.visitDate || '2026-12-05',
      status: 'REPEAT LAB BLOCKED',
      tone: 'safe',
      summary: 'Added Atorvastatin 10mg HS after Lipid check (LDL 138). Avoided duplicate CBC order using NRS record.',
      pctX: 84,
      pctY: 26
    },
    whatsapp: {
      title: 'WhatsApp Front Desk & Caregiver Sync',
      subtitle: 'Multilingual Patient Recall (EN / বাংলা / HI)',
      date: 'Live Synced',
      status: 'ACTIVE REMINDERS',
      tone: 'info',
      summary: 'Synced upcoming OPD follow-ups, daily medication timings, and active allergy warnings directly to family recall.',
      pctX: 50,
      pctY: 74
    },
    gate: {
      title: `${selectedFacility} — Dispense & Briefing Gate`,
      subtitle: scenario.label,
      date: 'Real-Time Safety Shield',
      status: scenario.clash ? 'BLOCKED AT DISPENSE' : scenario.warningOnly ? 'REPEAT FLAGGED' : 'SAFE TO DISPENSE',
      tone: scenario.clash ? 'danger' : scenario.warningOnly ? 'warn' : 'safe',
      summary: scenario.detail,
      pctX: 84,
      pctY: 74
    }
  };

  // Chart data for animated SVG trend chart with full clinical tooltip metadata
  const chartData = useMemo(() => {
    if (activeMetric === 'bp') {
      const points: ChartPointInput[] = [
        {
          label: 'SSKM V1',
          val: 148,
          display: '148/94',
          hospital: 'IPGMER & SSKM Hospital',
          doctor: 'Dr. Soumyajit Sen',
          date: 'Visit 1 · Baseline',
          referenceRange: 'Target < 130/80 mmHg',
          clinicalNote: 'Elevated BP noted during fever workup; baseline logged.',
          statusTag: 'HIGH BASELINE'
        },
        {
          label: 'NRS V2',
          val: 146,
          display: '146/92',
          hospital: 'NRS Medical College',
          doctor: 'Dr. Rituparna Roy',
          date: 'Visit 2 · Rx Started',
          referenceRange: 'Target < 130/80 mmHg',
          clinicalNote: 'Telmisartan 40mg OD initiated for sustained BP control.',
          statusTag: 'RX STARTED'
        },
        {
          label: 'CMC V3',
          val: 138,
          display: '138/88',
          hospital: 'Calcutta Medical College',
          doctor: 'Dr. Debashis Ghosh',
          date: 'Visit 3 · Improving',
          referenceRange: 'Target < 130/80 mmHg',
          clinicalNote: '-8 mmHg systolic drop confirming Telmisartan adherence.',
          statusTag: 'IMPROVING'
        },
        {
          label: 'Today',
          val: 134,
          display: '134/86',
          hospital: 'Home / Caregiver Log',
          doctor: 'CareTrail Synced',
          date: 'Latest Reading',
          referenceRange: 'Target < 130/80 mmHg',
          clinicalNote: 'Overall -14 mmHg reduction from SSKM baseline.',
          statusTag: 'TRENDING GOOD'
        }
      ];
      return {
        title: 'Systolic Blood Pressure (mmHg)',
        unit: 'mmHg',
        delta: '↓ -14 mmHg',
        deltaUp: false,
        goodNote: 'Responding to Telmisartan 40mg started at NRS',
        points,
        min: 120,
        max: 160,
        stroke: '#e11d48',
        fill: 'rgba(244, 63, 94, 0.16)'
      };
    }
    if (activeMetric === 'hb') {
      const points: ChartPointInput[] = [
        {
          label: 'SSKM V1',
          val: 12.1,
          display: '12.1 g/dL',
          hospital: 'IPGMER & SSKM Hospital',
          doctor: 'Dr. Soumyajit Sen',
          date: 'Visit 1 · Baseline CBC',
          referenceRange: 'Normal 12.0–15.5 g/dL',
          clinicalNote: 'Borderline low Hb during acute respiratory infection (WBC 11,400).',
          statusTag: 'SUPERSEDED'
        },
        {
          label: 'Interim',
          val: 12.3,
          display: '12.3 g/dL',
          hospital: 'Clinic Follow-Up',
          doctor: 'OPD Review',
          date: 'Mid-Recovery Check',
          referenceRange: 'Normal 12.0–15.5 g/dL',
          clinicalNote: 'Post-infection recovery after Azithromycin course completed.',
          statusTag: 'RECOVERING'
        },
        {
          label: 'NRS V2',
          val: 12.6,
          display: '12.6 g/dL',
          hospital: 'NRS Medical College',
          doctor: 'Dr. Rituparna Roy',
          date: 'Visit 2 · Newest CBC',
          referenceRange: 'Normal 12.0–15.5 g/dL',
          clinicalNote: 'Newest CBC wins — WBC normalized to 7,800/µL; repeat tests blocked.',
          statusTag: 'NEWEST WINS'
        },
        {
          label: 'Projected',
          val: 12.9,
          display: '12.9 g/dL',
          hospital: 'CareTrail Trajectory',
          doctor: 'Nutrition & Recovery',
          date: 'Next OPD Target',
          referenceRange: 'Normal 12.0–15.5 g/dL',
          clinicalNote: 'Steady upward hemoglobin trend without unnecessary repeat pricks.',
          statusTag: 'ON TRACK'
        }
      ];
      return {
        title: 'Hemoglobin Recovery (CBC)',
        unit: 'g/dL',
        delta: '↑ +0.5 g/dL',
        deltaUp: true,
        goodNote: 'Improved between SSKM & NRS visits',
        points,
        min: 11.5,
        max: 13.5,
        stroke: '#0284c7',
        fill: 'rgba(14, 165, 233, 0.16)'
      };
    }
    const points: ChartPointInput[] = [
      {
        label: 'Prior Lab',
        val: 7.9,
        display: '7.9%',
        hospital: 'Private Diagnostic Lab',
        doctor: 'Baseline Screening',
        date: '3 Months Prior',
        referenceRange: 'Target < 7.0%',
        clinicalNote: 'Initial glycemic elevation before cross-hospital continuity.',
        statusTag: 'ELEVATED'
      },
      {
        label: 'SSKM V1',
        val: 7.4,
        display: '7.4%',
        hospital: 'IPGMER & SSKM Hospital',
        doctor: 'Dr. Soumyajit Sen',
        date: 'Visit 1 · Metformin BD',
        referenceRange: 'Target < 7.0%',
        clinicalNote: 'Metformin 500mg BD initiated after meals; HbA1c dropped -0.5%.',
        statusTag: 'IMPROVING'
      },
      {
        label: 'CMC V3',
        val: 7.2,
        display: '7.2%',
        hospital: 'Calcutta Medical College',
        doctor: 'Dr. Debashis Ghosh',
        date: 'Visit 3 · Endocrinology',
        referenceRange: 'Target < 7.0%',
        clinicalNote: 'Continued Metformin 500mg BD + Atorvastatin 10mg HS added.',
        statusTag: 'NEAR TARGET'
      },
      {
        label: 'Target',
        val: 6.9,
        display: '6.9%',
        hospital: 'Next Follow-Up Goal',
        doctor: 'OPD Care Plan',
        date: 'Scheduled Review',
        referenceRange: 'Target < 7.0%',
        clinicalNote: 'Projected glycemic goal on steady medication adherence.',
        statusTag: 'TARGET GOAL'
      }
    ];
    return {
      title: 'Blood Sugar Control (HbA1c %)',
      unit: '%',
      delta: '↓ Trending to 7.0%',
      deltaUp: false,
      goodNote: 'Metformin 500mg BD + Diet tracking',
      points,
      min: 6.4,
      max: 8.2,
      stroke: '#059669',
      fill: 'rgba(16, 185, 129, 0.16)'
    };
  }, [activeMetric]);

  const geometry = useMemo(
    () =>
      computeChartGeometry(chartData.points, {
        width: 360,
        height: 135,
        padX: 36,
        padY: 22,
        min: chartData.min,
        max: chartData.max
      }),
    [chartData]
  );

  const svgPoints = geometry.points;
  const polylineStr = geometry.polylineStr;
  const areaStr = geometry.areaPathStr;
  const activePoint =
    activePointIdx !== null && svgPoints[activePointIdx] ? svgPoints[activePointIdx] : null;
  const activePointTooltipAnchor = activePoint
    ? computeTooltipAnchor(activePoint.pctX, activePoint.pctY)
    : null;

  const gaugeRadius = 38;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCircumference * (1 - scenario.confidence / 100);

  return (
    <div className="space-y-6">
      {/* 1. Live Streaming Controls & Animated Counters */}
      <section className="neo-card neo-card-cream p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-2 border-slate-900/15">
          <div>
            <p className="text-xs font-mono font-extrabold uppercase tracking-wider text-slate-700">
              LIVE CARE CONTINUITY ENGINE · SSKM → NRS → CMC → PHARMACY
            </p>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-slate-950 mt-0.5">
              Dozens of Slips. One Living Record.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
              className="neo-btn rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-slate-950 tabular-nums"
            >
              {speed}x speed
            </button>

            <button
              type="button"
              onClick={() => setLiveStreaming((v) => !v)}
              className={`neo-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold tabular-nums ${
                liveStreaming ? 'bg-pink-300 text-slate-950' : 'bg-slate-200 text-slate-900'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  liveStreaming ? 'bg-rose-600 animate-ping' : 'bg-slate-500'
                }`}
              />
              {liveStreaming ? `Streaming ${eventsIngested} events` : 'Paused'}
            </button>

            <button
              type="button"
              onClick={handleReplayJourney}
              className="neo-btn inline-flex items-center gap-1.5 rounded-xl bg-pink-400 hover:bg-pink-300 px-3.5 py-1.5 text-xs font-extrabold text-slate-950"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay Live
            </button>
          </div>
        </div>

        {/* 4 Live Animated Metric Tiles */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="neo-card-sm bg-white p-4">
            <p className="text-3xl sm:text-4xl font-black text-slate-950 tabular-nums tracking-tight">
              {eventsIngested}
            </p>
            <p className="text-xs font-bold text-slate-700 mt-1">Clinical signals synced</p>
          </div>

          <div className="neo-card-sm bg-white p-4">
            <p className="text-3xl sm:text-4xl font-black text-slate-950 tabular-nums tracking-tight">
              {recordsSynced}
            </p>
            <p className="text-xs font-bold text-slate-700 mt-1">
              Rx & labs unified ({targetMeds} active)
            </p>
          </div>

          <div className="neo-card-sm neo-card-yellow p-4">
            <p className="text-3xl sm:text-4xl font-black text-slate-950 tabular-nums tracking-tight">
              {safetyScore.toFixed(1)}%
            </p>
            <p className="text-xs font-extrabold text-slate-900 mt-1">Allergy & clash shield</p>
          </div>

          <div className="neo-card-sm bg-white p-4 flex items-center justify-between">
            <div>
              <p className="text-3xl sm:text-4xl font-black text-slate-950 tabular-nums tracking-tight">
                {repeatSaved}
              </p>
              <p className="text-xs font-bold text-slate-700 mt-1">Repeat tests blocked</p>
            </div>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-slate-950 bg-emerald-300 animate-arrow-nudge">
              <TrendingUp className="h-4 w-4 text-slate-950" />
            </span>
          </div>
        </div>
      </section>

      {/* 2. Animated Cross-Hospital Continuity Graph + "Test Any Prescription" Box */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* Animated Node Flow Map (2 cols) */}
        <div className="lg:col-span-2 neo-card bg-white p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950">
                Hospital & Safety Flow Connections
              </h3>
              <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg border-2 border-slate-950 bg-sky-200 tabular-nums">
                Stage {stage}/4 · Live Graph
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-slate-800 mb-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 border border-slate-950" />
                Verified
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-300 border border-slate-950" />
                Review Flag
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-pink-400 border border-slate-950" />
                Allergy Clash Blocked
              </span>
              <span className="inline-flex items-center gap-1.5 text-rose-600 font-extrabold">
                -- Flowing Data Arrow
              </span>
            </div>

            {/* Interactive SVG Network Diagram with Smooth Loading Transition & Tooltip Markers */}
            <div className="relative rounded-xl border-2 border-slate-950 bg-slate-50/90 p-2 overflow-x-auto">
              {graphLoading ? (
                <div
                  data-testid="flow-graph-loading"
                  className="h-[220px] w-full flex flex-col items-center justify-center gap-3 rounded-lg bg-sky-50/80 animate-pulse p-4"
                >
                  <div className="h-3 w-44 rounded bg-slate-300" />
                  <div className="flex items-center gap-6">
                    <div className="h-14 w-28 rounded-xl bg-amber-200/80 border border-slate-300" />
                    <div className="h-1 w-10 rounded bg-slate-300" />
                    <div className="h-14 w-28 rounded-xl bg-sky-200/80 border border-slate-300" />
                    <div className="h-1 w-10 rounded bg-slate-300" />
                    <div className="h-14 w-28 rounded-xl bg-emerald-200/80 border border-slate-300" />
                  </div>
                  <p className="text-[11px] font-bold text-slate-600">
                    Syncing cross-hospital history markers...
                  </p>
                </div>
              ) : (
                <svg
                  viewBox="0 0 680 270"
                  className="w-full min-w-[560px] h-auto chart-fade-area"
                  role="img"
                  aria-label="Cross-hospital continuity and safety flow graph"
                >
                  <defs>
                    <marker
                      id="arrow-safe"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f766e" />
                    </marker>
                    <marker
                      id="arrow-danger"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#e11d48" />
                    </marker>
                  </defs>

                  {/* Subtle Grid Dots Inside Diagram */}
                  <pattern id="graph-dots" width="20" height="20" patternUnits="userSpaceOnUse">
                    <circle cx="2" cy="2" r="1" fill="#cbd5e1" />
                  </pattern>
                  <rect width="680" height="270" fill="url(#graph-dots)" className="pointer-events-none" />

                  {/* Animated Flowing Edges */}
                  {stage >= 2 && (
                    <path
                      id="path-sskm-nrs"
                      d="M 155 68 C 210 68, 225 68, 265 68"
                      fill="none"
                      stroke={scenario.clash ? '#e11d48' : '#0f766e'}
                      strokeWidth="2.8"
                      markerEnd={scenario.clash ? 'url(#arrow-danger)' : 'url(#arrow-safe)'}
                      className={`pointer-events-none ${scenario.clash ? 'animate-dash-danger' : 'animate-dash-flow'}`}
                    />
                  )}
                  {stage >= 2 && (
                    <path
                      id="path-sskm-wa"
                      d="M 125 98 C 160 155, 210 190, 265 190"
                      fill="none"
                      stroke="#0284c7"
                      strokeWidth="2.5"
                      markerEnd="url(#arrow-safe)"
                      className="pointer-events-none animate-dash-flow"
                    />
                  )}
                  {stage >= 3 && (
                    <path
                      id="path-nrs-cmc"
                      d="M 415 68 C 460 68, 470 68, 510 68"
                      fill="none"
                      stroke="#0f766e"
                      strokeWidth="2.5"
                      markerEnd="url(#arrow-safe)"
                      className="pointer-events-none animate-dash-flow"
                    />
                  )}
                  {stage >= 3 && (
                    <path
                      id="path-nrs-pharm"
                      d="M 350 98 C 390 150, 445 190, 510 190"
                      fill="none"
                      stroke={scenario.clash ? '#e11d48' : scenario.warningOnly ? '#d97706' : '#0f766e'}
                      strokeWidth="3"
                      markerEnd={scenario.clash ? 'url(#arrow-danger)' : 'url(#arrow-safe)'}
                      className={`pointer-events-none ${scenario.clash ? 'animate-dash-danger' : 'animate-dash-flow'}`}
                    />
                  )}
                  {stage >= 4 && (
                    <path
                      id="path-cmc-pharm"
                      d="M 590 98 L 590 154"
                      fill="none"
                      stroke="#0f766e"
                      strokeWidth="2.5"
                      markerEnd="url(#arrow-safe)"
                      className="pointer-events-none animate-dash-flow"
                    />
                  )}

                  {/* Traveling Pulse Dots Along Active Paths (CSS offset-path) */}
                  {stage >= 2 && (
                    <circle
                      r="4.5"
                      fill={scenario.clash ? '#e11d48' : '#0d9488'}
                      className="pointer-events-none animate-flow-dot"
                      style={{ offsetPath: "path('M 155 68 C 210 68, 225 68, 265 68')" }}
                    />
                  )}
                  {stage >= 3 && (
                    <circle
                      r="4.5"
                      fill={scenario.clash ? '#e11d48' : '#0284c7'}
                      className="pointer-events-none animate-flow-dot"
                      style={{ offsetPath: "path('M 350 98 C 390 150, 445 190, 510 190')" }}
                    />
                  )}

                  {/* Interactive Node 1: SSKM Hospital */}
                  <g
                    transform="translate(20, 32)"
                    role="button"
                    tabIndex={0}
                    aria-label="Inspect SSKM Hospital Visit 1 History Marker"
                    className="cursor-pointer focus:outline-none chart-marker-in"
                    style={{ animationDelay: '40ms' }}
                    onMouseEnter={() => setHoveredNodeId('sskm')}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    onFocus={() => setHoveredNodeId('sskm')}
                    onBlur={() => setHoveredNodeId(null)}
                    onClick={() => setPinnedNodeId((prev) => (prev === 'sskm' ? null : 'sskm'))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setPinnedNodeId((prev) => (prev === 'sskm' ? null : 'sskm'));
                      }
                    }}
                  >
                    <rect
                      x="-4"
                      y="-4"
                      width="144"
                      height="76"
                      rx="12"
                      fill="none"
                      stroke="#4f46e5"
                      strokeWidth="2.5"
                      strokeDasharray="4 3"
                      opacity={activeNodeId === 'sskm' ? 1 : 0}
                      className="pointer-events-none"
                    />
                    <rect width="136" height="68" rx="10" fill="#fde68a" stroke="#0f172a" strokeWidth="2.5" />
                    <rect x="8" y="-10" width="96" height="18" rx="5" fill="#0f172a" className="pointer-events-none" />
                    <text x="56" y="2" textAnchor="middle" fill="#fde047" fontSize="9" fontWeight="800" className="pointer-events-none">
                      SOURCE ALLERGY
                    </text>
                    <circle cx="123" cy="13" r="7" fill="#0f172a" className="pointer-events-none" />
                    <text x="123" y="16" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="900" className="pointer-events-none">
                      i
                    </text>
                    <text x="14" y="28" fill="#0f172a" fontSize="12" fontWeight="800" className="pointer-events-none">
                      SSKM Hospital
                    </text>
                    <text x="14" y="45" fill="#334155" fontSize="10" fontWeight="600" className="pointer-events-none">
                      Penicillin + CBC
                    </text>
                    <text x="14" y="59" fill="#0f766e" fontSize="9" fontWeight="700" className="pointer-events-none">
                      2026-11-12 · V1
                    </text>
                  </g>

                  {/* Interactive Node 2: NRS Medical College */}
                  <g
                    transform="translate(268, 32)"
                    opacity={stage >= 2 ? 1 : 0.45}
                    role="button"
                    tabIndex={0}
                    aria-label="Inspect NRS OPD Visit 2 History Marker"
                    className="cursor-pointer focus:outline-none chart-marker-in"
                    style={{ animationDelay: '130ms' }}
                    onMouseEnter={() => setHoveredNodeId('nrs')}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    onFocus={() => setHoveredNodeId('nrs')}
                    onBlur={() => setHoveredNodeId(null)}
                    onClick={() => setPinnedNodeId((prev) => (prev === 'nrs' ? null : 'nrs'))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setPinnedNodeId((prev) => (prev === 'nrs' ? null : 'nrs'));
                      }
                    }}
                  >
                    <rect
                      x="-4"
                      y="-4"
                      width="156"
                      height="76"
                      rx="12"
                      fill="none"
                      stroke="#4f46e5"
                      strokeWidth="2.5"
                      strokeDasharray="4 3"
                      opacity={activeNodeId === 'nrs' ? 1 : 0}
                      className="pointer-events-none"
                    />
                    <rect
                      width="148"
                      height="68"
                      rx="10"
                      fill={scenario.warningOnly ? '#fef3c7' : '#e0f2fe'}
                      stroke="#0f172a"
                      strokeWidth="2.5"
                    />
                    <circle cx="135" cy="13" r="7" fill="#0f172a" className="pointer-events-none" />
                    <text x="135" y="16" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="900" className="pointer-events-none">
                      i
                    </text>
                    <text x="14" y="26" fill="#0f172a" fontSize="12" fontWeight="800" className="pointer-events-none">
                      NRS OPD
                    </text>
                    <text x="14" y="43" fill="#334155" fontSize="10" fontWeight="600" className="pointer-events-none">
                      Newer CBC · Telmisartan
                    </text>
                    <text x="14" y="58" fill="#1d4ed8" fontSize="9" fontWeight="700" className="pointer-events-none">
                      2026-11-26 · V2
                    </text>
                  </g>

                  {/* Interactive Node 3: Calcutta Medical College */}
                  <g
                    transform="translate(514, 32)"
                    opacity={stage >= 3 ? 1 : 0.45}
                    role="button"
                    tabIndex={0}
                    aria-label="Inspect Calcutta Medical College Visit 3 History Marker"
                    className="cursor-pointer focus:outline-none chart-marker-in"
                    style={{ animationDelay: '220ms' }}
                    onMouseEnter={() => setHoveredNodeId('cmc')}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    onFocus={() => setHoveredNodeId('cmc')}
                    onBlur={() => setHoveredNodeId(null)}
                    onClick={() => setPinnedNodeId((prev) => (prev === 'cmc' ? null : 'cmc'))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setPinnedNodeId((prev) => (prev === 'cmc' ? null : 'cmc'));
                      }
                    }}
                  >
                    <rect
                      x="-4"
                      y="-4"
                      width="156"
                      height="76"
                      rx="12"
                      fill="none"
                      stroke="#4f46e5"
                      strokeWidth="2.5"
                      strokeDasharray="4 3"
                      opacity={activeNodeId === 'cmc' ? 1 : 0}
                      className="pointer-events-none"
                    />
                    <rect width="148" height="68" rx="10" fill="#d1fae5" stroke="#0f172a" strokeWidth="2.5" />
                    <circle cx="135" cy="13" r="7" fill="#0f172a" className="pointer-events-none" />
                    <text x="135" y="16" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="900" className="pointer-events-none">
                      i
                    </text>
                    <text x="14" y="26" fill="#0f172a" fontSize="12" fontWeight="800" className="pointer-events-none">
                      Calcutta Med Col
                    </text>
                    <text x="14" y="43" fill="#334155" fontSize="10" fontWeight="600" className="pointer-events-none">
                      Lipid + Atorvastatin
                    </text>
                    <text x="14" y="58" fill="#047857" fontSize="9" fontWeight="700" className="pointer-events-none">
                      2026-12-05 · V3
                    </text>
                  </g>

                  {/* Interactive Node 4: WhatsApp Front Desk */}
                  <g
                    transform="translate(268, 160)"
                    opacity={stage >= 2 ? 1 : 0.45}
                    role="button"
                    tabIndex={0}
                    aria-label="Inspect WhatsApp Desk Sync Marker"
                    className="cursor-pointer focus:outline-none chart-marker-in"
                    style={{ animationDelay: '180ms' }}
                    onMouseEnter={() => setHoveredNodeId('whatsapp')}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    onFocus={() => setHoveredNodeId('whatsapp')}
                    onBlur={() => setHoveredNodeId(null)}
                    onClick={() => setPinnedNodeId((prev) => (prev === 'whatsapp' ? null : 'whatsapp'))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setPinnedNodeId((prev) => (prev === 'whatsapp' ? null : 'whatsapp'));
                      }
                    }}
                  >
                    <rect
                      x="-4"
                      y="-4"
                      width="156"
                      height="76"
                      rx="12"
                      fill="none"
                      stroke="#4f46e5"
                      strokeWidth="2.5"
                      strokeDasharray="4 3"
                      opacity={activeNodeId === 'whatsapp' ? 1 : 0}
                      className="pointer-events-none"
                    />
                    <rect width="148" height="68" rx="10" fill="#fff9e6" stroke="#0f172a" strokeWidth="2.5" />
                    <circle cx="135" cy="13" r="7" fill="#0f172a" className="pointer-events-none" />
                    <text x="135" y="16" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="900" className="pointer-events-none">
                      i
                    </text>
                    <text x="14" y="26" fill="#0f172a" fontSize="12" fontWeight="800" className="pointer-events-none">
                      WhatsApp Desk
                    </text>
                    <text x="14" y="43" fill="#334155" fontSize="10" fontWeight="600" className="pointer-events-none">
                      Bengali/EN Recall
                    </text>
                    <text x="14" y="58" fill="#0f766e" fontSize="9" fontWeight="700" className="pointer-events-none">
                      Follow-up Synced
                    </text>
                  </g>

                  {/* Interactive Node 5: Pharmacy / 30s Briefing Gate */}
                  <g
                    transform="translate(514, 160)"
                    opacity={stage >= 4 ? 1 : 0.6}
                    role="button"
                    tabIndex={0}
                    aria-label="Inspect Dispense Safety Gate Marker"
                    className="cursor-pointer focus:outline-none chart-marker-in"
                    style={{ animationDelay: '280ms' }}
                    onMouseEnter={() => setHoveredNodeId('gate')}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    onFocus={() => setHoveredNodeId('gate')}
                    onBlur={() => setHoveredNodeId(null)}
                    onClick={() => setPinnedNodeId((prev) => (prev === 'gate' ? null : 'gate'))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setPinnedNodeId((prev) => (prev === 'gate' ? null : 'gate'));
                      }
                    }}
                  >
                    <rect
                      x="-4"
                      y="-4"
                      width="156"
                      height="76"
                      rx="12"
                      fill="none"
                      stroke="#4f46e5"
                      strokeWidth="2.5"
                      strokeDasharray="4 3"
                      opacity={activeNodeId === 'gate' ? 1 : 0}
                      className="pointer-events-none"
                    />
                    <rect
                      width="148"
                      height="68"
                      rx="10"
                      fill={scenario.clash ? '#fbcfe8' : scenario.warningOnly ? '#fde68a' : '#d1fae5'}
                      stroke={scenario.clash ? '#be123c' : '#0f172a'}
                      strokeWidth={scenario.clash ? '3' : '2.5'}
                    />
                    <rect
                      x="8"
                      y="-10"
                      width="116"
                      height="18"
                      rx="5"
                      fill={scenario.clash ? '#e11d48' : '#0f172a'}
                      className="pointer-events-none"
                    />
                    <text x="66" y="2" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="800" className="pointer-events-none">
                      {scenario.clash ? 'CLASH BLOCKED' : scenario.warningOnly ? 'REPEAT FLAGGED' : 'SAFE GATE'}
                    </text>
                    <circle cx="135" cy="13" r="7" fill="#0f172a" className="pointer-events-none" />
                    <text x="135" y="16" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="900" className="pointer-events-none">
                      i
                    </text>
                    <text x="14" y="28" fill="#0f172a" fontSize="12" fontWeight="800" className="pointer-events-none">
                      {selectedFacility.split(' ')[0]} Check
                    </text>
                    <text x="14" y="44" fill="#334155" fontSize="10" fontWeight="700" className="pointer-events-none">
                      {scenario.label.split(' ')[0]}
                    </text>
                    <text
                      x="14"
                      y="59"
                      fill={scenario.clash ? '#be123c' : '#047857'}
                      fontSize="9"
                      fontWeight="800"
                      className="pointer-events-none"
                    >
                      {scenario.clash ? 'STOPPED AT DISPENSE' : 'VERIFIED'}
                    </text>
                  </g>
                </svg>
              )}
            </div>

            {/* Interactive Hospital Node Tooltip Inspector */}
            <div className="mt-3">
              {activeNodeId ? (
                <div
                  role="status"
                  data-testid="flow-node-tooltip"
                  className="neo-card-sm bg-[#fff9e6] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all duration-200"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded border border-slate-950 px-2 py-0.5 text-[10px] font-black uppercase ${
                          flowNodeDetails[activeNodeId].tone === 'danger'
                            ? 'bg-rose-500 text-white'
                            : flowNodeDetails[activeNodeId].tone === 'warn'
                            ? 'bg-amber-300 text-slate-950'
                            : flowNodeDetails[activeNodeId].tone === 'safe'
                            ? 'bg-emerald-300 text-slate-950'
                            : 'bg-sky-300 text-slate-950'
                        }`}
                      >
                        {flowNodeDetails[activeNodeId].status}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-slate-600">
                        {flowNodeDetails[activeNodeId].date}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-black text-slate-950">
                      {flowNodeDetails[activeNodeId].title}
                    </p>
                    <p className="text-[11px] font-bold text-indigo-800">
                      {flowNodeDetails[activeNodeId].subtitle}
                    </p>
                    <p className="text-xs text-slate-800 leading-relaxed">
                      {flowNodeDetails[activeNodeId].summary}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={onOpenBriefing}
                      className="neo-btn rounded-lg px-3 py-1.5 text-[11px] font-black btn-briefing whitespace-nowrap"
                    >
                      Open 30s Briefing →
                    </button>
                    {pinnedNodeId && (
                      <button
                        type="button"
                        aria-label="Close hospital marker tooltip"
                        onClick={() => setPinnedNodeId(null)}
                        className="rounded-lg border border-slate-950 bg-white p-1 text-slate-700 hover:bg-slate-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2 text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                  Hover or tap any hospital node marker above to inspect clinician, dates & safety details.
                </div>
              )}
            </div>
          </div>

          {/* Interactive Scrubber + Replay Spread Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setStage(1);
                setReplayingGraph(true);
              }}
              className="neo-btn inline-flex items-center gap-1.5 rounded-xl bg-pink-400 hover:bg-pink-300 px-4 py-2 text-xs font-extrabold text-slate-950"
            >
              {replayingGraph ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              Replay Spread
            </button>

            <div className="flex items-center gap-3 flex-1 min-w-[200px]">
              <input
                aria-label="Care flow stage scrubber"
                type="range"
                min={1}
                max={4}
                value={stage}
                onChange={(e) => {
                  setReplayingGraph(false);
                  setStage(Number(e.target.value));
                }}
                className="w-full accent-pink-500 cursor-pointer"
              />
              <span className="font-mono text-xs font-extrabold text-slate-900 whitespace-nowrap tabular-nums">
                T+{stage} · {stage}/4 hops
              </span>
            </div>
          </div>
        </div>

        {/* Bright Yellow "TEST ANY PRESCRIPTION" Interactive Box */}
        <div className="neo-card neo-card-yellow p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
                <Zap className="h-5 w-5 text-slate-950" />
                Test Anything
              </h3>
              <span className="font-mono text-[11px] font-bold text-slate-900">LIVE RULES</span>
            </div>
            <p className="text-xs font-medium text-slate-900 leading-relaxed mb-4">
              Pick any Kolkata hospital or pharmacy and test a proposed prescription or repeat lab. CareTrail checks the live patient memory graph automatically.
            </p>

            <div className="space-y-3">
              <div>
                <label htmlFor="sim-facility" className="block text-[11px] font-extrabold uppercase text-slate-900 mb-1">
                  Hospital / Clinic
                </label>
                <select
                  id="sim-facility"
                  value={selectedFacility}
                  onChange={(e) => setSelectedFacility(e.target.value)}
                  className="w-full rounded-xl border-2 border-slate-950 bg-white px-3 py-2 text-xs font-bold text-slate-950"
                >
                  <option>NRS Medical College</option>
                  <option>Calcutta Medical College</option>
                  <option>MedPlus Pharmacy Park St</option>
                  <option>SSKM Follow-up OPD</option>
                </select>
              </div>

              <div>
                <label htmlFor="sim-scenario" className="block text-[11px] font-extrabold uppercase text-slate-900 mb-1">
                  Proposed Prescription / Lab
                </label>
                <select
                  id="sim-scenario"
                  value={selectedScenario}
                  onChange={(e) => setSelectedScenario(e.target.value as ScenarioId)}
                  className="w-full rounded-xl border-2 border-slate-950 bg-white px-3 py-2 text-xs font-bold text-slate-950"
                >
                  <option value="amoxicillin">Amoxicillin 500mg (Penicillin Clash)</option>
                  <option value="cotrimoxazole">Cotrimoxazole (Sulfa Clash)</option>
                  <option value="repeat_cbc">Repeat CBC Blood Test</option>
                  <option value="azithromycin">Azithromycin 500mg (Safe Alt)</option>
                </select>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleTestPrescription}
            className="neo-btn mt-5 w-full rounded-xl bg-pink-400 hover:bg-pink-300 px-4 py-3 text-xs font-black uppercase tracking-wide text-slate-950"
          >
            Test {selectedScenario === 'azithromycin' ? 'Safe Dispense' : 'Safety Shield'} →
          </button>
        </div>
      </section>

      {/* 3. Root Signal Starburst + Confidence Ring + Candidate Ranking + Animated Vitals Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Starburst Sticker + Animated SVG Confidence Ring + Multi-Bar Candidate Ranking */}
        <div className="neo-card bg-white p-5 relative overflow-visible">
          <div className="absolute -top-5 right-4 z-10 rotate-3">
            <div
              className={`px-4 py-2 text-[11px] font-black uppercase tracking-wider border-2 border-slate-950 shadow-[3px_3px_0px_#0f172a] rounded-xl ${
                scenario.clash ? 'bg-amber-300 text-slate-950' : 'bg-emerald-300 text-slate-950'
              }`}
            >
              ★ {scenario.badgeText}
            </div>
          </div>

          <div className="flex items-center gap-4 pt-2">
            {/* Circular Animated Percentage Gauge */}
            <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 96 96" className="h-24 w-24 -rotate-90">
                <circle
                  cx="48"
                  cy="48"
                  r={gaugeRadius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="8"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={gaugeRadius}
                  fill="none"
                  stroke={scenario.clash ? '#ec4899' : '#059669'}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={gaugeCircumference}
                  strokeDashoffset={gaugeOffset}
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <span className="absolute text-xl font-black text-slate-950 tabular-nums">
                {scenario.confidence}%
              </span>
            </div>

            <div>
              <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950">
                {scenario.headline}
              </h3>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{scenario.detail}</p>
            </div>
          </div>

          {/* Multi-Bar Safety & Continuity Ranking Matrix */}
          <div className="mt-5 border-t-2 border-slate-900/10 pt-4 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-extrabold uppercase text-slate-600">
              <span>Drug / Check Candidate</span>
              <span>Safety · Recency · Match</span>
            </div>
            {[
              {
                name: 'Azithromycin 500mg',
                note: 'Recommended safe antibiotic',
                bars: [96, 92, 95],
                safe: true
              },
              {
                name: 'Existing NRS CBC (Hb 12.6)',
                note: 'Supersedes SSKM Nov 12 CBC',
                bars: [100, 88, 94],
                safe: true
              },
              {
                name: 'Amoxicillin 500mg',
                note: 'Penicillin class allergy clash',
                bars: [14, 70, 98],
                safe: false
              }
            ].map((row) => (
              <div
                key={row.name}
                className={`rounded-xl border-2 border-slate-950 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  row.safe ? 'bg-slate-50' : 'bg-pink-100'
                }`}
              >
                <div>
                  <p className="text-xs font-extrabold text-slate-950 flex items-center gap-1.5">
                    {row.safe ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                    ) : (
                      <ShieldAlert className="h-3.5 w-3.5 text-rose-700 shrink-0" />
                    )}
                    {row.name}
                  </p>
                  <p className="text-[11px] text-slate-700">{row.note}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {row.bars.map((pct, bIdx) => (
                    <div
                      key={bIdx}
                      className="h-2.5 w-11 rounded-full border border-slate-950 bg-white overflow-hidden"
                    >
                      <div
                        className={`h-full transition-all duration-700 ${
                          row.safe ? 'bg-sky-400' : 'bg-pink-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Animated Moving SVG Clinical Chart & Cross-Hospital Arrow Stepper */}
        <div className="neo-card bg-white p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
                  <Activity className="h-5 w-5 text-rose-600" />
                  Live Clinical Recovery Chart
                </h3>
                <p className="text-xs font-semibold text-slate-600">{chartData.title}</p>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-lg border-2 border-slate-950 px-2.5 py-1 text-xs font-extrabold tabular-nums ${
                  chartData.deltaUp ? 'bg-emerald-300 text-slate-950' : 'bg-amber-300 text-slate-950'
                }`}
              >
                {chartData.deltaUp ? (
                  <TrendingUp className="h-3.5 w-3.5 animate-arrow-nudge" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5 animate-arrow-nudge" />
                )}
                {chartData.delta}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-3">
              {[
                { id: 'bp' as const, label: 'Blood Pressure' },
                { id: 'hb' as const, label: 'Hemoglobin (CBC)' },
                { id: 'hba1c' as const, label: 'HbA1c Sugar' }
              ].map((tab) => (
                <button
                  type="button"
                  key={tab.id}
                  onClick={() => handleSelectMetric(tab.id)}
                  className={`neo-btn rounded-lg px-3 py-1.5 text-xs font-extrabold ${
                    activeMetric === tab.id
                      ? 'bg-slate-950 text-white'
                      : 'bg-sky-100 text-slate-950 hover:bg-sky-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Animated SVG Line & Area Chart with Loading Shimmer & Interactive Tooltip Markers */}
            <div className="relative rounded-xl border-2 border-slate-950 bg-slate-50 p-3">
              {chartLoading ? (
                <div
                  data-testid="recovery-chart-loading"
                  className="h-44 flex flex-col justify-between rounded-lg bg-white/80 p-3 animate-pulse"
                >
                  <div className="flex justify-between">
                    <div className="h-3 w-32 rounded bg-slate-200" />
                    <div className="h-3 w-16 rounded bg-amber-200" />
                  </div>
                  <div className="h-20 w-full rounded-lg bg-sky-100/80 border border-slate-200" />
                  <div className="flex justify-between">
                    <div className="h-2.5 w-12 rounded bg-slate-200" />
                    <div className="h-2.5 w-12 rounded bg-slate-200" />
                    <div className="h-2.5 w-12 rounded bg-slate-200" />
                    <div className="h-2.5 w-12 rounded bg-slate-200" />
                  </div>
                </div>
              ) : (
                <>
                  <div className="relative">
                    <svg
                      key={chartAnimKey}
                      viewBox="0 0 360 135"
                      className="w-full h-36 overflow-visible"
                      role="img"
                      aria-label={`${chartData.title} interactive trend chart`}
                    >
                      {/* Subtle Horizontal Reference Gridlines */}
                      {[32, 68, 104].map((gy) => (
                        <line
                          key={gy}
                          x1="28"
                          y1={gy}
                          x2="332"
                          y2={gy}
                          stroke="#e2e8f0"
                          strokeDasharray="3 3"
                          strokeWidth="1"
                          className="pointer-events-none"
                        />
                      ))}

                      <path d={areaStr} fill={chartData.fill} className="pointer-events-none chart-fade-area" />
                      <polyline
                        fill="none"
                        stroke={chartData.stroke}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={polylineStr}
                        className="pointer-events-none chart-draw-line"
                      />

                      {/* Vertical Crosshair Guide on Active Marker */}
                      {activePoint && (
                        <line
                          x1={activePoint.x}
                          y1={16}
                          x2={activePoint.x}
                          y2={115}
                          stroke="#0f172a"
                          strokeWidth="1.5"
                          strokeDasharray="4 3"
                          className="pointer-events-none"
                        />
                      )}

                      {/* Moving Highlight Pulse Along Chart Line */}
                      <circle
                        r="4.5"
                        fill={chartData.stroke}
                        stroke="#0f172a"
                        strokeWidth="1.5"
                        className="pointer-events-none animate-flow-dot"
                        style={{
                          offsetPath: `path('${geometry.linePathStr}')`,
                          animationDuration: '2.8s'
                        }}
                      />

                      {/* X-Axis Labels (kept outside marker button bounding boxes) */}
                      <g className="pointer-events-none">
                        {svgPoints.map((pt, i) => {
                          const isSelected = activePointIdx === i;
                          return (
                            <text
                              key={`lbl-${pt.label}`}
                              x={pt.x}
                              y="129"
                              textAnchor="middle"
                              fontSize="9.5"
                              fontWeight={isSelected ? '900' : '700'}
                              fill={isSelected ? '#0f172a' : '#475569'}
                            >
                              {pt.label}
                            </text>
                          );
                        })}
                      </g>

                      {svgPoints.map((pt, i) => {
                        const isSelected = activePointIdx === i;
                        return (
                          <g
                            key={pt.label}
                            role="button"
                            tabIndex={0}
                            aria-label={`${pt.label}: ${pt.display} at ${pt.hospital || 'Clinic'}`}
                            className="cursor-pointer focus:outline-none chart-marker-in"
                            style={{ animationDelay: `${i * 110}ms` }}
                            onMouseEnter={() => setHoveredPointIdx(i)}
                            onMouseLeave={() => setHoveredPointIdx(null)}
                            onFocus={() => setHoveredPointIdx(i)}
                            onBlur={() => setHoveredPointIdx(null)}
                            onClick={() => setPinnedPointIdx((prev) => (prev === i ? null : i))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setPinnedPointIdx((prev) => (prev === i ? null : i));
                              }
                            }}
                          >
                            {/* Active Marker Outer Ring (fixed DOM slot via opacity) */}
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r="11"
                              fill={chartData.fill}
                              stroke={chartData.stroke}
                              strokeWidth="2"
                              opacity={isSelected ? 1 : 0}
                              className="pointer-events-none"
                            />

                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={isSelected ? '7' : '5.5'}
                              fill={isSelected ? chartData.stroke : '#ffffff'}
                              stroke="#0f172a"
                              strokeWidth="2.5"
                              className="pointer-events-none"
                            />
                            <text
                              x={pt.x}
                              y={pt.y - 11}
                              textAnchor="middle"
                              fontSize="10"
                              fontWeight="800"
                              fill="#0f172a"
                              className="pointer-events-none"
                            >
                              {pt.display.split(' ')[0]}
                            </text>

                            {/* Stable Last-Child Transparent Hit Target */}
                            <circle cx={pt.x} cy={pt.y} r="17" fill="transparent" />
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Anchored Interactive Marker Tooltip Inspector (zero overlap with metric tabs or curve) */}
                  {activePoint ? (
                    <div
                      role="tooltip"
                      data-testid="chart-marker-tooltip"
                      className="mt-2.5 rounded-xl border-2 border-slate-950 bg-[#fff9e6] p-3 shadow-[3px_3px_0px_#0f172a] chart-fade-area"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded border border-slate-950 bg-amber-300 px-1.5 py-0.5 text-[10px] font-black uppercase text-slate-950">
                              {activePoint.statusTag || activePoint.label}
                            </span>
                            <span className="text-xs font-black text-slate-950">
                              {activePoint.display}{' '}
                              <span className="font-semibold text-slate-600">({activePoint.label})</span>
                            </span>
                          </div>
                          <p className="text-[11px] font-bold text-indigo-800">
                            {activePoint.hospital} · {activePoint.doctor}
                          </p>
                          <p className="text-[11px] text-slate-800 leading-snug">
                            {activePoint.clinicalNote}
                          </p>
                          {activePoint.referenceRange && (
                            <p className="text-[10px] font-mono font-bold text-emerald-800">
                              {activePoint.referenceRange}
                            </p>
                          )}
                        </div>
                        {pinnedPointIdx !== null && (
                          <button
                            type="button"
                            aria-label="Close point tooltip"
                            onClick={() => setPinnedPointIdx(null)}
                            className="rounded-lg border border-slate-950 bg-white p-1 text-slate-700 hover:bg-slate-100 shrink-0"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                        <FlaskConical className="h-3.5 w-3.5 text-teal-700 shrink-0" />
                        {chartData.goodNote}
                      </p>
                      <span className="text-[10px] font-bold text-indigo-700">
                        Hover or click any marker
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Interactive Cross-Hospital Arrow Stepper */}
          <div className="mt-4 pt-3 border-t-2 border-slate-900/10">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-black uppercase text-slate-700">
                Care Continuity Arrow Chain
              </span>
              <button
                type="button"
                onClick={onOpenBriefing}
                className="text-xs font-extrabold text-indigo-700 hover:underline inline-flex items-center gap-1"
              >
                Open 30s Briefing <ArrowRight className="h-3.5 w-3.5 animate-arrow-nudge" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
              <span className="rounded-full border-2 border-slate-950 bg-pink-200 px-2.5 py-1">
                V1 SSKM Allergy
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-950 animate-arrow-nudge shrink-0" />
              <span className="rounded-full border-2 border-slate-950 bg-sky-200 px-2.5 py-1">
                V2 NRS CBC
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-950 animate-arrow-nudge shrink-0" />
              <span className="rounded-full border-2 border-slate-950 bg-emerald-200 px-2.5 py-1">
                V3 CMC Meds
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-950 animate-arrow-nudge shrink-0" />
              <span className="rounded-full border-2 border-slate-950 bg-amber-300 px-2.5 py-1">
                Live Check #{tick % 10}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
