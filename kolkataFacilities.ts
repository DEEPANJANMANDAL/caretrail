export interface FacilityLocation {
  id: string;
  name: string;
  category: 'Hospital' | 'Pharmacy' | 'Lab' | 'Private Clinic';
  lat: number;
  lng: number;
  distanceKm: string;
  address: string;
  phone: string;
  emergency24x7: boolean;
  note: string;
}

export const KOLKATA_FACILITIES: FacilityLocation[] = [
  {
    id: 'fac_sskm',
    name: 'IPGMER & SSKM Hospital',
    category: 'Hospital',
    lat: 22.5393,
    lng: 88.3426,
    distanceKm: '1.2 km',
    address: '244, AJC Bose Road, Bhowanipore, Kolkata 700020',
    phone: '+91 33 2204 1100',
    emergency24x7: true,
    note: 'Tertiary Govt Referral Hospital · Trauma & Medicine OPD'
  },
  {
    id: 'fac_nrs',
    name: 'NRS Medical College & Hospital',
    category: 'Hospital',
    lat: 22.5626,
    lng: 88.3616,
    distanceKm: '3.1 km',
    address: '138, AJC Bose Road, Sealdah, Kolkata 700014',
    phone: '+91 33 2286 0033',
    emergency24x7: true,
    note: 'High-volume Chest, Medicine & Emergency OPD'
  },
  {
    id: 'fac_cmc',
    name: 'Calcutta Medical College & Hospital',
    category: 'Hospital',
    lat: 22.5736,
    lng: 88.3627,
    distanceKm: '4.4 km',
    address: '88, College Street, Kolkata 700073',
    phone: '+91 33 2241 4920',
    emergency24x7: true,
    note: 'Endocrinology, Cardiology & Central Pathology'
  },
  {
    id: 'fac_pharm_1',
    name: 'Bhowanipore Jana Aushadhi & Care Pharmacy',
    category: 'Pharmacy',
    lat: 22.5359,
    lng: 88.3455,
    distanceKm: '0.8 km',
    address: 'Harish Mukherjee Road, Near SSKM Gate 2',
    phone: '+91 98300 44112',
    emergency24x7: true,
    note: 'CareTrail Pharmacy Allergy Check Supported'
  },
  {
    id: 'fac_lab_1',
    name: 'Sealdah Diagnostic & Central Pathology',
    category: 'Lab',
    lat: 22.5648,
    lng: 88.3662,
    distanceKm: '3.4 km',
    address: 'Bepin Behari Ganguly St, Near NRS',
    phone: '+91 33 2265 8890',
    emergency24x7: false,
    note: 'CBC, HbA1c, Lipid Panel · Digital QR Sync'
  },
  {
    id: 'fac_clinic_1',
    name: 'Park Street Polyclinic & Urgent Care',
    category: 'Private Clinic',
    lat: 22.5515,
    lng: 88.3531,
    distanceKm: '2.0 km',
    address: 'Park Street, Mullick Bazar, Kolkata 700016',
    phone: '+91 33 2229 7001',
    emergency24x7: false,
    note: 'Evening OPD · Accepts CareTrail QR Consent Pass'
  }
];
