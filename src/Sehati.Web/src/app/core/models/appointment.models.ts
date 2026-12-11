export type AppointmentStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled' | 'NoShow';

export interface AppointmentDto {
  id: string;
  patientId: string;
  patientName: string;
  unifiedPatientId: string;
  doctorId: string;
  doctorName: string;
  specialty?: string | null;
  clinicId: string;
  clinicName: string;
  appointmentDateTime: string;
  status: AppointmentStatus;
  type: string;
  queueNumber?: number | null;
  notes?: string | null;
  createdAt: string;
}

export interface CreateAppointmentDto {
  patientId: number;
  doctorId: number;
  clinicId: number;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  notes?: string | null;
}

export interface AppointmentApiDto {
  appointmentId: number;
  patientId: number;
  patientName: string;
  unifiedPatientId: string;
  doctorId: number;
  doctorName: string;
  doctorSpecialty: string;
  clinicId: number;
  clinicName: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  status: number;
  notes?: string | null;
}

export interface PaginatedAppointmentsDto {
  items: AppointmentApiDto[];
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface RescheduleAppointmentDto {
  newDateTime: string;
  reason?: string | null;
}

export interface DailyQueueItemApiDto {
  queueNumber: number;
  appointmentId: number;
  patientId: number;
  patientName: string;
  unifiedPatientId: string;
  doctorId: number;
  doctorName: string;
  appointmentDate: string;
  startTime: string;
  status: number | AppointmentStatus;
}

export interface DailyQueueItemDto {
  appointmentId: string;
  patientId?: number;
  doctorId?: number;
  queueNumber: number;
  patientName: string;
  unifiedPatientId: string;
  startTime?: string;
  appointmentTime: string;
  status: AppointmentStatus;
  doctorName: string;
}

export interface FollowUpDto {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  visitId: string;
  recommendedDate: string;
  reason: string;
  status: string;
}

