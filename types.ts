export interface EmergencyContact {
  name: string;
  phone: string;
}

export interface PatientProfile {
  id: string;
  name: string;
  age: number;
  gender: string;
  bloodGroup: string;
  phone: string;
  abhaId: string;
  emergencyContact: EmergencyContact;
  isSyntheticDemo: boolean;
}

export interface AllergyRecord {
  id: string;
  substance: string;
  drugClass: string;
  severity: 'HIGH' | 'MODERATE' | 'LOW';
  reaction: string;
  sourceHospital: string;
  recordedDate: string;
  active: boolean;
}

export interface MedicineItem {
  name: string;
  dose: string;
  status: 'ACTIVE' | 'STOPPED' | 'CHANGED';
  reason?: string;
  daysRemaining?: number;
  memoryId?: string;
  hospital?: string;
  visitDate?: string;
}

export interface DiagnosticTestItem {
  id: string;
  name: string;
  category: string;
  result: string;
  date: string;
  hospital: string;
  visitId?: string;
  isNewest?: boolean;
  supersededBy?: {
    id: string;
    date: string;
    hospital: string;
    result: string;
  } | null;
}

export interface VisitMemory {
  id: string;
  hospital: string;
  department: string;
  doctor: string;
  visitDate: string;
  reason: string;
  diagnosis: string;
  notes: string;
  followUpDate: string;
  sourceType: 'ocr' | 'voice' | 'text' | 'whatsapp' | 'seed';
  visitCategory?: 'Hospital Visit' | 'Lab Report' | 'Prescription' | 'Surgery' | 'Vaccination';
  confirmed: boolean;
  medicines: MedicineItem[];
  tests: DiagnosticTestItem[];
  correctedAt?: string;
}

export interface HospitalConsent {
  id: string;
  hospital: string;
  allowed: boolean;
  scope: string;
}

export interface QrConsentPass {
  id: string;
  token: string;
  expiresAt: string;
  revoked: boolean;
  sharedScopes?: string[];
}

export interface WhatsAppMessage {
  id: string;
  sender: 'patient' | 'caretrail';
  timestamp: string;
  text: string;
}

export interface CloudSyncState {
  connected: boolean;
  provider: string;
  frequency: string;
  lastSyncedAt: string;
  totalEncryptedBundles: number;
}

export interface CloudFileItem {
  id: string;
  name: string;
  category: 'Lab Report' | 'Prescription' | 'Vaccination' | 'Surgery / Discharge';
  sizeKb: number;
  mimeType: string;
  uploadedAt: string;
  encryptedChecksum: string;
  summaryNote: string;
  previewText?: string;
}

export interface MedicationLogEntry {
  medName: string;
  status: 'TAKEN' | 'SKIPPED' | 'PENDING';
  reminderEnabled: boolean;
  reminderTime: string;
  updatedAt: string;
}

export interface PatientSettings {
  repeatTestLookbackWeeks: number;
  qrExpiryMinutes: number;
  aiVerbosity: 'concise' | 'standard' | 'detailed';
  showOcrConfidence: boolean;
  cloudSync: CloudSyncState;
}

export interface AppReview {
  id: string;
  reviewerRole?: 'Patient' | 'App User' | 'Doctor' | 'Caregiver';
  reviewerName?: string;
  rating: number;
  tags: string[];
  comment: string;
  createdAt: string;
}

export interface PatientSpace {
  patient: PatientProfile;
  relationLabel?: string;
  allergies: AllergyRecord[];
  memories: VisitMemory[];
  consents: HospitalConsent[];
  qrPasses: QrConsentPass[];
  whatsappThread: WhatsAppMessage[];
  cloudFiles?: CloudFileItem[];
  medicationLogs?: Record<string, MedicationLogEntry>;
  settings: PatientSettings;
  reviews: AppReview[];
}

export interface DatabaseSchema {
  spaces: Record<string, PatientSpace>;
}

export interface SafetyAlert {
  type: 'ALLERGY_CLASH' | 'REPEAT_TEST' | 'ACTIVE_DUPLICATE';
  severity: 'CRITICAL' | 'WARNING';
  proposedMedicine?: string;
  proposedTest?: string;
  allergySubstance?: string;
  drugClass?: string;
  sourceHospital?: string;
  recordedDate?: string;
  reaction?: string;
  previousHospital?: string;
  previousDate?: string;
  previousResult?: string;
  existingMedicine?: string;
  hospital?: string;
  lookbackWeeks?: number;
  message: string;
}
