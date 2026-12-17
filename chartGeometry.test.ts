import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDoctorHistoryMilestones,
  computeChartGeometry,
  computeTooltipAnchor
} from './chartGeometry.ts';

test('computeChartGeometry scales points into SVG bounds and builds valid paths', () => {
  const geo = computeChartGeometry(
    [
      { label: 'V1', val: 148, display: '148/94' },
      { label: 'V2', val: 134, display: '134/86' }
    ],
    { min: 120, max: 160 }
  );

  assert.equal(geo.points.length, 2);
  assert.ok(geo.points[0].x < geo.points[1].x);
  assert.ok(geo.points[0].y < geo.points[1].y); // Higher BP value -> higher on chart (smaller SVG Y)
  assert.ok(geo.linePathStr.startsWith('M '));
  assert.ok(geo.areaPathStr.endsWith(' Z'));
});

test('computeTooltipAnchor keeps edge points clamped away from container clipping', () => {
  const leftEdge = computeTooltipAnchor(5, 20);
  assert.equal(leftEdge.horizontalAlign, 'left');
  assert.equal(leftEdge.verticalPlacement, 'below');
  assert.ok(leftEdge.leftPct >= 8);

  const rightEdge = computeTooltipAnchor(96, 80);
  assert.equal(rightEdge.horizontalAlign, 'right');
  assert.equal(rightEdge.verticalPlacement, 'above');
  assert.ok(rightEdge.leftPct <= 92);
});

test('buildDoctorHistoryMilestones sorts chronologically and tags allergy origin visits', () => {
  const milestones = buildDoctorHistoryMilestones(
    [
      {
        id: 'v2',
        hospital: 'NRS Medical College & Hospital',
        department: 'Chest OPD',
        doctor: 'Dr. R. Roy',
        visitDate: '2026-11-26',
        diagnosis: 'Airway reactivity',
        reason: 'Cough review',
        medicines: [{ name: 'Telmisartan 40mg', dose: '1 OD', status: 'ACTIVE' }],
        tests: [{ name: 'CBC', result: 'Hb 12.6' }]
      },
      {
        id: 'v1',
        hospital: 'IPGMER & SSKM Hospital',
        department: 'Medicine',
        doctor: 'Dr. S. Sen',
        visitDate: '2026-11-12',
        diagnosis: 'LRTI + Penicillin Allergy',
        reason: 'Fever',
        medicines: [{ name: 'Amoxicillin 500mg', dose: 'TID', status: 'STOPPED' }],
        tests: []
      }
    ],
    [{ sourceHospital: 'IPGMER & SSKM Hospital', substance: 'Penicillin', recordedDate: '2026-11-12' }]
  );

  assert.equal(milestones.length, 2);
  assert.equal(milestones[0].id, 'v1');
  assert.equal(milestones[0].hasAllergyOrigin, true);
  assert.equal(milestones[0].stoppedMedsCount, 1);
  assert.equal(milestones[1].id, 'v2');
  assert.equal(milestones[1].hasAllergyOrigin, false);
});
