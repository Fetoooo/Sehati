import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import {
  AppointmentApiDto,
  AppointmentDto,
  AppointmentStatus,
  CreateAppointmentDto,
  DailyQueueItemDto,
  FollowUpDto,
  PaginatedAppointmentsDto,
  RescheduleAppointmentDto
} from '../models/appointment.models';

@Injectable({
  providedIn: 'root'
})
export class AppointmentService {
  private http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/appointments';

  getAppointments(patientId?: number, doctorId?: string, clinicId?: string): Observable<AppointmentDto[]> {
    let params = new HttpParams();
    if (patientId) params = params.set('patientId', patientId);
    if (doctorId) params = params.set('doctorId', doctorId);
    if (clinicId) params = params.set('clinicId', clinicId);

    params = params.set('page', '1').set('pageSize', '100');
    return this.http.get<PaginatedAppointmentsDto>(this.baseUrl, { params }).pipe(
      map((response) => response.items.map((appointment) => this.toAppointment(appointment)))
    );
  }

  getAppointmentById(id: string): Observable<AppointmentDto> {
    return this.http.get<AppointmentApiDto>(`${this.baseUrl}/${id}`).pipe(map((appointment) => this.toAppointment(appointment)));
  }

  createAppointment(dto: CreateAppointmentDto): Observable<AppointmentDto> {
    return this.http.post<AppointmentApiDto>(this.baseUrl, dto).pipe(map((appointment) => this.toAppointment(appointment)));
  }

  rescheduleAppointment(id: string, dto: RescheduleAppointmentDto): Observable<AppointmentDto> {
    return this.http.put<AppointmentDto>(`${this.baseUrl}/${id}/reschedule`, dto);
  }

  updateStatus(id: string, status: AppointmentStatus): Observable<AppointmentDto> {
    const statusValue: Record<AppointmentStatus, number> = { Pending: 1, Confirmed: 2, Completed: 3, Cancelled: 4, NoShow: 5 };
    return this.http.patch<AppointmentApiDto>(`${this.baseUrl}/${id}/status`, { status: statusValue[status] })
      .pipe(map((appointment) => this.toAppointment(appointment)));
  }

  getDailyQueue(clinicId: string, date?: string): Observable<DailyQueueItemDto[]> {
    let params = new HttpParams().set('clinicId', clinicId);
    if (date) params = params.set('date', date);

    return this.http.get<DailyQueueItemDto[]>(`${this.baseUrl}/queue`, { params });
  }

  getFollowUps(patientId?: string, doctorId?: string): Observable<FollowUpDto[]> {
    let params = new HttpParams();
    if (patientId) params = params.set('patientId', patientId);
    if (doctorId) params = params.set('doctorId', doctorId);

    return this.http.get<FollowUpDto[]>(`${this.baseUrl}/follow-ups`, { params });
  }

  private toAppointment(appointment: AppointmentApiDto): AppointmentDto {
    const status: AppointmentStatus = typeof appointment.status === 'number'
      ? (['Pending', 'Confirmed', 'Completed', 'Cancelled', 'NoShow'][appointment.status - 1] as AppointmentStatus)
      : appointment.status as unknown as AppointmentStatus;
    return {
      id: String(appointment.appointmentId),
      patientId: String(appointment.patientId),
      patientName: appointment.patientName,
      unifiedPatientId: appointment.unifiedPatientId,
      doctorId: String(appointment.doctorId),
      doctorName: appointment.doctorName,
      specialty: appointment.doctorSpecialty,
      clinicId: String(appointment.clinicId),
      clinicName: appointment.clinicName,
      appointmentDateTime: `${appointment.appointmentDate}T${appointment.startTime}`,
      status,
      type: 'Consultation',
      notes: appointment.notes,
      createdAt: appointment.appointmentDate
    };
  }
}

