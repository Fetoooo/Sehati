export interface AllergyDto {
  allergyId?: number;
  id?: string;
  patientId: number | string;
  allergyName?: string;
  substance?: string;
  reaction: string;
  severity?: string;
  notes?: string | null;
  diagnosedDate?: string | null;
}

export interface CreateAllergyPayload {
  allergyName: string;
  reaction: string;
  notes?: string | null;
}

export interface MedicationDto {
  medicationId?: number;
  id?: string;
  patientId: number | string;
  medicationName?: string;
  name?: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate?: string | null;
  notes?: string | null;
  isActive: boolean;
  prescribedBy?: string | null;
}

export interface TestDto {
  testId?: number;
  id?: string;
  patientId: number | string;
  visitId?: number | null;
  testName: string;
  testDate: string;
  result?: string | null;
  notes?: string | null;
  normalRange?: string | null;
  laboratoryName?: string | null;
  fileUrl?: string | null;
  documentUrl?: string | null;
}

export interface ScanDto {
  scanId?: number;
  id?: string;
  patientId: number | string;
  visitId?: number | null;
  scanType: string;
  bodyPart?: string;
  scanDate: string;
  result?: string | null;
  findings?: string;
  imagingCenter?: string | null;
  fileUrl?: string | null;
  imageUrl?: string | null;
  notes?: string | null;
}

export interface EmergencyProfileDto {
  emergencyProfileId?: number;
  id?: string;
  patientId: number | string;
  unifiedPatientId: string;
  patientName?: string;
  fullName?: string;
  dateOfBirth?: string | null;
  gender?: string | number | null;
  bloodType?: string | number | null;
  emergencyNotes?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  emergencyContact?: string | null;
  lastUpdatedAt?: string | null;
  knownAllergies?: string[];
  allergies?: string[];
  chronicConditions?: string[];
  activeMedications: string[];
  qrCodeData?: string | null;
}

export interface PatientDto {
  id: string;
  patientId?: number;
  userId?: number;
  unifiedPatientId: string;
  fullName: string;
  phoneNumber?: string;
  phone?: string;
  email?: string | null;
  dateOfBirth?: string | null;
  gender?: string | number | null;
  bloodType?: string | number | null;
  address?: string | null;
  emergencyContact?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  emergencyNotes?: string | null;
  nationalId?: string | null;
  createdAt?: string;
}

export interface PatientDetailDto extends PatientDto {
  allergies: AllergyDto[];
  medications: MedicationDto[];
  recentTests?: TestDto[];
  recentScans?: ScanDto[];
  tests?: TestDto[];
  scans?: ScanDto[];
  emergencyProfile?: EmergencyProfileDto | null;
}

export interface CreatePatientDto {
  fullName: string;
  phoneNumber?: string;
  phone?: string;
  email?: string | null;
  dateOfBirth?: string | null;
  gender?: string | number | null;
  bloodType?: string | null;
  address?: string | null;
  emergencyContact?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  nationalId?: string | null;
}

export interface UpdatePatientPayload {
  fullName: string;
  dateOfBirth: string;
  gender: number;
  address?: string | null;
  emergencyContact?: string | null;
  phone?: string | null;
}

export interface UpdateEmergencyProfilePayload {
  bloodType: number;
  emergencyNotes?: string | null;
  emergencyContactName: string;
  emergencyContactPhone: string;
}

export interface CreateMedicationPayload {
  medicationName: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate?: string | null;
  notes?: string | null;
}

export interface CreateTestPayload {
  testName: string;
  testDate: string;
  result?: string | null;
  notes?: string | null;
  fileUrl?: string | null;
}

export interface CreateScanPayload {
  scanType: string;
  scanDate: string;
  result?: string | null;
  notes?: string | null;
  fileUrl?: string | null;
}

export interface PaginatedResult<T> {
  items: T[];
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

const BLOOD_TYPE_MAP: Record<string, string> = {
  '0': '',
  'unknown': '',
  '1': 'A+',
  'apositive': 'A+',
  'a+': 'A+',
  '2': 'A-',
  'anegative': 'A-',
  'a-': 'A-',
  '3': 'B+',
  'bpositive': 'B+',
  'b+': 'B+',
  '4': 'B-',
  'bnegative': 'B-',
  'b-': 'B-',
  '5': 'AB+',
  'abpositive': 'AB+',
  'ab+': 'AB+',
  '6': 'AB-',
  'abnegative': 'AB-',
  'ab-': 'AB-',
  '7': 'O+',
  'opositive': 'O+',
  'o+': 'O+',
  '8': 'O-',
  'onegative': 'O-',
  'o-': 'O-'
};

export function formatBloodType(value?: string | number | null): string {
  if (value === null || value === undefined) return '';
  const key = String(value).trim().toLowerCase();
  return BLOOD_TYPE_MAP[key] ?? '';
}

const BLOOD_TYPE_TO_ENUM: Record<string, number> = {
  '': 0,
  'unknown': 0,
  '0': 0,
  'a+': 1,
  'apositive': 1,
  '1': 1,
  'a-': 2,
  'anegative': 2,
  '2': 2,
  'b+': 3,
  'bpositive': 3,
  '3': 3,
  'b-': 4,
  'bnegative': 4,
  '4': 4,
  'ab+': 5,
  'abpositive': 5,
  '5': 5,
  'ab-': 6,
  'abnegative': 6,
  '6': 6,
  'o+': 7,
  'opositive': 7,
  '7': 7,
  'o-': 8,
  'onegative': 8,
  '8': 8
};

export function bloodTypeToEnum(value?: string | number | null): number {
  if (value === null || value === undefined) return 0;
  const key = String(value).trim().toLowerCase();
  return BLOOD_TYPE_TO_ENUM[key] ?? 0;
}
