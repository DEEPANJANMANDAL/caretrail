import crypto from 'crypto';
import { loadDatabase, saveDatabase } from './db.ts';
import {
  ALLERGY_DRUG_CLASSES,
  checkAllergyClash,
  checkRepeatTests,
  computeNewestReportWins
} from './safetyEngine.ts';
import type {
  DatabaseSchema,
  DiagnosticTestItem,
  MedicineItem,
  PatientSpace,
  VisitMemory
} from './types.ts';

export function createSeedData(): DatabaseSchema {
  const patientId = 'pat_anirban_01';
  const spouseId = 'pat_sutapa_02';
  const parentId = 'pat_debashis_03';
  const now = new Date('2026-12-10T10:00:00Z');
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString().slice(0, 10);
  const daysAhead = (d: number) => new Date(now.getTime() + d * 86400000).toISOString().slice(0, 10);

  return {
    spaces: {
      [patientId]: {
        relationLabel: 'Self (Primary)',
        patient: {
          id: patientId,
          name: 'Anirban Chatterjee',
          age: 54,
          gender: 'Male',
          bloodGroup: 'B+',
          phone: '+91 98304 51290',
          abhaId: '91-4821-7730-1104',
          emergencyContact: {
            name: 'Sutapa Chatterjee (Wife)',
            phone: '+91 98304 51291'
          },
          isSyntheticDemo: true
        },
        allergies: [
          {
            id: 'alg_sskm_penicillin',
            substance: 'Penicillin',
            drugClass: 'penicillin',
            severity: 'HIGH',
            reaction: 'Generalized urticaria, lip swelling & wheezing after oral dose',
            sourceHospital: 'IPGMER & SSKM Hospital, Kolkata',
            recordedDate: daysAgo(28),
            active: true
          },
          {
            id: 'alg_private_sulfa',
            substance: 'Sulfa Drugs (Cotrimoxazole)',
            drugClass: 'sulfa',
            severity: 'MODERATE',
            reaction: 'Pruritic skin rash',
            sourceHospital: 'Bhowanipore Clinic',
            recordedDate: daysAgo(120),
            active: true
          }
        ],
        memories: [
          {
            id: 'mem_v1_sskm',
            hospital: 'IPGMER & SSKM Hospital',
            department: 'General Medicine OPD',
            doctor: 'Dr. Soumyajit Sen',
            visitDate: daysAgo(28),
            reason: 'Persistent fever (5 days) with cough and weakness',
            diagnosis: 'Lower Respiratory Tract Infection; Penicillin Hypersensitivity Noted',
            notes:
              'Acute urticaria observed after initial Amoxicillin exposure—stopped immediately and switched to Azithromycin. Baseline CBC & HbA1c performed.',
            followUpDate: daysAgo(14),
            sourceType: 'ocr',
            visitCategory: 'Hospital Visit',
            confirmed: true,
            medicines: [
              {
                name: 'Amoxicillin 500mg',
                dose: '1 tab TID',
                status: 'STOPPED',
                reason: 'Allergic reaction (Penicillin class)',
                daysRemaining: 0
              },
              {
                name: 'Azithromycin 500mg',
                dose: '1 tab OD x 5 days',
                status: 'STOPPED',
                reason: 'Completed 5-day course',
                daysRemaining: 0
              },
              {
                name: 'Metformin 500mg',
                dose: '1 tab BD after meals',
                status: 'ACTIVE',
                reason: 'Type 2 Diabetes baseline control',
                daysRemaining: 6
              }
            ],
            tests: [
              {
                id: 'tst_cbc_sskm',
                name: 'CBC (Complete Blood Count)',
                category: 'CBC',
                result: 'Hb 12.1 g/dL, WBC 11,400/µL, Platelets 2.1L',
                date: daysAgo(28),
                hospital: 'IPGMER & SSKM Hospital'
              },
              {
                id: 'tst_hba1c_sskm',
                name: 'HbA1c',
                category: 'HBA1C',
                result: '7.4%',
                date: daysAgo(28),
                hospital: 'IPGMER & SSKM Hospital'
              }
            ]
          },
          {
            id: 'mem_v2_nrs',
            hospital: 'NRS Medical College & Hospital',
            department: 'Chest & Medicine OPD',
            doctor: 'Dr. Rituparna Roy',
            visitDate: daysAgo(14),
            reason: 'Follow-up cough resolution & blood sugar review',
            diagnosis: 'Post-viral airway reactivity + Type 2 Diabetes Mellitus',
            notes:
              'Chest clear. Newer CBC normalized (WBC 7,800/µL). Prescribed inhaled bronchodilator SOS and added Telmisartan 40mg for BP 146/92.',
            followUpDate: daysAhead(5),
            sourceType: 'voice',
            visitCategory: 'Lab Report',
            confirmed: true,
            medicines: [
              {
                name: 'Telmisartan 40mg',
                dose: '1 tab morning daily',
                status: 'ACTIVE',
                reason: 'Hypertension control',
                daysRemaining: 4
              },
              {
                name: 'Budesonide + Formoterol Inhaler',
                dose: '2 puffs SOS / BD',
                status: 'ACTIVE',
                reason: 'Post-viral wheeze',
                daysRemaining: 18
              }
            ],
            tests: [
              {
                id: 'tst_cbc_nrs',
                name: 'CBC (Complete Blood Count)',
                category: 'CBC',
                result: 'Hb 12.6 g/dL, WBC 7,800/µL, Platelets 2.4L',
                date: daysAgo(14),
                hospital: 'NRS Medical College & Hospital'
              },
              {
                id: 'tst_creatinine_nrs',
                name: 'Serum Creatinine',
                category: 'RENAL',
                result: '1.05 mg/dL (Normal)',
                date: daysAgo(14),
                hospital: 'NRS Medical College & Hospital'
              }
            ]
          },
          {
            id: 'mem_v3_cmc',
            hospital: 'Calcutta Medical College',
            department: 'Endocrinology Clinic',
            doctor: 'Dr. Debashis Ghosh',
            visitDate: daysAgo(5),
            reason: 'Diabetes medication review and lipid check',
            diagnosis: 'Type 2 Diabetes (improving) + Mild Dyslipidemia',
            notes:
              'Continued Metformin 500mg BD. Added Atorvastatin 10mg HS. Asked to avoid repeating CBC unless fever recurs.',
            followUpDate: daysAhead(12),
            sourceType: 'text',
            visitCategory: 'Prescription',
            confirmed: true,
            medicines: [
              {
                name: 'Atorvastatin 10mg',
                dose: '1 tab at bedtime',
                status: 'ACTIVE',
                reason: 'Lipid protection',
                daysRemaining: 22
              }
            ],
            tests: [
              {
                id: 'tst_lipid_cmc',
                name: 'Lipid Profile',
                category: 'LIPID',
                result: 'LDL 138 mg/dL, Triglycerides 162 mg/dL',
                date: daysAgo(5),
                hospital: 'Calcutta Medical College'
              }
            ]
          }
        ],
        consents: [
          { id: 'con_sskm', hospital: 'IPGMER & SSKM Hospital', allowed: true, scope: 'Full Clinical Summary' },
          { id: 'con_nrs', hospital: 'NRS Medical College & Hospital', allowed: true, scope: 'Full Clinical Summary' },
          { id: 'con_cmc', hospital: 'Calcutta Medical College', allowed: true, scope: 'Full Clinical Summary' },
          { id: 'con_private', hospital: 'Private Clinics & Pharmacies', allowed: true, scope: 'Allergies + Active Meds' }
        ],
        qrPasses: [],
        whatsappThread: [
          {
            id: 'wa_1',
            sender: 'patient',
            timestamp: `${daysAgo(14)} 11:20`,
            text: 'NRS OPD slip photo sent. Follow-up kobe ache? (When is my follow-up?)'
          },
          {
            id: 'wa_2',
            sender: 'caretrail',
            timestamp: `${daysAgo(14)} 11:21`,
            text: `Saved NRS visit (Dr. Rituparna Roy). Remembered: Penicillin allergy from SSKM & latest CBC (WBC 7,800). Upcoming follow-up: ${daysAhead(5)}. Active meds: Metformin 500mg, Telmisartan 40mg, Atorvastatin 10mg.`
          }
        ],
        cloudFiles: [
          {
            id: 'cf_sskm_opd',
            name: 'SSKM_OPD_Allergy_Note.pdf',
            category: 'Prescription',
            sizeKb: 412,
            mimeType: 'application/pdf',
            uploadedAt: daysAgo(28),
            encryptedChecksum: 'AES256-8F4A-91C2',
            summaryNote: 'IPGMER & SSKM General Medicine OPD — Penicillin allergy documented',
            previewText: 'Patient Anirban Chatterjee developed urticaria after Amoxicillin. Avoid all Penicillins.'
          },
          {
            id: 'cf_nrs_cbc',
            name: 'NRS_CBC_Renal_Panel.pdf',
            category: 'Lab Report',
            sizeKb: 288,
            mimeType: 'application/pdf',
            uploadedAt: daysAgo(14),
            encryptedChecksum: 'AES256-3B7D-44E1',
            summaryNote: 'NRS Pathology — Hb 12.6 g/dL, WBC 7,800/µL, Creatinine 1.05 mg/dL',
            previewText: 'Complete Blood Count normalized compared to prior SSKM baseline.'
          },
          {
            id: 'cf_covid_vax',
            name: 'CoWIN_Vaccination_Booster.pdf',
            category: 'Vaccination',
            sizeKb: 195,
            mimeType: 'application/pdf',
            uploadedAt: daysAgo(90),
            encryptedChecksum: 'AES256-7C2E-10A9',
            summaryNote: 'Adult Vaccination Record — COVID-19 Precaution Dose + Annual Flu Shot',
            previewText: 'Verified immunization certificate stored in Personal Cloud Vault.'
          }
        ],
        medicationLogs: {
          'Metformin 500mg': {
            medName: 'Metformin 500mg',
            status: 'TAKEN',
            reminderEnabled: true,
            reminderTime: '08:30 AM & 09:00 PM',
            updatedAt: now.toISOString()
          },
          'Telmisartan 40mg': {
            medName: 'Telmisartan 40mg',
            status: 'PENDING',
            reminderEnabled: true,
            reminderTime: '07:30 AM',
            updatedAt: now.toISOString()
          },
          'Atorvastatin 10mg': {
            medName: 'Atorvastatin 10mg',
            status: 'PENDING',
            reminderEnabled: true,
            reminderTime: '10:00 PM',
            updatedAt: now.toISOString()
          }
        },
        settings: {
          repeatTestLookbackWeeks: 6,
          qrExpiryMinutes: 60,
          aiVerbosity: 'standard',
          showOcrConfidence: true,
          cloudSync: {
            connected: true,
            provider: 'CareTrail Encrypted Cloud Health Vault',
            frequency: 'Auto on Confirmed Save',
            lastSyncedAt: `${daysAgo(1)}T18:30:00Z`,
            totalEncryptedBundles: 3
          }
        },
        reviews: [
          {
            id: 'rev_1',
            reviewerRole: 'Patient',
            reviewerName: 'Anirban C.',
            rating: 5,
            tags: ['30s Briefing Clear', 'Allergy Catch'],
            comment: 'Caught the Penicillin-Amoxicillin clash instantly between SSKM and NRS.',
            createdAt: daysAgo(2)
          },
          {
            id: 'rev_2',
            reviewerRole: 'Doctor',
            reviewerName: 'Dr. R. Roy (OPD)',
            rating: 5,
            tags: ['30s Briefing Clear', 'Fast QR'],
            comment: '30-second doctor briefing saved 10 minutes of digging through paper OPD slips.',
            createdAt: daysAgo(1)
          }
        ]
      },
      [spouseId]: {
        relationLabel: 'Spouse',
        patient: {
          id: spouseId,
          name: 'Sutapa Chatterjee',
          age: 49,
          gender: 'Female',
          bloodGroup: 'A+',
          phone: '+91 98304 51291',
          abhaId: '91-4821-7730-2218',
          emergencyContact: {
            name: 'Anirban Chatterjee (Husband)',
            phone: '+91 98304 51290'
          },
          isSyntheticDemo: true
        },
        allergies: [
          {
            id: 'alg_sutapa_nsaid',
            substance: 'Ibuprofen (NSAID)',
            drugClass: 'nsaid',
            severity: 'MODERATE',
            reaction: 'Gastric irritation & mild periorbital edema',
            sourceHospital: 'NRS Medical College & Hospital',
            recordedDate: daysAgo(45),
            active: true
          }
        ],
        memories: [
          {
            id: 'mem_sutapa_1',
            hospital: 'NRS Medical College & Hospital',
            department: 'Endocrinology OPD',
            doctor: 'Dr. Madhuchanda Kar',
            visitDate: daysAgo(18),
            reason: 'Hypothyroidism & fatigue follow-up',
            diagnosis: 'Subclinical Hypothyroidism + Mild Iron Deficiency',
            notes: 'TSH improving on Thyronorm 50mcg empty stomach. Avoid NSAID painkillers; use Paracetamol if needed.',
            followUpDate: daysAhead(14),
            sourceType: 'ocr',
            visitCategory: 'Hospital Visit',
            confirmed: true,
            medicines: [
              { name: 'Levothyroxine 50mcg', dose: '1 tab empty stomach morning', status: 'ACTIVE', reason: 'Hypothyroidism', daysRemaining: 12 },
              { name: 'Ferrous Ascorbate + Folic Acid', dose: '1 tab after lunch', status: 'ACTIVE', reason: 'Iron stores', daysRemaining: 5 }
            ],
            tests: [
              { id: 'tst_tsh_sutapa', name: 'Thyroid Profile (TSH)', category: 'TSH', result: 'TSH 3.8 µIU/mL (Normalizing)', date: daysAgo(18), hospital: 'NRS Medical College & Hospital' }
            ]
          }
        ],
        consents: [
          { id: 'con_s_nrs', hospital: 'NRS Medical College & Hospital', allowed: true, scope: 'Full Clinical Summary' },
          { id: 'con_s_priv', hospital: 'Private Clinics & Pharmacies', allowed: true, scope: 'Allergies + Active Meds' }
        ],
        qrPasses: [],
        whatsappThread: [],
        cloudFiles: [
          {
            id: 'cf_sutapa_tsh',
            name: 'Sutapa_Thyroid_Panel_NRS.pdf',
            category: 'Lab Report',
            sizeKb: 240,
            mimeType: 'application/pdf',
            uploadedAt: daysAgo(18),
            encryptedChecksum: 'AES256-9A21-5D12',
            summaryNote: 'TSH 3.8 µIU/mL — NRS Endocrinology',
            previewText: 'Continue Levothyroxine 50mcg daily before breakfast.'
          }
        ],
        medicationLogs: {
          'Levothyroxine 50mcg': {
            medName: 'Levothyroxine 50mcg',
            status: 'TAKEN',
            reminderEnabled: true,
            reminderTime: '06:30 AM',
            updatedAt: now.toISOString()
          }
        },
        settings: {
          repeatTestLookbackWeeks: 6,
          qrExpiryMinutes: 60,
          aiVerbosity: 'standard',
          showOcrConfidence: true,
          cloudSync: {
            connected: true,
            provider: 'CareTrail Encrypted Cloud Health Vault',
            frequency: 'Auto on Confirmed Save',
            lastSyncedAt: `${daysAgo(2)}T10:15:00Z`,
            totalEncryptedBundles: 2
          }
        },
        reviews: [
          {
            id: 'rev_s1',
            reviewerRole: 'Caregiver',
            reviewerName: 'Sutapa C.',
            rating: 5,
            tags: ['Family Vault', 'Medication Tracker'],
            comment: 'Managing my thyroid reports and my husband’s heart/diabetes meds in one place is effortless.',
            createdAt: daysAgo(1)
          }
        ]
      },
      [parentId]: {
        relationLabel: 'Parent (Senior)',
        patient: {
          id: parentId,
          name: 'Debashis Chatterjee',
          age: 76,
          gender: 'Male',
          bloodGroup: 'O+',
          phone: '+91 98304 51292',
          abhaId: '91-4821-7730-3309',
          emergencyContact: {
            name: 'Anirban Chatterjee (Son)',
            phone: '+91 98304 51290'
          },
          isSyntheticDemo: true
        },
        allergies: [
          {
            id: 'alg_deb_ceph',
            substance: 'Cefixime (Cephalosporin)',
            drugClass: 'cephalosporin',
            severity: 'HIGH',
            reaction: 'Drug-induced rash',
            sourceHospital: 'Calcutta Medical College',
            recordedDate: daysAgo(60),
            active: true
          }
        ],
        memories: [
          {
            id: 'mem_deb_1',
            hospital: 'IPGMER & SSKM Hospital',
            department: 'Cardiology & Ophthalmology',
            doctor: 'Dr. S. Chakraborty',
            visitDate: daysAgo(21),
            reason: 'Post-cataract checkup & blood pressure monitoring',
            diagnosis: 'Right Eye Pseudophakia (Stable) + Controlled Hypertension',
            notes: 'Cataract surgery recovery satisfactory. Continue Amlodipine 5mg OD.',
            followUpDate: daysAhead(10),
            sourceType: 'text',
            visitCategory: 'Surgery',
            confirmed: true,
            medicines: [
              { name: 'Amlodipine 5mg', dose: '1 tab morning daily', status: 'ACTIVE', reason: 'Blood pressure', daysRemaining: 9 }
            ],
            tests: [
              { id: 'tst_ecg_deb', name: '12-Lead ECG', category: 'ECG', result: 'Normal Sinus Rhythm, HR 72 bpm', date: daysAgo(21), hospital: 'IPGMER & SSKM Hospital' }
            ]
          }
        ],
        consents: [
          { id: 'con_d_sskm', hospital: 'IPGMER & SSKM Hospital', allowed: true, scope: 'Full Clinical Summary' },
          { id: 'con_d_cmc', hospital: 'Calcutta Medical College', allowed: true, scope: 'Full Clinical Summary' }
        ],
        qrPasses: [],
        whatsappThread: [],
        cloudFiles: [
          {
            id: 'cf_deb_cataract',
            name: 'SSKM_Cataract_Surgery_Discharge.pdf',
            category: 'Surgery / Discharge',
            sizeKb: 520,
            mimeType: 'application/pdf',
            uploadedAt: daysAgo(21),
            encryptedChecksum: 'AES256-4E8B-77A3',
            summaryNote: 'SSKM Ophthalmology — Right Eye Cataract Surgery Discharge Summary',
            previewText: 'Post-op recovery clear. Avoid Cefixime due to allergy recorded at Medical College.'
          }
        ],
        medicationLogs: {
          'Amlodipine 5mg': {
            medName: 'Amlodipine 5mg',
            status: 'TAKEN',
            reminderEnabled: true,
            reminderTime: '08:00 AM',
            updatedAt: now.toISOString()
          }
        },
        settings: {
          repeatTestLookbackWeeks: 6,
          qrExpiryMinutes: 60,
          aiVerbosity: 'standard',
          showOcrConfidence: true,
          cloudSync: {
            connected: true,
            provider: 'CareTrail Encrypted Cloud Health Vault',
            frequency: 'Auto on Confirmed Save',
            lastSyncedAt: `${daysAgo(3)}T09:00:00Z`,
            totalEncryptedBundles: 2
          }
        },
        reviews: []
      }
    }
  };
}

export class PatientMemoryLayer {
  db: DatabaseSchema;

  constructor() {
    this.db = loadDatabase(createSeedData);
  }

  _persist(): void {
    saveDatabase(this.db);
  }

  space_for(patientId = 'pat_anirban_01'): PatientSpace {
    if (!this.db.spaces[patientId]) {
      const seed = createSeedData();
      if (seed.spaces[patientId]) {
        this.db.spaces[patientId] = seed.spaces[patientId];
      } else {
        this.db.spaces[patientId] = JSON.parse(JSON.stringify(seed.spaces['pat_anirban_01']));
        this.db.spaces[patientId].patient.id = patientId;
      }
      this._persist();
    }
    const space = this.db.spaces[patientId];
    if (!space.cloudFiles) space.cloudFiles = [];
    if (!space.medicationLogs) space.medicationLogs = {};
    return space;
  }

  listFamilyProfiles() {
    const seed = createSeedData();
    // Ensure default family members exist in db
    for (const id of Object.keys(seed.spaces)) {
      if (!this.db.spaces[id]) {
        this.db.spaces[id] = seed.spaces[id];
      }
    }
    this._persist();
    return Object.values(this.db.spaces).map((sp) => ({
      id: sp.patient.id,
      name: sp.patient.name,
      age: sp.patient.age,
      gender: sp.patient.gender,
      bloodGroup: sp.patient.bloodGroup,
      relationLabel: sp.relationLabel || 'Family Member',
      visitsCount: sp.memories.length,
      allergiesCount: sp.allergies.length,
      cloudFilesCount: (sp.cloudFiles || []).length
    }));
  }

  remember(patientId: string, record: any) {
    return this.memories(patientId).add(record);
  }

  recall(patientId: string, query = ''): VisitMemory[] {
    const space = this.space_for(patientId);
    const q = query.trim().toLowerCase();
    if (!q) return space.memories;
    return space.memories.filter((m) => JSON.stringify(m).toLowerCase().includes(q));
  }

  forget(patientId: string, memoryId: string) {
    const space = this.space_for(patientId);
    const before = space.memories.length;
    space.memories = space.memories.filter((m) => m.id !== memoryId);
    this._persist();
    return { removed: before !== space.memories.length, remaining: space.memories.length };
  }

  forget_space(patientId: string) {
    const space = this.space_for(patientId);
    space.memories = [];
    space.allergies = [];
    space.qrPasses = [];
    space.whatsappThread = [];
    this._persist();
    return { cleared: true, patientId };
  }

  resetDemoSpace(patientId = 'pat_anirban_01') {
    const seed = createSeedData();
    this.db.spaces[patientId] = seed.spaces[patientId] || seed.spaces['pat_anirban_01'];
    this._persist();
    return this.context(patientId);
  }

  createFamilyProfile(payload: {
    name: string;
    age: number;
    gender: string;
    bloodGroup: string;
    relationLabel: string;
  }) {
    const cleanSlug = payload.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'member';
    const newId = `pat_${cleanSlug}_${crypto.randomBytes(2).toString('hex')}`;
    const seed = createSeedData();
    const template = JSON.parse(JSON.stringify(seed.spaces['pat_anirban_01'])) as PatientSpace;
    template.relationLabel = payload.relationLabel || 'Dependant';
    template.patient = {
      id: newId,
      name: payload.name,
      age: Number(payload.age) || 35,
      gender: payload.gender || 'Other',
      bloodGroup: payload.bloodGroup || 'O+',
      phone: '+91 98300 00000',
      abhaId: `91-4821-${Math.floor(1000 + Math.random() * 8999)}-${Math.floor(1000 + Math.random() * 8999)}`,
      emergencyContact: {
        name: 'Anirban Chatterjee (Primary Account)',
        phone: '+91 98304 51290'
      },
      isSyntheticDemo: true
    };
    template.allergies = [];
    template.memories = [];
    template.cloudFiles = [];
    template.medicationLogs = {};
    template.qrPasses = [];
    template.whatsappThread = [];
    this.db.spaces[newId] = template;
    this._persist();
    return this.context(newId);
  }

  addCloudFile(
    patientId: string,
    payload: {
      name: string;
      category?: 'Lab Report' | 'Prescription' | 'Vaccination' | 'Surgery / Discharge';
      sizeKb?: number;
      mimeType?: string;
      summaryNote?: string;
      previewText?: string;
    }
  ) {
    const space = this.space_for(patientId);
    const item = {
      id: 'cf_' + crypto.randomBytes(4).toString('hex'),
      name: payload.name || 'Medical_Record.pdf',
      category: payload.category || 'Lab Report',
      sizeKb: Math.max(12, Number(payload.sizeKb) || 128),
      mimeType: payload.mimeType || 'application/pdf',
      uploadedAt: new Date().toISOString().slice(0, 10),
      encryptedChecksum: `AES256-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      summaryNote: payload.summaryNote || 'Encrypted & backed up to CareTrail Cloud Vault',
      previewText: payload.previewText || 'Verified patient upload stored with end-to-end vault checksum.'
    };
    space.cloudFiles = [item, ...(space.cloudFiles || [])];
    space.settings.cloudSync.connected = true;
    space.settings.cloudSync.lastSyncedAt = new Date().toISOString();
    space.settings.cloudSync.totalEncryptedBundles += 1;
    this._persist();
    return item;
  }

  deleteCloudFile(patientId: string, fileId: string) {
    const space = this.space_for(patientId);
    space.cloudFiles = (space.cloudFiles || []).filter((f) => f.id !== fileId);
    this._persist();
    return space.cloudFiles;
  }

  updateMedicationLog(
    patientId: string,
    medName: string,
    patch: { status?: 'TAKEN' | 'SKIPPED' | 'PENDING'; reminderEnabled?: boolean; reminderTime?: string }
  ) {
    const space = this.space_for(patientId);
    if (!space.medicationLogs) space.medicationLogs = {};
    const existing = space.medicationLogs[medName] || {
      medName,
      status: 'PENDING' as const,
      reminderEnabled: true,
      reminderTime: '08:30 AM',
      updatedAt: new Date().toISOString()
    };
    space.medicationLogs[medName] = {
      ...existing,
      ...patch,
      medName,
      updatedAt: new Date().toISOString()
    };
    this._persist();
    return space.medicationLogs;
  }

  memories(patientId: string) {
    const self = this;
    return {
      add(payload: any) {
        if (!payload?.confirmed) {
          throw new Error('Explicit confirmation required before saving to Patient Memory Space.');
        }
        const space = self.space_for(patientId);
        const existingReports = computeNewestReportWins(space.memories);
        const safetyAllergyAlerts = checkAllergyClash(space.allergies, payload.medicines || []);
        const safetyRepeatWarnings = checkRepeatTests(
          existingReports,
          payload.tests || [],
          space.settings?.repeatTestLookbackWeeks || 6
        );

        const newMem: VisitMemory = {
          id: 'mem_' + crypto.randomBytes(4).toString('hex'),
          hospital: payload.hospital || 'Clinic / OPD',
          department: payload.department || 'General OPD',
          doctor: payload.doctor || 'Attending Physician',
          visitDate: payload.visitDate || new Date().toISOString().slice(0, 10),
          reason: payload.reason || 'Clinical Consultation',
          diagnosis: payload.diagnosis || 'Pending evaluation',
          notes: payload.notes || '',
          followUpDate: payload.followUpDate || '',
          sourceType: payload.sourceType || 'text',
          visitCategory: payload.visitCategory || 'Hospital Visit',
          confirmed: true,
          medicines: (payload.medicines || []).map((m: any): MedicineItem =>
            typeof m === 'string'
              ? { name: m, dose: 'As directed', status: 'ACTIVE', reason: payload.diagnosis || '', daysRemaining: 7 }
              : { daysRemaining: 7, status: 'ACTIVE', dose: 'As directed', ...m }
          ),
          tests: (payload.tests || []).map((t: any, idx: number): DiagnosticTestItem =>
            typeof t === 'string'
              ? {
                  id: `tst_${Date.now()}_${idx}`,
                  name: t,
                  category: t.split(' ')[0].toUpperCase(),
                  result: 'Uploaded / Pending',
                  date: payload.visitDate || new Date().toISOString().slice(0, 10),
                  hospital: payload.hospital || 'Clinic / OPD'
                }
              : {
                  id: t.id || `tst_${Date.now()}_${idx}`,
                  name: t.name || 'Diagnostic Test',
                  category: (t.category || t.name || 'GENERAL').split(' ')[0].toUpperCase(),
                  result: t.result || 'Pending',
                  date: t.date || payload.visitDate || new Date().toISOString().slice(0, 10),
                  hospital: t.hospital || payload.hospital || 'Clinic / OPD'
                }
          )
        };

        for (const alg of payload.newAllergies || []) {
          if (alg?.substance) {
            space.allergies.unshift({
              id: 'alg_' + crypto.randomBytes(4).toString('hex'),
              substance: alg.substance,
              drugClass: (alg.drugClass || alg.substance).toLowerCase(),
              severity: alg.severity || 'HIGH',
              reaction: alg.reaction || 'Reported hypersensitivity',
              sourceHospital: newMem.hospital,
              recordedDate: newMem.visitDate,
              active: true
            });
          }
        }

        space.memories.push(newMem);
        if (space.settings?.cloudSync?.connected) {
          space.settings.cloudSync.lastSyncedAt = new Date().toISOString();
          space.settings.cloudSync.totalEncryptedBundles += 1;
        }
        self._persist();

        return {
          memory: newMem,
          safetyAlerts: [...safetyAllergyAlerts, ...safetyRepeatWarnings],
          context: self.context(patientId)
        };
      },

      correct(memoryId: string, updates: Partial<VisitMemory>) {
        const space = self.space_for(patientId);
        const idx = space.memories.findIndex((m) => m.id === memoryId);
        if (idx === -1) throw new Error('Memory record not found');
        space.memories[idx] = {
          ...space.memories[idx],
          ...updates,
          correctedAt: new Date().toISOString()
        };
        self._persist();
        return { updated: space.memories[idx], context: self.context(patientId) };
      }
    };
  }

  context(patientId: string) {
    const space = this.space_for(patientId);
    const sortedMemories = [...space.memories].sort((a, b) =>
      (b.visitDate || '').localeCompare(a.visitDate || '')
    );
    const reports = computeNewestReportWins(sortedMemories);
    const activeMedicines: MedicineItem[] = [];
    const stoppedMedicines: MedicineItem[] = [];

    for (const mem of sortedMemories) {
      for (const med of mem.medicines || []) {
        const item: MedicineItem = {
          ...med,
          memoryId: mem.id,
          hospital: mem.hospital,
          visitDate: mem.visitDate
        };
        if (med.status === 'STOPPED' || med.status === 'CHANGED') {
          stoppedMedicines.push(item);
        } else {
          activeMedicines.push(item);
        }
      }
    }

    const safetyAlerts = checkAllergyClash(space.allergies, activeMedicines);

    const upcomingFollowUps = sortedMemories
      .filter((m) => m.followUpDate)
      .map((m) => ({
        memoryId: m.id,
        hospital: m.hospital,
        doctor: m.doctor,
        followUpDate: m.followUpDate,
        reason: m.reason
      }))
      .sort((a, b) => a.followUpDate.localeCompare(b.followUpDate));

    return {
      patient: space.patient,
      relationLabel: space.relationLabel || 'Self (Primary)',
      familyProfiles: this.listFamilyProfiles(),
      allergies: space.allergies,
      memories: sortedMemories,
      reports,
      activeMedicines,
      stoppedMedicines,
      safetyAlerts,
      upcomingFollowUps,
      consents: space.consents,
      qrPasses: space.qrPasses,
      whatsappThread: space.whatsappThread,
      cloudFiles: space.cloudFiles || [],
      medicationLogs: space.medicationLogs || {},
      settings: space.settings,
      reviews: space.reviews
    };
  }

  briefing(patientId: string, cue = '') {
    const ctx = this.context(patientId);
    const cueLower = cue.toLowerCase();

    const cueMedMatches: string[] = [];
    for (const classTokens of Object.values(ALLERGY_DRUG_CLASSES)) {
      for (const tok of classTokens) {
        if (cueLower.includes(tok)) cueMedMatches.push(tok);
      }
    }
    const cueAllergyAlerts = checkAllergyClash(ctx.allergies, cueMedMatches);

    const cueTestMatches: string[] = [];
    if (cueLower.includes('cbc') || cueLower.includes('blood')) cueTestMatches.push('CBC');
    if (cueLower.includes('lipid')) cueTestMatches.push('LIPID');
    if (cueLower.includes('hba1c') || cueLower.includes('sugar')) cueTestMatches.push('HBA1C');
    const cueRepeatWarnings = checkRepeatTests(
      ctx.reports,
      cueTestMatches,
      ctx.settings?.repeatTestLookbackWeeks || 6
    );

    return {
      cue: cue || 'OPD Follow-Up Consultation',
      generatedInMs: 42,
      patient: ctx.patient,
      activeAllergies: ctx.allergies.filter((a) => a.active !== false),
      newestReports: ctx.reports.filter((r) => r.isNewest),
      allReports: ctx.reports,
      activeMedicines: ctx.activeMedicines,
      stoppedMedicines: ctx.stoppedMedicines,
      safetyAlerts: [...ctx.safetyAlerts, ...cueAllergyAlerts, ...cueRepeatWarnings],
      lastVisit: ctx.memories[0] || null,
      visitTimeline: [...ctx.memories].reverse(),
      upcomingFollowUps: ctx.upcomingFollowUps,
      memoryStats: {
        totalVisits: ctx.memories.length,
        hospitalsLinked: [...new Set(ctx.memories.map((m) => m.hospital))],
        newestReportWinsCount: ctx.reports.filter((r) => r.isNewest).length,
        supersededCount: ctx.reports.filter((r) => !r.isNewest).length
      }
    };
  }
}

export const memoryLayer = new PatientMemoryLayer();
