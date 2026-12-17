export type LangCode = 'en' | 'bn' | 'hi' | 'or' | 'ta' | 'ne';

export type NavTab =
  | 'timeline'
  | 'briefing'
  | 'capture'
  | 'whatsapp'
  | 'demo'
  | 'map'
  | 'settings';

export interface PatientContext {
  patient: {
    id: string;
    name: string;
    age: number;
    gender: string;
    bloodGroup: string;
    phone: string;
    abhaId: string;
    emergencyContact: {
      name: string;
      phone: string;
    };
    isSyntheticDemo: boolean;
  };
  allergies: Array<{
    id: string;
    substance: string;
    drugClass: string;
    severity: string;
    reaction: string;
    sourceHospital: string;
    recordedDate: string;
    active: boolean;
  }>;
  memories: Array<{
    id: string;
    hospital: string;
    department: string;
    doctor: string;
    visitDate: string;
    reason: string;
    diagnosis: string;
    notes: string;
    followUpDate: string;
    sourceType: string;
    visitCategory?: 'Hospital Visit' | 'Lab Report' | 'Prescription' | 'Surgery' | 'Vaccination';
    confirmed: boolean;
    medicines: Array<{
      name: string;
      dose: string;
      status: string;
      reason?: string;
      daysRemaining?: number;
    }>;
    tests: Array<{
      id: string;
      name: string;
      category: string;
      result: string;
      date: string;
      hospital: string;
    }>;
  }>;
  relationLabel?: string;
  familyProfiles?: Array<{
    id: string;
    name: string;
    age: number;
    gender: string;
    bloodGroup: string;
    relationLabel: string;
    visitsCount: number;
    allergiesCount: number;
    cloudFilesCount: number;
  }>;
  reports: Array<{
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
  }>;
  activeMedicines: Array<{
    name: string;
    dose: string;
    status: string;
    reason?: string;
    daysRemaining?: number;
    memoryId?: string;
    hospital?: string;
    visitDate?: string;
  }>;
  stoppedMedicines: Array<{
    name: string;
    dose: string;
    status: string;
    reason?: string;
    daysRemaining?: number;
    memoryId?: string;
    hospital?: string;
    visitDate?: string;
  }>;
  safetyAlerts: Array<{
    type: string;
    severity: string;
    message: string;
    reaction?: string;
    sourceHospital?: string;
    recordedDate?: string;
  }>;
  upcomingFollowUps: Array<{
    memoryId: string;
    hospital: string;
    doctor: string;
    followUpDate: string;
    reason: string;
  }>;
  consents: Array<{
    id: string;
    hospital: string;
    allowed: boolean;
    scope: string;
  }>;
  qrPasses: Array<{
    id: string;
    token: string;
    expiresAt: string;
    revoked: boolean;
    sharedScopes?: string[];
  }>;
  whatsappThread: Array<{
    id: string;
    sender: 'patient' | 'caretrail';
    timestamp: string;
    text: string;
  }>;
  cloudFiles?: Array<{
    id: string;
    name: string;
    category: 'Lab Report' | 'Prescription' | 'Vaccination' | 'Surgery / Discharge';
    sizeKb: number;
    mimeType: string;
    uploadedAt: string;
    encryptedChecksum: string;
    summaryNote: string;
    previewText?: string;
  }>;
  medicationLogs?: Record<
    string,
    {
      medName: string;
      status: 'TAKEN' | 'SKIPPED' | 'PENDING';
      reminderEnabled: boolean;
      reminderTime: string;
      updatedAt: string;
    }
  >;
  settings: {
    repeatTestLookbackWeeks: number;
    qrExpiryMinutes: number;
    aiVerbosity: string;
    showOcrConfidence: boolean;
    cloudSync: {
      connected: boolean;
      provider: string;
      frequency: string;
      lastSyncedAt: string;
      totalEncryptedBundles: number;
    };
  };
  reviews: Array<{
    id: string;
    reviewerRole?: 'Patient' | 'App User' | 'Doctor' | 'Caregiver';
    reviewerName?: string;
    rating: number;
    tags: string[];
    comment: string;
    createdAt: string;
  }>;
}
