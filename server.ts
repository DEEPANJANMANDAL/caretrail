import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { memoryLayer } from './server/memoryLayer.ts';
import {
  checkAllergyClash,
  checkRepeatTests,
  computeNewestReportWins
} from './server/safetyEngine.ts';
import type { SafetyAlert } from './server/types.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '12mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY' || !key.trim()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

// Health endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'CareTrail Clinical Memory API',
    aiConfigured: Boolean(getGeminiClient())
  });
});

// Patient full memory context
app.get('/api/patient/:id/context', (req, res) => {
  try {
    const ctx = memoryLayer.context(req.params.id);
    res.json(ctx);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// 30-Second Doctor Briefing(cue)
app.get('/api/patient/:id/briefing', (req, res) => {
  try {
    const cue = String(req.query.cue || '');
    const briefing = memoryLayer.briefing(req.params.id, cue);
    res.json(briefing);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Recall memories with optional search query
app.get('/api/patient/:id/recall', (req, res) => {
  const results = memoryLayer.recall(req.params.id, String(req.query.q || ''));
  res.json({ count: results.length, memories: results });
});

// Add confirmed memory (memories.add)
app.post('/api/patient/:id/memories', (req, res) => {
  try {
    const result = memoryLayer.memories(req.params.id).add(req.body);
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// Correct an existing memory (memories.correct)
app.patch('/api/patient/:id/memories/:memId/correct', (req, res) => {
  try {
    const result = memoryLayer
      .memories(req.params.id)
      .correct(req.params.memId, req.body);
    res.json(result);
  } catch (err) {
    res.status(404).json({ error: (err as Error).message });
  }
});

// Forget a single memory OR forget entire space (forget_space)
app.delete('/api/patient/:id/memories/:memId', (req, res) => {
  const result = memoryLayer.forget(req.params.id, req.params.memId);
  res.json(result);
});

app.post('/api/patient/:id/forget-space', (req, res) => {
  const result = memoryLayer.forget_space(req.params.id);
  res.json(result);
});

// Reset demo data for live judging
app.post('/api/patient/:id/reset-demo', (req, res) => {
  const ctx = memoryLayer.resetDemoSpace(req.params.id);
  res.json(ctx);
});

// OCR + Structured Extraction (mandatory confirmation — NEVER auto-saves)
app.post('/api/patient/:id/ocr-extract', async (req, res) => {
  const {
    rawText = '',
    sampleType = '',
    fileName = '',
    imageBase64 = '',
    imageMimeType = ''
  } = req.body || {};

  const ctx = memoryLayer.context(req.params.id);
  const textLower = `${rawText} ${sampleType} ${fileName}`.toLowerCase();

  let draft: any = null;

  // Try Gemini multimodal / text extraction if real API key is configured & user didn't pick a static demo sample
  const ai = getGeminiClient();
  if (ai && !sampleType && (imageBase64 || rawText.trim().length > 8)) {
    try {
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
      if (imageBase64 && imageMimeType) {
        parts.push({
          inlineData: {
            mimeType: imageMimeType,
            data: imageBase64
          }
        });
      }
      parts.push({
        text: `Extract structured clinical OPD / lab data from this input for patient review. Today's date is ${new Date().toISOString().slice(0, 10)}. Input text: "${rawText || 'See attached image'}". File: "${fileName}".`
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction:
            'You are a clinical OCR parser for Indian hospital OPD slips and lab reports (SSKM, NRS, Medical College, private clinics). Extract fields accurately without inventing clinical diagnoses not implied by input.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              hospital: { type: Type.STRING },
              department: { type: Type.STRING },
              doctor: { type: Type.STRING },
              visitDate: { type: Type.STRING },
              reason: { type: Type.STRING },
              diagnosis: { type: Type.STRING },
              notes: { type: Type.STRING },
              followUpDate: { type: Type.STRING },
              medicines: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    dose: { type: Type.STRING },
                    status: { type: Type.STRING }
                  }
                }
              },
              tests: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    category: { type: Type.STRING },
                    result: { type: Type.STRING }
                  }
                }
              },
              ocrConfidence: { type: Type.NUMBER }
            }
          }
        }
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      if (parsed && parsed.hospital) {
        draft = {
          department: 'OPD Consultation',
          doctor: 'Attending Physician',
          visitDate: new Date().toISOString().slice(0, 10),
          followUpDate: '',
          medicines: [],
          tests: [],
          newAllergies: [],
          ocrConfidence: 0.94,
          ...parsed
        };
      }
    } catch {
      // Fall back cleanly to deterministic parser below
    }
  }

  if (!draft) {
    if (textLower.includes('amoxicillin') || textLower.includes('nrs') || textLower.includes('clash')) {
      draft = {
        hospital: 'NRS Medical College & Hospital',
        department: 'General Medicine OPD',
        doctor: 'Dr. Anindya Basu',
        visitDate: new Date().toISOString().slice(0, 10),
        reason: 'Acute sinusitis & low-grade fever',
        diagnosis: 'Acute Bacterial Sinusitis',
        notes: 'Extracted from handwritten OPD slip. Patient requested check against SSKM history.',
        followUpDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
        medicines: [
          { name: 'Amoxicillin 500mg', dose: '1 tab TID x 5 days', status: 'ACTIVE', daysRemaining: 5 },
          { name: 'Paracetamol 650mg', dose: '1 tab SOS fever', status: 'ACTIVE', daysRemaining: 5 }
        ],
        tests: [{ name: 'CBC (Complete Blood Count)', category: 'CBC', result: 'Ordered Today' }],
        newAllergies: [],
        ocrConfidence: 0.91
      };
    } else if (textLower.includes('cbc') || textLower.includes('lab') || textLower.includes('pathology')) {
      draft = {
        hospital: 'Calcutta Medical College Central Lab',
        department: 'Pathology & Hematology',
        doctor: 'Dr. S. Mondal (Pathologist)',
        visitDate: new Date().toISOString().slice(0, 10),
        reason: 'Routine Hemoglobin & WBC Follow-up',
        diagnosis: 'CBC Report — Normal Recovery',
        notes: 'Extracted from lab report upload. Will supersede older CBC under Newest Report Wins.',
        followUpDate: '',
        medicines: [],
        tests: [
          {
            name: 'CBC (Complete Blood Count)',
            category: 'CBC',
            result: 'Hb 13.1 g/dL, WBC 7,100/µL, Platelets 2.5L'
          }
        ],
        newAllergies: [],
        ocrConfidence: 0.96
      };
    } else {
      const meds: Array<{ name: string; dose: string; status: string; daysRemaining: number }> = [];
      if (textLower.includes('amox')) meds.push({ name: 'Amoxicillin 500mg', dose: '1 tab TID', status: 'ACTIVE', daysRemaining: 5 });
      if (textLower.includes('augmentin')) meds.push({ name: 'Augmentin 625mg', dose: '1 tab BD', status: 'ACTIVE', daysRemaining: 5 });
      if (textLower.includes('paracetamol')) meds.push({ name: 'Paracetamol 650mg', dose: 'SOS', status: 'ACTIVE', daysRemaining: 5 });
      if (textLower.includes('metformin')) meds.push({ name: 'Metformin 500mg', dose: '1 tab BD', status: 'ACTIVE', daysRemaining: 15 });
      if (textLower.includes('azithromycin')) meds.push({ name: 'Azithromycin 500mg', dose: '1 tab OD x 5d', status: 'ACTIVE', daysRemaining: 5 });
      if (meds.length === 0) {
        meds.push({ name: 'Paracetamol 500mg', dose: '1 tab SOS', status: 'ACTIVE', daysRemaining: 5 });
      }

      const tests: Array<{ name: string; category: string; result: string }> = [];
      if (textLower.includes('cbc')) tests.push({ name: 'CBC (Complete Blood Count)', category: 'CBC', result: 'Pending / Ordered' });
      if (textLower.includes('sugar') || textLower.includes('hba1c')) tests.push({ name: 'HbA1c', category: 'HBA1C', result: '7.1%' });

      draft = {
        hospital: textLower.includes('sskm')
          ? 'IPGMER & SSKM Hospital'
          : textLower.includes('medical college')
          ? 'Calcutta Medical College'
          : 'NRS Medical College & Hospital',
        department: 'OPD Consultation',
        doctor: 'Dr. Attending Physician',
        visitDate: new Date().toISOString().slice(0, 10),
        reason: rawText ? rawText.slice(0, 90) : 'OPD Visit Note',
        diagnosis: rawText ? `Clinical note: ${rawText.slice(0, 70)}` : 'Clinical Follow-up',
        notes: rawText || 'Draft extracted via CareTrail Capture Studio. Please confirm every field.',
        followUpDate: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
        medicines: meds,
        tests,
        newAllergies: textLower.includes('allergy')
          ? [{ substance: 'Reported Drug Sensitivity', drugClass: 'other', severity: 'MODERATE', reaction: 'Patient noted reaction' }]
          : [],
        ocrConfidence: 0.88
      };
    }
  }

  const existingReports = computeNewestReportWins(ctx.memories);
  const preCheckAlerts = [
    ...checkAllergyClash(ctx.allergies, draft.medicines || []),
    ...checkRepeatTests(existingReports, draft.tests || [], ctx.settings?.repeatTestLookbackWeeks || 6)
  ];

  res.json({
    requiresConfirmation: true,
    saved: false,
    draft,
    preCheckAlerts
  });
});

// Pharmacy Check Mode
app.post('/api/patient/:id/pharmacy-check', (req, res) => {
  const { proposedDrugs = [] } = req.body || {};
  const ctx = memoryLayer.context(req.params.id);
  const allergyClashes = checkAllergyClash(ctx.allergies, proposedDrugs);

  const duplicateAlerts: SafetyAlert[] = [];
  for (const drug of proposedDrugs) {
    const lower = String(drug).toLowerCase();
    const firstWord = lower.split(' ')[0];
    if (!firstWord) continue;
    const activeDup = ctx.activeMedicines.find((m) =>
      m.name.toLowerCase().includes(firstWord)
    );
    if (activeDup) {
      duplicateAlerts.push({
        type: 'ACTIVE_DUPLICATE',
        severity: 'WARNING',
        proposedMedicine: String(drug),
        existingMedicine: activeDup.name,
        hospital: activeDup.hospital,
        message: `DUPLICATE THERAPY: Patient already has active ${activeDup.name} (${activeDup.dose}) from ${activeDup.hospital}.`
      });
    }
  }

  const safeToDispense = allergyClashes.length === 0;
  res.json({
    safeToDispense,
    allergyClashes,
    duplicateAlerts,
    checkedAgainstAllergies: ctx.allergies.length,
    checkedAgainstActiveMeds: ctx.activeMedicines.length
  });
});

// WhatsApp Front Desk Simulator Webhook
app.post('/api/patient/:id/whatsapp-webhook', (req, res) => {
  const { message = '', lang = 'en' } = req.body || {};
  const space = memoryLayer.space_for(req.params.id);
  const ctx = memoryLayer.context(req.params.id);
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');

  space.whatsappThread.push({
    id: 'wa_' + crypto.randomBytes(3).toString('hex'),
    sender: 'patient',
    timestamp: nowStr,
    text: message
  });

  const lower = String(message).toLowerCase();
  let reply = '';
  const nextFollowUp = ctx.upcomingFollowUps[0];
  const lastVisit = ctx.memories[0];
  const allergyList = ctx.allergies.map((a) => `${a.substance} (${a.sourceHospital})`).join(', ') || 'None';

  if (lower.includes('amox') || lower.includes('augmentin') || lower.includes('antibiotic')) {
    const clashes = checkAllergyClash(ctx.allergies, [String(message)]);
    if (clashes.length > 0) {
      reply =
        lang === 'bn'
          ? `⚠️ সতর্কতা! ${clashes[0].allergySubstance} অ্যালার্জি (${clashes[0].sourceHospital}) নথিভুক্ত আছে। দয়া করে Amoxicillin/Penicillin জাতীয় ওষুধ নেবেন না এবং ডাক্তারকে জানান।`
          : `⚠️ SAFETY ALERT: ${clashes[0].message} Do NOT dispense or take this antibiotic without physician review.`;
    }
  }

  if (!reply) {
    if (lang === 'bn') {
      reply = `CareTrail ডেস্ক: শেষ ভিজিট (${lastVisit?.hospital || 'OPD'} - ${lastVisit?.visitDate || ''}) মনে রাখা আছে। পরবর্তী ফলো-আপ: ${nextFollowUp?.followUpDate || 'শীঘ্রই'}। সক্রিয় অ্যালার্জি: ${allergyList}।`;
    } else if (lang === 'hi') {
      reply = `CareTrail फ्रंट डेस्क: पिछली विज़िट (${lastVisit?.hospital || 'OPD'} - ${lastVisit?.visitDate || ''}) याद है। अगला फॉलो-अप: ${nextFollowUp?.followUpDate || 'शीघ्र'}। सक्रिय एलर्जी: ${allergyList}।`;
    } else {
      reply = `CareTrail Front Desk: Last visit remembered (${lastVisit?.hospital || 'OPD'} on ${lastVisit?.visitDate || 'N/A'}). Next follow-up: ${nextFollowUp?.followUpDate || 'Schedule OPD'}. Recorded allergies: ${allergyList}. Active meds: ${ctx.activeMedicines.map((m) => m.name).join(', ')}.`;
    }
  }

  space.whatsappThread.push({
    id: 'wa_' + crypto.randomBytes(3).toString('hex'),
    sender: 'caretrail',
    timestamp: nowStr,
    text: reply
  });

  memoryLayer._persist();
  res.json({ reply, thread: space.whatsappThread });
});

// Consent & QR Pass Controls
app.patch('/api/patient/:id/consent', (req, res) => {
  const { consentId, allowed } = req.body || {};
  const space = memoryLayer.space_for(req.params.id);
  const item = space.consents.find((c) => c.id === consentId);
  if (item) {
    item.allowed = Boolean(allowed);
    memoryLayer._persist();
  }
  res.json({ consents: space.consents });
});

app.post('/api/patient/:id/qr-pass', (req, res) => {
  const { expiryMinutes = 60, sharedScopes = ['Allergies', 'Active Meds', 'Newest Labs', 'Timeline'] } = req.body || {};
  const space = memoryLayer.space_for(req.params.id);
  const token = 'CT-' + crypto.randomBytes(4).toString('hex').toUpperCase();
  const expiresAt = new Date(Date.now() + Number(expiryMinutes) * 60000).toISOString();
  const pass = {
    id: 'qr_' + crypto.randomBytes(3).toString('hex'),
    token,
    expiresAt,
    revoked: false,
    sharedScopes: Array.isArray(sharedScopes) ? sharedScopes : []
  };
  space.qrPasses.unshift(pass);
  memoryLayer._persist();
  res.json({ pass, qrPasses: space.qrPasses });
});

app.post('/api/patient/:id/qr-pass/revoke-all', (req, res) => {
  const space = memoryLayer.space_for(req.params.id);
  space.qrPasses = space.qrPasses.map((p) => ({ ...p, revoked: true }));
  memoryLayer._persist();
  res.json({ qrPasses: space.qrPasses });
});

// Verify QR consent pass
app.get('/api/qr/:token', (req, res) => {
  const token = req.params.token;
  for (const [patId, space] of Object.entries(memoryLayer.db.spaces)) {
    const pass = space.qrPasses.find((p) => p.token === token);
    if (pass) {
      const expired = new Date(pass.expiresAt).getTime() < Date.now();
      if (pass.revoked || expired) {
        return res.status(403).json({ error: 'QR Consent Pass revoked or expired' });
      }
      return res.json({
        valid: true,
        patientId: patId,
        sharedScopes: pass.sharedScopes || [],
        briefing: memoryLayer.briefing(patId, 'QR Consent Scan')
      });
    }
  }
  res.status(404).json({ error: 'QR Consent Pass not found' });
});

// Family Health Vault profiles
app.get('/api/family-profiles', (_req, res) => {
  res.json({ profiles: memoryLayer.listFamilyProfiles() });
});

app.post('/api/family-profiles', (req, res) => {
  try {
    const { name, age, gender, bloodGroup, relationLabel } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Family member name is required' });
    }
    const ctx = memoryLayer.createFamilyProfile({
      name: String(name).trim(),
      age: Number(age) || 35,
      gender: String(gender || 'Other'),
      bloodGroup: String(bloodGroup || 'O+'),
      relationLabel: String(relationLabel || 'Dependant')
    });
    res.status(201).json(ctx);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// Cloud Storage Vault Files
app.post('/api/patient/:id/cloud-files', (req, res) => {
  try {
    const item = memoryLayer.addCloudFile(req.params.id, req.body || {});
    res.status(201).json({ file: item, context: memoryLayer.context(req.params.id) });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.delete('/api/patient/:id/cloud-files/:fileId', (req, res) => {
  const files = memoryLayer.deleteCloudFile(req.params.id, req.params.fileId);
  res.json({ cloudFiles: files, context: memoryLayer.context(req.params.id) });
});

// Smart Medication Tracker Log
app.patch('/api/patient/:id/medication-log', (req, res) => {
  const { medName, status, reminderEnabled, reminderTime } = req.body || {};
  if (!medName) {
    return res.status(400).json({ error: 'medName is required' });
  }
  const logs = memoryLayer.updateMedicationLog(req.params.id, String(medName), {
    ...(status ? { status } : {}),
    ...(typeof reminderEnabled === 'boolean' ? { reminderEnabled } : {}),
    ...(reminderTime ? { reminderTime } : {})
  });
  res.json({ medicationLogs: logs });
});

// Settings & Cloud Sync
app.patch('/api/patient/:id/settings', (req, res) => {
  const space = memoryLayer.space_for(req.params.id);
  space.settings = {
    ...space.settings,
    ...req.body,
    cloudSync: {
      ...space.settings.cloudSync,
      ...(req.body?.cloudSync || {})
    }
  };
  memoryLayer._persist();
  res.json({ settings: space.settings });
});

app.post('/api/patient/:id/cloud-sync', (req, res) => {
  const space = memoryLayer.space_for(req.params.id);
  space.settings.cloudSync.connected = true;
  space.settings.cloudSync.lastSyncedAt = new Date().toISOString();
  space.settings.cloudSync.totalEncryptedBundles += 1;
  memoryLayer._persist();
  res.json({ cloudSync: space.settings.cloudSync });
});

// Reviews & Feedback (Patients + App Users / Doctors / Caregivers)
app.post('/api/patient/:id/reviews', (req, res) => {
  const { rating = 5, tags = [], comment = '', reviewerRole = 'Patient', reviewerName = '' } = req.body || {};
  const space = memoryLayer.space_for(req.params.id);
  const review = {
    id: 'rev_' + crypto.randomBytes(3).toString('hex'),
    reviewerRole: String(reviewerRole || 'Patient') as 'Patient' | 'App User' | 'Doctor' | 'Caregiver',
    reviewerName: String(reviewerName || '').trim() || `${reviewerRole} Reviewer`,
    rating: Math.min(5, Math.max(1, Number(rating))),
    tags: Array.isArray(tags) ? tags : [],
    comment: String(comment || ''),
    createdAt: new Date().toISOString().slice(0, 10)
  };
  space.reviews.unshift(review);
  memoryLayer._persist();
  res.status(201).json({ review, reviews: space.reviews });
});

// AI Report Explainer (Plain-Language Summary, Abnormal Highlights & Questions for Doctor)
app.post('/api/patient/:id/explain-report', async (req, res) => {
  const { reportName = 'Lab Report', reportText = '', lang = 'en', imageBase64 = '', imageMimeType = '' } = req.body || {};
  const ctx = memoryLayer.context(req.params.id);

  const ai = getGeminiClient();
  if (ai && (reportText.trim() || imageBase64)) {
    try {
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
      if (imageBase64 && imageMimeType) {
        parts.push({ inlineData: { mimeType: imageMimeType, data: imageBase64 } });
      }
      parts.push({
        text: `Explain this lab/medical report in simple patient-friendly language (${lang}). Report name: ${reportName}. Content: ${reportText || 'See attached image'}. Patient context: ${ctx.patient.name}, allergies: ${ctx.allergies.map((a) => a.substance).join(', ')}.`
      });
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction:
            'Return JSON with plainExplanation (string), abnormalHighlights (array of {label, value, status, note}), and doctorQuestions (array of strings). Never diagnose—explain clearly for OPD discussion.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              plainExplanation: { type: Type.STRING },
              abnormalHighlights: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    value: { type: Type.STRING },
                    status: { type: Type.STRING },
                    note: { type: Type.STRING }
                  }
                }
              },
              doctorQuestions: { type: Type.ARRAY, items: { type: Type.STRING } }
            }
          }
        }
      });
      const parsed = JSON.parse((response.text ?? '{}').trim());
      if (parsed && parsed.plainExplanation) {
        return res.json({
          ...parsed,
          disclaimer:
            lang === 'bn'
              ? 'এটি কেবল নথি বোঝার সহায়তা, চিকিৎসকের বিকল্প নয়।'
              : 'Educational report guide only — discuss findings with your attending doctor.'
        });
      }
    } catch {
      // Fall back to deterministic grounded explainer below
    }
  }

  const combined = `${reportName} ${reportText}`.toLowerCase();
  if (combined.includes('hba1c') || combined.includes('sugar')) {
    return res.json({
      plainExplanation:
        lang === 'bn'
          ? 'HbA1c আপনার গত ৩ মাসের গড় রক্তে শর্করার মাত্রা দেখায়। ৭.৪% লক্ষ্য (< ৭.০%) থেকে সামান্য বেশি, তবে Metformin নিয়মিত খেলে নিয়ন্ত্রণে রাখা সম্ভব।'
          : 'HbA1c reflects your 3-month average blood sugar. At 7.4%, it is slightly above the typical target (<7.0%), showing mild elevation that responds well to steady diet & Metformin adherence.',
      abnormalHighlights: [
        { label: 'HbA1c (3-Mo Avg)', value: '7.4%', status: 'SLIGHTLY HIGH', note: 'Target is typically < 7.0%' }
      ],
      doctorQuestions: [
        'Should my Metformin dose stay the same or adjust before my next meal review?',
        'When should I repeat HbA1c next (usually 3 months)?',
        'Are my kidney (Creatinine) values safe for current diabetes medicines?'
      ],
      disclaimer:
        lang === 'bn'
          ? 'এটি কেবল নথি বোঝার সহায়তা, চিকিৎসকের বিকল্প নয়।'
          : 'Educational report guide only — discuss findings with your attending doctor.'
    });
  }
  if (combined.includes('lipid') || combined.includes('ldl') || combined.includes('cholesterol')) {
    return res.json({
      plainExplanation:
        lang === 'bn'
          ? 'লিপিড প্রোফাইল রক্তের চর্বি পরিমাপ করে। LDL ১৩৮ mg/dL কিছুটা বেশি তাই ডাক্তার Atorvastatin দিয়েছেন।'
          : 'Your Lipid Profile tracks cholesterol fractions. LDL (138 mg/dL) and Triglycerides (162 mg/dL) are mildly elevated, which is why Atorvastatin 10mg at bedtime was started at Calcutta Medical College.',
      abnormalHighlights: [
        { label: 'LDL Cholesterol', value: '138 mg/dL', status: 'BORDERLINE HIGH', note: 'Optimal < 100 mg/dL' },
        { label: 'Triglycerides', value: '162 mg/dL', status: 'MILDLY HIGH', note: 'Normal < 150 mg/dL' }
      ],
      doctorQuestions: [
        'How many weeks of Atorvastatin before we re-check my Lipid Profile?',
        'What dietary fats should I cut down on daily?'
      ],
      disclaimer:
        lang === 'bn'
          ? 'এটি কেবল নথি বোঝার সহায়তা, চিকিৎসকের বিকল্প নয়।'
          : 'Educational report guide only — discuss findings with your attending doctor.'
    });
  }

  return res.json({
    plainExplanation:
      lang === 'bn'
        ? 'আপনার সর্বশেষ CBC রিপোর্টে হিমোগ্লোবিন ১২.৬ g/dL এবং শ্বেত রক্তকণিকা (WBC) ৭,৮০০/µL-এ স্বাভাবিক হয়েছে, যা সংক্রমণ সেরে যাওয়ার লক্ষণ।'
        : 'Your latest Complete Blood Count (CBC) from NRS shows Hemoglobin improved to 12.6 g/dL and WBC normalized from 11,400 down to 7,800/µL—indicating steady recovery from the earlier chest infection.',
    abnormalHighlights: [
      { label: 'WBC Count (Latest vs Prior)', value: '7,800/µL', status: 'NORMALIZED', note: 'Down from 11,400/µL at SSKM' },
      { label: 'Hemoglobin (Hb)', value: '12.6 g/dL', status: 'IMPROVING', note: 'Reference ~12.0–15.5 g/dL' }
    ],
    doctorQuestions: [
      'Since WBC is normal now, can we avoid repeating CBC for the next 6 weeks?',
      'Do I need any extra iron or hydration guidance?'
    ],
    disclaimer:
      lang === 'bn'
        ? 'এটি কেবল নথি বোঝার সহায়তা, চিকিৎসকের বিকল্প নয়।'
        : 'Educational report guide only — discuss findings with your attending doctor.'
  });
});

// AI Clinical & Navigation Assistant (server-side Gemini with grounded fallback)
app.post('/api/patient/:id/ai-assistant', async (req, res) => {
  const { prompt = '', lang = 'en' } = req.body || {};
  const ctx = memoryLayer.context(req.params.id);
  const lower = String(prompt).toLowerCase();

  const langNames: Record<string, string> = {
    en: 'English',
    bn: 'Bengali (বাংলা)',
    hi: 'Hindi (हिन्दी)',
    or: 'Odia (ଓଡ଼ିଆ)',
    ta: 'Tamil (தமிழ்)',
    ne: 'Nepali (नेपाली)'
  };

  const ai = getGeminiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: String(prompt),
        config: {
          systemInstruction: `You are CareTrail's clinical record & navigation assistant. Reply concisely in ${langNames[lang] || 'English'}. Use ONLY the patient's verified records below. Always include a short non-diagnostic educational reminder. Patient Context: ${JSON.stringify({
            patient: ctx.patient.name,
            allergies: ctx.allergies,
            activeMedicines: ctx.activeMedicines,
            stoppedMedicines: ctx.stoppedMedicines,
            newestReports: ctx.reports.filter((r) => r.isNewest),
            upcomingFollowUps: ctx.upcomingFollowUps
          })}`
        }
      });

      const replyText = response.text?.trim();
      if (replyText) {
        let suggestedView = 'timeline';
        if (lower.includes('amox') || lower.includes('allergy') || lower.includes('cbc') || lower.includes('brief')) {
          suggestedView = 'briefing';
        } else if (lower.includes('pharm') || lower.includes('whatsapp')) {
          suggestedView = 'whatsapp';
        }
        return res.json({
          reply: replyText,
          suggestedView,
          mode: 'gemini-live',
          disclaimer:
            lang === 'bn'
              ? 'এটি কেবল নথি বোঝার সহায়তা, চিকিৎসকের বিকল্প নয়।'
              : 'Educational record summary only — not a medical diagnosis.'
        });
      }
    } catch {
      // Fall through cleanly to grounded deterministic assistant if key fails or hits quota
    }
  }

  const allergiesStr = ctx.allergies.map((a) => `${a.substance} (${a.sourceHospital})`).join(', ');
  const medsStr = ctx.activeMedicines.map((m) => `${m.name} [${m.dose}]`).join(', ');
  const newestCbc = ctx.reports.find((r) => r.category === 'CBC' && r.isNewest);
  const nextFollow = ctx.upcomingFollowUps[0];

  let reply = '';
  let suggestedView = 'timeline';

  if (lower.includes('allergy') || lower.includes('amox') || lower.includes('penicillin') || lower.includes('অ্যালার্জি')) {
    suggestedView = 'briefing';
    reply =
      lang === 'bn'
        ? `রেকর্ড অনুযায়ী আপনার ${allergiesStr} অ্যালার্জি রয়েছে। তাই Amoxicillin বা Augmentin জাতীয় Penicillin গ্রুপের ওষুধ নিরাপদ নয়।`
        : lang === 'hi'
        ? `रिकॉर्ड के अनुसार आपको ${allergiesStr} से एलर्जी है। इसलिए Amoxicillin या Augmentin सुरक्षित नहीं हैं।`
        : `Your record lists active allergies: ${allergiesStr}. Medications in the Penicillin class (like Amoxicillin or Augmentin) trigger a CRITICAL Allergy Clash alert.`;
  } else if (lower.includes('test') || lower.includes('cbc') || lower.includes('report') || lower.includes('রিপোর্ট')) {
    suggestedView = 'briefing';
    reply =
      lang === 'bn'
        ? `সর্বশেষ রিপোর্ট (Newest Report Wins): ${newestCbc ? `${newestCbc.name} — ${newestCbc.result} (${newestCbc.hospital}, ${newestCbc.date})` : 'পাওয়া যায়নি'}। ৬ সপ্তাহের মধ্যে অপ্রয়োজনীয় রিপিট টেস্ট এড়াতে ডাক্তারকে এটি দেখান।`
        : `Under "Newest Report Wins", your latest CBC is ${newestCbc ? `${newestCbc.result} at ${newestCbc.hospital} (${newestCbc.date})` : 'available in Timeline'}. CareTrail flags repeat CBC orders within 6 weeks.`;
  } else if (lower.includes('med') || lower.includes('ওষুধ') || lower.includes('dose')) {
    suggestedView = 'timeline';
    reply =
      lang === 'bn'
        ? `আপনার বর্তমান সক্রিয় ওষুধসমূহ: ${medsStr}। Amoxicillin (SSKM) বন্ধ করা হয়েছে।`
        : `Active medicines: ${medsStr}. Note that Amoxicillin 500mg (from SSKM) is marked STOPPED due to allergic reaction.`;
  } else {
    reply =
      lang === 'bn'
        ? `নমস্কার ${ctx.patient.name}। আপনার ${ctx.memories.length}টি হাসপাতালের ভিজিট সংরক্ষিত আছে। পরবর্তী ফলো-আপ: ${nextFollow?.followUpDate || 'নির্ধারিত নয়'} (${nextFollow?.hospital || ''})। সক্রিয় অ্যালার্জি: ${allergiesStr}।`
        : `Hello ${ctx.patient.name}. You have ${ctx.memories.length} linked hospital visits across SSKM, NRS & Medical College. Next follow-up: ${nextFollow?.followUpDate || 'N/A'} at ${nextFollow?.hospital || 'OPD'}. Active allergies: ${allergiesStr}.`;
  }

  res.json({
    reply,
    suggestedView,
    mode: 'grounded-offline',
    disclaimer:
      lang === 'bn'
        ? 'এটি কেবল নথি বোঝার সহায়তা, চিকিৎসকের বিকল্প নয়।'
        : 'Educational record summary only — not a medical diagnosis.'
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareTrail running on http://localhost:${PORT}`);
  });
}

startServer();
