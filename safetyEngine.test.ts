import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkAllergyClash,
  computeNewestReportWins,
  checkRepeatTests
} from './safetyEngine.ts';
import type { AllergyRecord, VisitMemory } from './types.ts';

test('checkAllergyClash catches Penicillin drug-class clash with Amoxicillin & Augmentin', () => {
  const allergies: AllergyRecord[] = [
    {
      id: 'a1',
      substance: 'Penicillin',
      drugClass: 'penicillin',
      severity: 'HIGH',
      reaction: 'Urticaria & wheezing',
      sourceHospital: 'IPGMER & SSKM Hospital',
      recordedDate: '2026-11-12',
      active: true
    }
  ];

  const clashes = checkAllergyClash(allergies, ['Amoxicillin 500mg', 'Paracetamol 650mg']);
  assert.equal(clashes.length, 1);
  assert.equal(clashes[0].type, 'ALLERGY_CLASH');
  assert.equal(clashes[0].severity, 'CRITICAL');
  assert.match(clashes[0].message, /SSKM/);

  const stoppedOnly = checkAllergyClash(allergies, [
    { name: 'Amoxicillin 500mg', dose: 'TID', status: 'STOPPED' }
  ]);
  assert.equal(stoppedOnly.length, 0);
});

test('computeNewestReportWins marks newer CBC as newest and supersedes older CBC', () => {
  const memories: VisitMemory[] = [
    {
      id: 'm1',
      hospital: 'SSKM',
      department: 'Med',
      doctor: 'Dr Sen',
      visitDate: '2026-11-10',
      reason: 'Fever',
      diagnosis: 'LRTI',
      notes: '',
      followUpDate: '',
      sourceType: 'ocr',
      confirmed: true,
      medicines: [],
      tests: [{ id: 't1', name: 'CBC', category: 'CBC', result: 'WBC 11400', date: '2026-11-10', hospital: 'SSKM' }]
    },
    {
      id: 'm2',
      hospital: 'NRS',
      department: 'Chest',
      doctor: 'Dr Roy',
      visitDate: '2026-12-01',
      reason: 'Follow-up',
      diagnosis: 'Resolved',
      notes: '',
      followUpDate: '',
      sourceType: 'voice',
      confirmed: true,
      medicines: [],
      tests: [{ id: 't2', name: 'CBC', category: 'CBC', result: 'WBC 7800', date: '2026-12-01', hospital: 'NRS' }]
    }
  ];

  const reports = computeNewestReportWins(memories);
  assert.equal(reports.length, 2);
  assert.equal(reports[0].id, 't2');
  assert.equal(reports[0].isNewest, true);
  assert.equal(reports[1].id, 't1');
  assert.equal(reports[1].isNewest, false);
  assert.equal(reports[1].supersededBy?.hospital, 'NRS');
});

test('checkRepeatTests flags CBC within 6-week lookback and ignores older tests', () => {
  const refNow = new Date('2026-12-12T00:00:00Z').getTime();
  const existing = [
    {
      id: 't_recent',
      name: 'CBC (Complete Blood Count)',
      category: 'CBC',
      result: 'Hb 12.6 g/dL',
      date: '2026-11-28',
      hospital: 'NRS Medical College'
    },
    {
      id: 't_old',
      name: 'Lipid Profile',
      category: 'LIPID',
      result: 'LDL 140',
      date: '2026-08-01',
      hospital: 'SSKM'
    }
  ];

  const warnings = checkRepeatTests(existing, ['CBC', 'Lipid Profile'], 6, refNow);
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].type, 'REPEAT_TEST');
  assert.equal(warnings[0].previousHospital, 'NRS Medical College');
});
