import test from 'node:test';
import assert from 'node:assert/strict';
import { PatientMemoryLayer } from './memoryLayer.ts';

test('listFamilyProfiles returns seeded family members and supports adding new cloud files & medication logs', () => {
  const layer = new PatientMemoryLayer();
  const profiles = layer.listFamilyProfiles();
  assert.ok(profiles.length >= 3);
  assert.ok(profiles.some((p) => p.id === 'pat_anirban_01'));

  const added = layer.addCloudFile('pat_anirban_01', {
    name: 'Test_Report_Check.pdf',
    category: 'Lab Report',
    sizeKb: 140
  });
  assert.equal(added.name, 'Test_Report_Check.pdf');
  assert.ok(added.encryptedChecksum.startsWith('AES256-'));

  const logs = layer.updateMedicationLog('pat_anirban_01', 'Telmisartan 40mg', {
    status: 'TAKEN',
    reminderEnabled: true
  });
  assert.equal(logs['Telmisartan 40mg'].status, 'TAKEN');

  // Clean up test file
  const remaining = layer.deleteCloudFile('pat_anirban_01', added.id);
  assert.ok(!remaining.some((f) => f.id === added.id));
});
