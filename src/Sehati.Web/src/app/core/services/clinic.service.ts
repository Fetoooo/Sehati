import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { ClinicDto, DoctorDto, ReceptionistDto } from '../models/clinic.models';
import { PaginatedResult } from '../models/patient.models';

@Injectable({
  providedIn: 'root'
})
export class ClinicService {
  private http = inject(HttpClient);

  // Clinics
  getClinics(pageNumber = 1, pageSize = 20, searchTerm = ''): Observable<PaginatedResult<ClinicDto>> {
    let params = new HttpParams()
      .set('page', pageNumber.toString())
      .set('pageSize', pageSize.toString());
    if (searchTerm) params = params.set('searchTerm', searchTerm);

    return this.http.get<PaginatedResult<ClinicApiDto>>('/api/v1/clinics', { params }).pipe(map((response) => ({
      ...response,
      items: response.items.map((clinic) => ({
        id: String(clinic.clinicId),
        name: clinic.clinicName,
        address: clinic.address,
        city: clinic.address,
        phoneNumber: clinic.phone,
        email: clinic.email,
        isActive: clinic.status === 2,
        doctorsCount: clinic.doctorsCount,
        receptionistsCount: clinic.receptionistsCount
      }))
    })));
  }

  getClinicById(id: string): Observable<ClinicDto> {
    return this.http.get<ClinicDto>(`/api/v1/clinics/${id}`);
  }

  // Doctors
  getDoctors(specialty?: string, searchTerm?: string): Observable<DoctorDto[]> {
    let params = new HttpParams().set('page', '1').set('pageSize', '100');
    if (specialty) params = params.set('specialty', specialty);
    if (searchTerm) params = params.set('specialty', searchTerm);

    return this.http.get<PaginatedResult<DoctorApiDto>>('/api/v1/doctors', { params }).pipe(map((response) => response.items.map((doctor) => ({
      id: String(doctor.doctorId),
      userId: String(doctor.userId),
      fullName: doctor.fullName,
      email: doctor.email,
      phoneNumber: doctor.phone,
      specialty: doctor.specialty,
      licenseNumber: doctor.licenseNumber,
      affiliatedClinicsCount: doctor.affiliatedClinicsCount
    }))));
  }

  getDoctorById(id: string): Observable<DoctorDto> {
    return this.http.get<DoctorDto>(`/api/v1/doctors/${id}`);
  }
}

interface ClinicApiDto {
  clinicId: number;
  clinicName: string;
  address: string;
  phone: string;
  email: string;
  status: number;
  doctorsCount: number;
  receptionistsCount: number;
}

interface DoctorApiDto {
  doctorId: number;
  userId: number;
  fullName: string;
  email: string;
  phone: string;
  specialty: string;
  licenseNumber: string;
  affiliatedClinicsCount: number;
}

