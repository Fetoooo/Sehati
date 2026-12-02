import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import {
  AccessPermissionDto,
  AccessPermissionApiDto,
  GrantAccessPermissionRequest,
  DiagnosisApiDto,
  AuditLogDto,
  CreatePrescriptionDto,
  CreateVisitDto,
  NotificationDto,
  PrescriptionApiDto,
  PrescriptionDto,
  VisitApiDto,
  VisitDetailApiDto,
  VisitDto
} from '../models/clinical.models';
import { PaginatedResult } from '../models/patient.models';

@Injectable({
  providedIn: 'root'
})
export class ClinicalService {
  private http = inject(HttpClient);

  // Visits
  getVisits(patientId?: string, doctorId?: string): Observable<VisitDto[]> {
    let params = new HttpParams().set('page', '1').set('pageSize', '100');
    if (patientId) params = params.set('patientId', patientId);
    if (doctorId) params = params.set('doctorId', doctorId);

    return this.http.get<PaginatedResult<VisitApiDto>>('/api/v1/visits', { params })
      .pipe(map((response) => response.items.map((visit) => this.toVisit(visit))));
  }

  getVisitById(id: string): Observable<VisitDto> {
    return this.http.get<VisitDetailApiDto>(`/api/v1/visits/${id}`).pipe(map((visit) => ({
      ...this.toVisit(visit),
      diagnoses: visit.diagnoses.map((diagnosis) => ({
        id: String(diagnosis.diagnosisId),
        code: null,
        description: diagnosis.diagnosisName,
        type: 'Primary',
        notes: diagnosis.description
      })),
      treatments: visit.treatments.map((treatment) => ({
        id: String(treatment.treatmentId),
        description: treatment.treatmentDescription,
        startDate: treatment.startDate,
        endDate: treatment.endDate,
        instructions: treatment.instructions
      }))
    })));
  }

  createVisit(dto: CreateVisitDto): Observable<VisitDto> {
    return this.http.post<VisitApiDto>('/api/v1/visits', dto).pipe(map((visit) => this.toVisit(visit)));
  }

  addVisitDiagnosis(visitId: string, dto: { diagnosisName: string; description?: string | null }): Observable<DiagnosisApiDto> {
    return this.http.post<DiagnosisApiDto>(`/api/v1/visits/${visitId}/diagnoses`, dto);
  }

  // Prescriptions
  getPrescriptions(patientId?: string, doctorId?: string): Observable<PrescriptionDto[]> {
    let params = new HttpParams().set('page', '1').set('pageSize', '100');
    if (patientId) params = params.set('patientId', patientId);
    if (doctorId) params = params.set('doctorId', doctorId);

    return this.http.get<PaginatedResult<PrescriptionApiDto>>('/api/v1/prescriptions', { params })
      .pipe(map((response) => response.items.map((prescription) => this.toPrescription(prescription))));
  }

  getPrescriptionById(id: string): Observable<PrescriptionDto> {
    return this.http.get<PrescriptionApiDto>(`/api/v1/prescriptions/${id}`)
      .pipe(map((prescription) => this.toPrescription(prescription)));
  }

  createPrescription(dto: CreatePrescriptionDto): Observable<PrescriptionDto> {
    return this.http.post<PrescriptionApiDto>('/api/v1/prescriptions', dto)
      .pipe(map((prescription) => this.toPrescription(prescription)));
  }

  // Dynamic Consent Engine
  getConsentPermissions(patientId: string): Observable<AccessPermissionDto[]> {
    return this.http.get<AccessPermissionApiDto[]>(`/api/v1/consent/patient/${patientId}`).pipe(
      map((permissions) => permissions.map((permission) => ({
        id: String(permission.accessPermissionId),
        patientId: String(permission.patientId),
        patientName: permission.patientName,
        doctorId: permission.doctorId == null ? null : String(permission.doctorId),
        doctorName: permission.doctorName,
        clinicId: permission.clinicId == null ? null : String(permission.clinicId),
        clinicName: permission.clinicName,
        scope: permission.accessType === 2 ? 'ViewAndAddRecords' : 'ViewOnly',
        grantedAt: permission.grantedAt,
        expiresAt: permission.expiresAt,
        isRevoked: permission.status === 3,
        isActive: permission.status === 1 && (!permission.expiresAt || new Date(permission.expiresAt).getTime() > Date.now())
      }))));
  }

  grantConsent(patientId: string, dto: GrantAccessPermissionRequest): Observable<AccessPermissionDto> {
    return this.http.post<AccessPermissionApiDto>(`/api/v1/consent/patient/${patientId}`, dto).pipe(
      map((permission) => ({
        id: String(permission.accessPermissionId),
        patientId: String(permission.patientId),
        patientName: permission.patientName,
        doctorId: permission.doctorId == null ? null : String(permission.doctorId),
        doctorName: permission.doctorName,
        clinicId: permission.clinicId == null ? null : String(permission.clinicId),
        clinicName: permission.clinicName,
        scope: permission.accessType === 2 ? 'ViewAndAddRecords' : 'ViewOnly',
        grantedAt: permission.grantedAt,
        expiresAt: permission.expiresAt,
        isRevoked: permission.status === 3,
        isActive: permission.status === 1 && (!permission.expiresAt || new Date(permission.expiresAt).getTime() > Date.now())
      })));
  }

  revokeConsent(patientId: string, permissionId: string): Observable<void> {
    return this.http.post<void>(`/api/v1/consent/patient/${patientId}/revoke/${permissionId}`, {});
  }

  private toVisit(visit: VisitApiDto): VisitDto {
    const statuses: VisitDto['status'][] = ['CheckedIn', 'InConsultation', 'Completed', 'Cancelled'];
    return {
      id: String(visit.visitId),
      patientId: String(visit.patientId),
      patientName: visit.patientName,
      unifiedPatientId: visit.unifiedPatientId,
      doctorId: String(visit.doctorId),
      doctorName: visit.doctorName,
      clinicId: String(visit.clinicId),
      clinicName: visit.clinicName,
      visitDateTime: visit.visitDate,
      status: statuses[visit.status - 1] ?? 'Completed',
      chiefComplaint: visit.chiefComplaint,
      notes: visit.notes,
      diagnoses: [],
      treatments: [],
      prescriptions: []
    };
  }

  private toPrescription(prescription: PrescriptionApiDto): PrescriptionDto {
    return {
      id: String(prescription.prescriptionId),
      visitId: String(prescription.visitId),
      patientId: String(prescription.patientId),
      patientName: prescription.patientName,
      doctorId: String(prescription.doctorId),
      doctorName: prescription.doctorName,
      issueDate: prescription.prescriptionDate,
      notes: prescription.notes,
      items: (prescription.items ?? []).map((item) => ({
        id: String(item.prescriptionItemId),
        medicationName: item.medicationName,
        dosage: item.dosage,
        frequency: item.frequency,
        duration: item.duration,
        instructions: item.instructions
      })),
      createdAt: prescription.prescriptionDate
    };
  }

  verifyConsent(patientId: string, doctorId?: string, clinicId?: string): Observable<{ hasActiveConsent: boolean }> {
    let params = new HttpParams();
    if (doctorId) params = params.set('doctorId', doctorId);
    if (clinicId) params = params.set('clinicId', clinicId);

    return this.http.get<{ hasActiveConsent: boolean }>(`/api/v1/consent/verify/${patientId}`, { params });
  }

  // Notifications
  getNotifications(): Observable<NotificationDto[]> {
    return this.http.get<NotificationDto[]>('/api/v1/notifications');
  }

  markNotificationAsRead(id: string): Observable<void> {
    return this.http.put<void>(`/api/v1/notifications/${id}/read`, {});
  }

  // Security Audit Trail
  getAuditLogs(pageNumber = 1, pageSize = 20, entityName?: string): Observable<PaginatedResult<AuditLogDto>> {
    let params = new HttpParams()
      .set('pageNumber', pageNumber.toString())
      .set('pageSize', pageSize.toString());

    if (entityName) params = params.set('entityName', entityName);

    return this.http.get<PaginatedResult<AuditLogDto>>('/api/v1/audit', { params });
  }
}

