import React, { useState } from 'react';
import {
  Cloud,
  Upload,
  Lock,
  FileText,
  Download,
  Trash2,
  Users,
  UserPlus,
  CheckCircle2,
  Eye,
  X,
  RefreshCw
} from 'lucide-react';
import { apiFetch, exportAsJsonFile, exportVisitsAsCsv, useScrollReveal } from '../utils/helpers.ts';
import type { PatientContext } from '../types.ts';

interface CloudStorageVaultBoxProps {
  context: PatientContext;
  onSwitchPatient: (id: string) => void;
  onRefresh: () => Promise<void> | void;
  onToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

const CATEGORIES: Array<'Lab Report' | 'Prescription' | 'Vaccination' | 'Surgery / Discharge'> = [
  'Lab Report',
  'Prescription',
  'Vaccination',
  'Surgery / Discharge'
];

export default function CloudStorageVaultBox({
  context,
  onSwitchPatient,
  onRefresh,
  onToast
}: CloudStorageVaultBoxProps) {
  const [revealRef, visible] = useScrollReveal();
  const [uploadCategory, setUploadCategory] =
    useState<'Lab Report' | 'Prescription' | 'Vaccination' | 'Surgery / Discharge'>('Lab Report');
  const [uploadNote, setUploadNote] = useState('');
  const [uploading, setUploading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [previewFile, setPreviewFile] = useState<NonNullable<PatientContext['cloudFiles']>[number] | null>(
    null
  );

  // Add Family Member form
  const [showAddMember, setShowAddMember] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [memberAge, setMemberAge] = useState('42');
  const [memberGender, setMemberGender] = useState('Female');
  const [memberBlood, setMemberBlood] = useState('O+');
  const [memberRelation, setMemberRelation] = useState('Parent');

  const files = context.cloudFiles || [];
  const familyProfiles = context.familyProfiles || [];
  const cloudSync = context.settings.cloudSync;
  const totalKb = files.reduce((acc, f) => acc + (f.sizeKb || 0), 0);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      let previewText = `Uploaded ${file.name} (${Math.max(12, Math.round(file.size / 1024))} KB)`;
      if (file.type.startsWith('text/')) {
        previewText = (await file.text()).slice(0, 320);
      }
      await apiFetch(`/api/patient/${context.patient.id}/cloud-files`, {
        method: 'POST',
        body: JSON.stringify({
          name: file.name,
          category: uploadCategory,
          sizeKb: Math.max(18, Math.round(file.size / 1024)),
          mimeType: file.type || 'application/pdf',
          summaryNote:
            uploadNote.trim() || `${uploadCategory} encrypted & stored for ${context.patient.name}`,
          previewText
        })
      });
      setUploadNote('');
      onToast(`"${file.name}" encrypted & saved to Cloud Vault`, 'success');
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteFile = async (fileId: string, name: string) => {
    try {
      await apiFetch(`/api/patient/${context.patient.id}/cloud-files/${fileId}`, {
        method: 'DELETE'
      });
      onToast(`Removed "${name}" from Cloud Vault`, 'info');
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'error');
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      await apiFetch(`/api/patient/${context.patient.id}/cloud-sync`, { method: 'POST' });
      onToast('Encrypted Health Vault synced cleanly', 'success');
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleAddFamilyMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) {
      onToast('Enter family member name', 'error');
      return;
    }
    try {
      const created = await apiFetch<PatientContext>('/api/family-profiles', {
        method: 'POST',
        body: JSON.stringify({
          name: memberName.trim(),
          age: Number(memberAge) || 40,
          gender: memberGender,
          bloodGroup: memberBlood,
          relationLabel: memberRelation
        })
      });
      setMemberName('');
      setShowAddMember(false);
      onSwitchPatient(created.patient.id);
      onToast(`Family profile "${created.patient.name}" added to Vault`, 'success');
    } catch (err) {
      onToast((err as Error).message, 'error');
    }
  };

  return (
    <section
      ref={revealRef}
      aria-label="Cloud Storage & Family Health Vault"
      className={`reveal-section ${visible ? 'is-visible' : ''} neo-card bg-white overflow-hidden`}
    >
      <div className="bg-cyan-300 px-5 sm:px-6 py-4 border-b-2 border-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
            <Cloud className="h-5 w-5 text-slate-950" />
            Cloud Storage & Family Health Vault
          </h2>
          <p className="text-xs font-bold text-slate-800">
            Encrypted record storage for prescriptions, lab PDFs, vaccinations & family profiles
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-lg border-2 border-slate-950 bg-emerald-300 px-2.5 py-1 text-[11px] font-black text-slate-950">
            <Lock className="h-3 w-3" />
            {cloudSync.connected ? 'VAULT ENCRYPTED' : 'OFFLINE'}
          </span>
          <button
            type="button"
            onClick={handleSyncNow}
            disabled={syncing}
            className="neo-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black bg-white hover:bg-cyan-50 text-slate-950"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            Sync Now
          </button>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-6">
        {/* Family Health Vault Switcher (Parents / Spouse / Dependants) */}
        <div className="rounded-2xl border-2 border-slate-950 bg-[#fff9e6] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
              <Users className="h-4 w-4 text-indigo-700" />
              Family Health Vault Profiles ({familyProfiles.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowAddMember(!showAddMember)}
              className="neo-btn inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold btn-briefing"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {showAddMember ? 'Cancel' : 'Add Family Member'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {familyProfiles.map((fp) => {
              const active = fp.id === context.patient.id;
              return (
                <button
                  type="button"
                  key={fp.id}
                  onClick={() => onSwitchPatient(fp.id)}
                  className={`text-left rounded-xl border-2 border-slate-950 p-3 transition-all ${
                    active
                      ? 'bg-emerald-300 shadow-[3px_3px_0px_#0f172a] -translate-y-0.5'
                      : 'bg-white hover:bg-sky-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-black uppercase text-indigo-900">
                      {fp.relationLabel}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-slate-800">
                      {fp.bloodGroup}
                    </span>
                  </div>
                  <p className="text-sm font-black text-slate-950 mt-0.5 truncate">{fp.name}</p>
                  <p className="text-[11px] font-semibold text-slate-700 mt-0.5 tabular-nums">
                    {fp.age}y {fp.gender} · {fp.visitsCount} visits · {fp.cloudFilesCount} files
                  </p>
                </button>
              );
            })}
          </div>

          {showAddMember && (
            <form
              onSubmit={handleAddFamilyMember}
              className="grid grid-cols-1 sm:grid-cols-5 gap-2 pt-2 border-t border-slate-900/15"
            >
              <input
                type="text"
                placeholder="Member Name"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                className="sm:col-span-2 rounded-xl border-2 border-slate-950 bg-white px-3 py-2 text-xs font-semibold"
              />
              <select
                aria-label="Relation"
                value={memberRelation}
                onChange={(e) => setMemberRelation(e.target.value)}
                className="rounded-xl border-2 border-slate-950 bg-white px-2.5 py-2 text-xs font-semibold"
              >
                <option value="Parent">Parent</option>
                <option value="Spouse">Spouse</option>
                <option value="Child">Child</option>
                <option value="Dependant">Dependant</option>
              </select>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  aria-label="Age"
                  value={memberAge}
                  onChange={(e) => setMemberAge(e.target.value)}
                  className="w-16 rounded-xl border-2 border-slate-950 bg-white px-2 py-2 text-xs font-semibold"
                />
                <select
                  aria-label="Blood Group"
                  value={memberBlood}
                  onChange={(e) => setMemberBlood(e.target.value)}
                  className="flex-1 rounded-xl border-2 border-slate-950 bg-white px-2 py-2 text-xs font-semibold"
                >
                  {['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-'].map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="neo-btn rounded-xl px-3 py-2 text-xs font-black btn-save">
                Save Profile
              </button>
            </form>
          )}
        </div>

        {/* Cloud Document Upload & Vault Storage */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Upload Panel */}
          <div className="neo-card-sm bg-sky-50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-black uppercase text-slate-950">
                Upload Document to Cloud
              </p>
              <span className="text-[11px] font-mono font-bold text-cyan-900 tabular-nums">
                {totalKb} KB / 50 MB
              </span>
            </div>

            <div className="h-2 w-full rounded-full border border-slate-950 bg-white overflow-hidden">
              <div
                className="h-full bg-cyan-500 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(4, (totalKb / 51200) * 100))}%` }}
              />
            </div>

            <div>
              <label htmlFor="cloud-cat" className="block text-[11px] font-bold text-slate-700 mb-1">
                Document Type
              </label>
              <select
                id="cloud-cat"
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value as any)}
                className="w-full rounded-xl border-2 border-slate-950 bg-white px-3 py-2 text-xs font-bold"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              value={uploadNote}
              onChange={(e) => setUploadNote(e.target.value)}
              placeholder="Optional note (e.g. SSKM Echo Report)..."
              className="w-full rounded-xl border-2 border-slate-950 bg-white px-3 py-2 text-xs font-semibold"
            />

            <label className="neo-btn flex items-center justify-center gap-2 w-full rounded-xl py-2.5 text-xs font-black btn-cloud cursor-pointer">
              <Upload className="h-4 w-4" />
              <span>{uploading ? 'Encrypting & Uploading...' : 'Upload PDF / Scan / Report'}</span>
              <input
                type="file"
                accept=".pdf,image/*,.txt,.csv,.json"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  exportAsJsonFile(`caretrail-${context.patient.id}.json`, context);
                  onToast('Full Cloud Backup JSON exported', 'success');
                }}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border-2 border-slate-950 bg-white hover:bg-emerald-50 py-2 text-[11px] font-extrabold"
              >
                <Download className="h-3.5 w-3.5" /> Backup JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  exportVisitsAsCsv(context.memories);
                  onToast('Visits CSV exported', 'success');
                }}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border-2 border-slate-950 bg-white hover:bg-amber-50 py-2 text-[11px] font-extrabold"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
            </div>
          </div>

          {/* Stored Cloud Files List */}
          <div className="lg:col-span-2 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-black uppercase text-slate-950">
                Stored Documents for {context.patient.name} ({files.length})
              </p>
              <p className="text-[11px] font-semibold text-slate-600 tabular-nums">
                Bundles: {cloudSync.totalEncryptedBundles} · Last Synced:{' '}
                {new Date(cloudSync.lastSyncedAt).toLocaleDateString()}
              </p>
            </div>

            {files.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-slate-950 bg-[#fff9e6] p-6 text-center text-xs font-semibold text-slate-600">
                No cloud documents uploaded for this profile yet. Upload a prescription or lab PDF on the left.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
                {files.map((file) => (
                  <div
                    key={file.id}
                    className="neo-card-sm bg-white p-3.5 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md border border-slate-950 bg-amber-200 px-2 py-0.5 text-[10px] font-black text-slate-950">
                          {file.category}
                        </span>
                        <span className="text-[10px] font-mono font-bold text-emerald-800 flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> {file.encryptedChecksum}
                        </span>
                      </div>
                      <p className="text-xs font-black text-slate-950 mt-1.5 flex items-center gap-1.5 truncate">
                        <FileText className="h-3.5 w-3.5 text-cyan-700 shrink-0" />
                        {file.name}
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                        {file.summaryNote}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-[11px]">
                      <span className="font-mono text-slate-500 tabular-nums">
                        {file.uploadedAt} · {file.sizeKb} KB
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewFile(file)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-950 bg-sky-100 hover:bg-sky-200 px-2 py-1 text-[10px] font-black text-slate-950"
                        >
                          <Eye className="h-3 w-3" /> View
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${file.name}`}
                          onClick={() => handleDeleteFile(file.id, file.name)}
                          className="rounded-lg border border-slate-950 bg-rose-100 hover:bg-rose-200 p-1 text-rose-900"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Preview Cloud Document Modal */}
      {previewFile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Document preview ${previewFile.name}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-md neo-card bg-[#fff9e6] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-black text-slate-950 truncate">{previewFile.name}</h4>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setPreviewFile(null)}
                className="rounded-lg border border-slate-950 bg-white p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="rounded-xl border-2 border-slate-950 bg-white p-3.5 text-xs space-y-1.5">
              <p className="font-bold text-indigo-800">{previewFile.category}</p>
              <p className="font-semibold text-slate-900">{previewFile.summaryNote}</p>
              <p className="text-slate-600">{previewFile.previewText}</p>
              <p className="font-mono text-[11px] text-emerald-800 pt-1">
                Vault Checksum: {previewFile.encryptedChecksum} · Uploaded {previewFile.uploadedAt}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
