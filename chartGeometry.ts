export interface ChartPointInput {
  label: string;
  val: number;
  display: string;
  hospital?: string;
  doctor?: string;
  date?: string;
  referenceRange?: string;
  clinicalNote?: string;
  statusTag?: string;
}

export interface ComputedChartPoint extends ChartPointInput {
  index: number;
  x: number;
  y: number;
  pctX: number;
  pctY: number;
}

export interface ChartGeometry {
  points: ComputedChartPoint[];
  polylineStr: string;
  linePathStr: string;
  areaPathStr: string;
}

export function computeChartGeometry(
  rawPoints: ChartPointInput[],
  options: { width?: number; height?: number; padX?: number; padY?: number; min: number; max: number }
): ChartGeometry {
  const width = options.width ?? 360;
  const height = options.height ?? 135;
  const padX = options.padX ?? 34;
  const padY = options.padY ?? 22;
  const baselineY = height - 20;
  const spanY = Math.max(options.max - options.min, 0.001);

  if (rawPoints.length === 0) {
    return { points: [], polylineStr: '', linePathStr: '', areaPathStr: '' };
  }

  const points: ComputedChartPoint[] = rawPoints.map((pt, index) => {
    const ratioX = rawPoints.length === 1 ? 0.5 : index / (rawPoints.length - 1);
    const x = Number((padX + ratioX * (width - padX * 2)).toFixed(2));
    const clampedRatioY = Math.min(1, Math.max(0, (pt.val - options.min) / spanY));
    const plotBottom = height - padY - 12;
    const plotTop = padY;
    const y = Number((plotBottom - clampedRatioY * Math.max(10, plotBottom - plotTop)).toFixed(2));
    const pctX = Number(((x / width) * 100).toFixed(2));
    const pctY = Number(((y / height) * 100).toFixed(2));
    return { ...pt, index, x, y, pctX, pctY };
  });

  const polylineStr = points.map((p) => `${p.x},${p.y}`).join(' ');
  const linePathStr = `M ${points.map((p) => `${p.x} ${p.y}`).join(' L ')}`;
  const areaPathStr = `M ${points[0].x},${baselineY} L ${points.map((p) => `${p.x},${p.y}`).join(' L ')} L ${points[points.length - 1].x},${baselineY} Z`;

  return { points, polylineStr, linePathStr, areaPathStr };
}

export interface TooltipAnchor {
  horizontalAlign: 'left' | 'center' | 'right';
  verticalPlacement: 'above' | 'below';
  leftPct: number;
  topPct: number;
}

export function computeTooltipAnchor(pctX: number, pctY: number): TooltipAnchor {
  let horizontalAlign: 'left' | 'center' | 'right' = 'center';
  if (pctX <= 22) horizontalAlign = 'left';
  else if (pctX >= 78) horizontalAlign = 'right';

  const verticalPlacement: 'above' | 'below' = pctY < 42 ? 'below' : 'above';
  const leftPct = Math.min(92, Math.max(8, pctX));
  const topPct = Math.min(84, Math.max(14, pctY));

  return {
    horizontalAlign,
    verticalPlacement,
    leftPct,
    topPct
  };
}

export interface DoctorHistoryMilestone {
  id: string;
  stepNumber: number;
  shortHospital: string;
  hospital: string;
  department: string;
  doctor: string;
  visitDate: string;
  diagnosis: string;
  reason: string;
  medicinesSummary: string;
  labsSummary: string;
  hasAllergyOrigin: boolean;
  stoppedMedsCount: number;
  category: string;
}

export function buildDoctorHistoryMilestones(
  visits: Array<{
    id: string;
    hospital: string;
    department: string;
    doctor: string;
    visitDate: string;
    diagnosis: string;
    reason: string;
    visitCategory?: string;
    medicines?: Array<{ name: string; dose: string; status: string }>;
    tests?: Array<{ name: string; result: string }>;
  }>,
  allergies: Array<{ sourceHospital: string; substance: string; recordedDate: string }> = []
): DoctorHistoryMilestone[] {
  const chronological = [...(visits || [])].sort((a, b) =>
    (a.visitDate || '').localeCompare(b.visitDate || '')
  );

  return chronological.map((v, idx) => {
    const shortHospital = v.hospital
      .replace('IPGMER & ', '')
      .replace(' & Hospital', '')
      .replace('Medical College', 'Med Col')
      .trim();
    const meds = v.medicines || [];
    const tests = v.tests || [];
    const stoppedMedsCount = meds.filter((m) => m.status === 'STOPPED' || m.status === 'CHANGED').length;
    const hasAllergyOrigin = allergies.some(
      (a) =>
        a.sourceHospital.toLowerCase().includes(shortHospital.toLowerCase().split(' ')[0]) ||
        a.recordedDate === v.visitDate
    );

    return {
      id: v.id,
      stepNumber: idx + 1,
      shortHospital,
      hospital: v.hospital,
      department: v.department,
      doctor: v.doctor,
      visitDate: v.visitDate,
      diagnosis: v.diagnosis,
      reason: v.reason,
      medicinesSummary:
        meds.length > 0 ? meds.map((m) => `${m.name} (${m.status})`).join(', ') : 'No new Rx',
      labsSummary:
        tests.length > 0 ? tests.map((t) => `${t.name}: ${t.result}`).join(' · ') : 'Clinical OPD check',
      hasAllergyOrigin,
      stoppedMedsCount,
      category: v.visitCategory || 'Hospital Visit'
    };
  });
}
