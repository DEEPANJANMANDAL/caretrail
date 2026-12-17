import type {
  AllergyRecord,
  DiagnosticTestItem,
  MedicineItem,
  SafetyAlert,
  VisitMemory
} from './types.ts';

export const ALLERGY_DRUG_CLASSES: Record<string, string[]> = {
  penicillin: [
    'penicillin',
    'amoxicillin',
    'amoxycillin',
    'ampicillin',
    'augmentin',
    'amoxyclav',
    'piperacillin',
    'tazobactam',
    'cloxacillin',
    'flucloxacillin',
    'co-amoxiclav'
  ],
  sulfa: [
    'sulfamethoxazole',
    'cotrimoxazole',
    'septran',
    'bactrim',
    'sulfadiazine',
    'sulfasalazine'
  ],
  nsaid: [
    'ibuprofen',
    'diclofenac',
    'naproxen',
    'aspirin',
    'aceclofenac',
    'piroxicam',
    'combiflam'
  ],
  cephalosporin: [
    'cefixime',
    'ceftriaxone',
    'cefuroxime',
    'cephalexin',
    'cefpodoxime'
  ],
  fluoroquinolone: [
    'ciprofloxacin',
    'levofloxacin',
    'ofloxacin',
    'moxifloxacin'
  ]
};

export function checkAllergyClash(
  allergies: AllergyRecord[] = [],
  proposedMedicines: Array<string | MedicineItem> = []
): SafetyAlert[] {
  const alerts: SafetyAlert[] = [];
  const activeAllergies = allergies.filter((a) => a.active !== false);

  for (const med of proposedMedicines) {
    const medName = typeof med === 'string' ? med : med.name || '';
    const lowerMed = medName.toLowerCase();
    if (!lowerMed.trim()) continue;
    if (typeof med === 'object' && med.status === 'STOPPED') continue;

    for (const allergy of activeAllergies) {
      const classKey = (allergy.drugClass || '').toLowerCase();
      const classTokens = ALLERGY_DRUG_CLASSES[classKey] || [];
      const substanceToken = (allergy.substance || '').toLowerCase().split(' ')[0];

      const matchedToken =
        (substanceToken && lowerMed.includes(substanceToken)) ||
        classTokens.some((tok) => lowerMed.includes(tok));

      if (matchedToken) {
        alerts.push({
          type: 'ALLERGY_CLASH',
          severity: 'CRITICAL',
          proposedMedicine: medName,
          allergySubstance: allergy.substance,
          drugClass: allergy.drugClass,
          sourceHospital: allergy.sourceHospital,
          recordedDate: allergy.recordedDate,
          reaction: allergy.reaction,
          message: `ALLERGY CLASH: "${medName}" belongs to ${allergy.substance} class. Recorded at ${allergy.sourceHospital} on ${allergy.recordedDate}.`
        });
      }
    }
  }
  return alerts;
}

export function computeNewestReportWins(memories: VisitMemory[] = []): DiagnosticTestItem[] {
  const allReports: DiagnosticTestItem[] = [];
  for (const mem of memories) {
    for (const tst of mem.tests || []) {
      allReports.push({
        ...tst,
        visitId: mem.id,
        hospital: tst.hospital || mem.hospital,
        date: tst.date || mem.visitDate
      });
    }
  }

  allReports.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const seenCategory = new Map<string, DiagnosticTestItem>();
  return allReports.map((rep) => {
    const cat = (rep.category || rep.name || 'GENERAL').toUpperCase();
    if (!seenCategory.has(cat)) {
      seenCategory.set(cat, rep);
      return { ...rep, isNewest: true, supersededBy: null };
    }
    const newer = seenCategory.get(cat)!;
    return {
      ...rep,
      isNewest: false,
      supersededBy: {
        id: newer.id,
        date: newer.date,
        hospital: newer.hospital,
        result: newer.result
      }
    };
  });
}

export function checkRepeatTests(
  existingReports: DiagnosticTestItem[] = [],
  proposedTests: Array<string | Partial<DiagnosticTestItem>> = [],
  lookbackWeeks = 6,
  referenceNowMs = Date.now()
): SafetyAlert[] {
  const warnings: SafetyAlert[] = [];
  const lookbackMs = lookbackWeeks * 7 * 86400000;

  for (const proposed of proposedTests) {
    const pName = typeof proposed === 'string' ? proposed : proposed.name || '';
    const pCat = (
      typeof proposed === 'object' && proposed.category
        ? proposed.category
        : pName.split(' ')[0]
    ).toUpperCase();
    if (!pName.trim()) continue;

    const match = existingReports.find((rep) => {
      const rCat = (rep.category || rep.name || '').toUpperCase();
      const repMs = new Date(rep.date).getTime();
      const withinWindow = !Number.isNaN(repMs) ? referenceNowMs - repMs <= lookbackMs : true;
      return (
        (rCat === pCat || rep.name.toLowerCase().includes(pName.toLowerCase())) &&
        withinWindow
      );
    });

    if (match) {
      warnings.push({
        type: 'REPEAT_TEST',
        severity: 'WARNING',
        proposedTest: pName,
        previousHospital: match.hospital,
        previousDate: match.date,
        previousResult: match.result,
        lookbackWeeks,
        message: `REPEAT TEST FLAG: ${pName} was already done on ${match.date} at ${match.hospital} (${match.result}).`
      });
    }
  }
  return warnings;
}
