/**
 * HL7 FHIR Release 4 (v4.0.1) Adapter — Ruang Enggang Gading 2
 * RSUD Dr. Soedarso Pontianak
 *
 * Prinsip integritas data:
 * - Hanya mengekspor data yang BENAR-BENAR ada di spreadsheet LAPORAN EG 2A / 2B 2026.
 * - Tidak mengisi nilai bawaan untuk parameter klinis yang tidak ada di spreadsheet.
 * - Format FHIR R4 belum divalidasi ke server SatuSehat.
 */

(function (global) {
  'use strict';

  const FHIRAdapter = {
    version: '4.0.1',
    validationNotice: 'Format FHIR R4, belum divalidasi SatuSehat',

    toFhirPatient: function (pt) {
      if (!pt || pt.isEmpty) return null;

      const mrNo = (pt.mrNo && pt.mrNo !== '-') ? String(pt.mrNo).trim() : null;
      const genderCode = pt.gender === 'L' ? 'male' : (pt.gender === 'P' ? 'female' : 'unknown');

      const resource = {
        resourceType: 'Patient',
        id: mrNo ? `patient-${mrNo.replace(/[^a-zA-Z0-9]/g, '')}` : `patient-bed-${pt.room || 'eg2'}-${pt.bed || 'unknown'}`,
        meta: {
          tag: [{ code: 'unvalidated', display: this.validationNotice }]
        },
        active: !pt.isDischargedToday && !pt.isDeceased,
        gender: genderCode
      };

      if (mrNo) {
        resource.identifier = [{
          use: 'official',
          system: 'https://rsuddrsoedarso.kalbarprov.go.id/mrn',
          value: mrNo
        }];
      }

      if (pt.name && pt.name !== '-') {
        resource.name = [{ use: 'official', text: pt.name }];
      }

      if (pt.isDeceased) {
        resource.deceasedBoolean = true;
      }

      return resource;
    },

    toFhirEncounter: function (pt, dateStr) {
      if (!pt || pt.isEmpty) return null;

      const mrNo = (pt.mrNo && pt.mrNo !== '-') ? String(pt.mrNo).trim() : null;
      const patientRef = mrNo ? `Patient/patient-${mrNo.replace(/[^a-zA-Z0-9]/g, '')}` : `Patient/patient-bed-${pt.room || 'eg2'}-${pt.bed || 'unknown'}`;

      let startIso = null;
      if (pt.admissionDate && pt.admissionDate !== '-') {
        const parts = String(pt.admissionDate).split('/');
        if (parts.length === 3) {
          const y = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
          startIso = `${y}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
      }

      const encounter = {
        resourceType: 'Encounter',
        id: `encounter-${pt.room || 'eg2'}-bed${pt.bed || '0'}-${(dateStr || 'unknown').replace(/-/g, '')}`,
        status: (pt.isDischargedToday || pt.isDeceased) ? 'finished' : 'in-progress',
        class: {
          system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode',
          code: 'IMP',
          display: 'inpatient encounter'
        },
        subject: { reference: patientRef },
        location: [{
          location: {
            display: `Ruang ${pt.room || 'EG2'} - Bed ${pt.bed || '-'}`
          }
        }]
      };

      if (startIso) {
        encounter.period = { start: startIso };
      }

      if (pt.doctor && pt.doctor !== '-') {
        encounter.participant = [{
          individual: { display: pt.doctor }
        }];
      }

      return encounter;
    },

    toFhirCondition: function (pt) {
      if (!pt || pt.isEmpty || !pt.diagnosis || pt.diagnosis === '-') return null;

      const mrNo = (pt.mrNo && pt.mrNo !== '-') ? String(pt.mrNo).trim() : null;
      const patientRef = mrNo ? `Patient/patient-${mrNo.replace(/[^a-zA-Z0-9]/g, '')}` : `Patient/patient-bed-${pt.room || 'eg2'}-${pt.bed || 'unknown'}`;

      return {
        resourceType: 'Condition',
        id: `condition-${pt.room || 'eg2'}-bed${pt.bed || '0'}`,
        clinicalStatus: {
          coding: [{
            system: 'http://terminology.hl7.org/CodeSystem/condition-clinical',
            code: 'active'
          }]
        },
        code: { text: String(pt.diagnosis).trim() },
        subject: { reference: patientRef }
      };
    },

    toFhirCoverage: function (pt) {
      if (!pt || pt.isEmpty || !pt.insurance || pt.insurance === '-') return null;

      const mrNo = (pt.mrNo && pt.mrNo !== '-') ? String(pt.mrNo).trim() : null;
      const patientRef = mrNo ? `Patient/patient-${mrNo.replace(/[^a-zA-Z0-9]/g, '')}` : `Patient/patient-bed-${pt.room || 'eg2'}-${pt.bed || 'unknown'}`;

      return {
        resourceType: 'Coverage',
        id: `coverage-${pt.room || 'eg2'}-bed${pt.bed || '0'}`,
        status: 'active',
        beneficiary: { reference: patientRef },
        payor: [{ display: String(pt.insurance).trim() }]
      };
    },

    createPatientFhirBundle: function (pt, dateStr) {
      const entries = [];
      const add = (res) => {
        if (res) {
          entries.push({
            fullUrl: `urn:uuid:${res.id}`,
            resource: res
          });
        }
      };

      add(this.toFhirPatient(pt));
      add(this.toFhirEncounter(pt, dateStr));
      add(this.toFhirCondition(pt));
      add(this.toFhirCoverage(pt));

      return {
        resourceType: 'Bundle',
        type: 'collection',
        timestamp: new Date().toISOString(),
        meta: {
          tag: [{
            code: 'unvalidated',
            display: this.validationNotice
          }]
        },
        total: entries.length,
        entry: entries
      };
    },

    createWardFhirBundle: function (patientList, dateStr) {
      const entries = [];
      (patientList || []).forEach(pt => {
        if (!pt || pt.isEmpty) return;
        const b = this.createPatientFhirBundle(pt, dateStr);
        b.entry.forEach(e => entries.push(e));
      });

      return {
        resourceType: 'Bundle',
        type: 'collection',
        timestamp: new Date().toISOString(),
        meta: {
          tag: [{
            code: 'unvalidated',
            display: this.validationNotice
          }]
        },
        total: entries.length,
        entry: entries
      };
    },

    downloadJsonFile: function (jsonData, filename) {
      const blob = new Blob([JSON.stringify(jsonData, null, 2)], { type: 'application/fhir+json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  global.FHIRAdapter = FHIRAdapter;
})(window);
