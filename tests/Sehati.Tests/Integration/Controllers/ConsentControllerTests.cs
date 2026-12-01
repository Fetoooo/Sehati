using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using FluentAssertions;
using Sehati.Application.DTOs.Auth;
using Sehati.Application.DTOs.Consent;
using Sehati.Application.DTOs.Doctors;
using Sehati.Application.DTOs.Patients;
using Sehati.Domain.Enums;
using Sehati.Tests.Common;

namespace Sehati.Tests.Integration.Controllers;

public class ConsentControllerTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public ConsentControllerTests(CustomWebApplicationFactory factory)
    {
        factory.EnsureDatabaseSeeded();
        _client = factory.CreateClient();
    }

    private async Task<string> GetUserTokenAsync(string roleName)
    {
        return (await RegisterUserAsync(roleName)).AccessToken;
    }

    private async Task<TokenResponseDto> RegisterUserAsync(string roleName)
    {
        var registerDto = new RegisterDto
        {
            Email = $"{roleName.ToLower()}_{Guid.NewGuid():N}@sehati.com",
            Password = TestAuthHelper.DefaultTestPassword,
            Phone = "+2010" + Random.Shared.Next(10000000, 99999999),
            FullName = $"{roleName} User",
            RoleName = roleName,
            Specialty = roleName == "Doctor" ? "General Practice" : null,
            LicenseNumber = roleName == "Doctor" ? "LIC-" + Random.Shared.Next(1000, 9999) : null
        };

        var response = await _client.PostAsJsonAsync("/api/v1/auth/register", registerDto);
        response.EnsureSuccessStatusCode();

        return (await response.Content.ReadFromJsonAsync<TokenResponseDto>(JsonOptions))!;
    }

    private async Task<(string Token, PatientDto Patient)> RegisterPatientAsync()
    {
        var tokens = await RegisterUserAsync("Patient");
        var request = CreateAuthorizedRequest(
            HttpMethod.Get,
            $"/api/v1/patients/unified/{tokens.User.UnifiedPatientId}",
            tokens.AccessToken);
        var response = await _client.SendAsync(request);
        response.EnsureSuccessStatusCode();
        var patient = await response.Content.ReadFromJsonAsync<PatientDto>(JsonOptions);
        return (tokens.AccessToken, patient!);
    }

    private static HttpRequestMessage CreateAuthorizedRequest(HttpMethod method, string url, string token, object? body = null)
    {
        var request = new HttpRequestMessage(method, url);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (body != null)
        {
            request.Content = JsonContent.Create(body);
        }
        return request;
    }

    [Fact]
    public async Task GrantAccess_And_CheckAccess_WorksEndToEnd()
    {
        // Arrange
        var adminToken = await GetUserTokenAsync("ClinicAdmin");
        var (patientToken, patient) = await RegisterPatientAsync();
        var uniqueSuffix = Guid.NewGuid().ToString("N")[..8];

        var docDto = new CreateDoctorDto
        {
            FullName = $"Dr. Consent {uniqueSuffix}",
            Specialty = "Cardiology",
            LicenseNumber = $"LIC-C-{uniqueSuffix}",
            Phone = "+2010" + Random.Shared.Next(10000000, 99999999),
            Email = $"dr.consent_{uniqueSuffix}@sehati.com",
            Password = TestAuthHelper.CreateValidPassword()
        };
        var docRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/doctors", adminToken, docDto));
        var doctor = await docRes.Content.ReadFromJsonAsync<DoctorDto>(JsonOptions);

        // Act 1: Grant Access
        var grantDto = new GrantAccessPermissionDto
        {
            DoctorId = doctor!.DoctorId,
            AccessType = AccessType.ViewAndAddRecords,
            ExpiresAt = DateTime.UtcNow.AddDays(30)
        };
        var grantReq = CreateAuthorizedRequest(HttpMethod.Post, $"/api/v1/consent/patient/{patient!.PatientId}", patientToken, grantDto);
        var grantRes = await _client.SendAsync(grantReq);

        // Assert 1
        grantRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var granted = await grantRes.Content.ReadFromJsonAsync<AccessPermissionDto>(JsonOptions);
        granted.Should().NotBeNull();
        granted!.Status.Should().Be(AccessPermissionStatus.Active);

        // Act 2: Check Access
        var checkDto = new CheckAccessDto
        {
            PatientId = patient.PatientId,
            DoctorId = doctor.DoctorId
        };
        var checkReq = CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/consent/check", patientToken, checkDto);
        var checkRes = await _client.SendAsync(checkReq);

        // Assert 2
        checkRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var checkResult = await checkRes.Content.ReadFromJsonAsync<AccessCheckResultDto>(JsonOptions);
        checkResult.Should().NotBeNull();
        checkResult!.HasAccess.Should().BeTrue();
    }

    [Fact]
    public async Task GrantAndRevokeAccess_PersistsWhenPermissionsAreReloaded()
    {
        var adminToken = await GetUserTokenAsync("ClinicAdmin");
        var (patientToken, patient) = await RegisterPatientAsync();
        var suffix = Guid.NewGuid().ToString("N")[..8];
        var doctorResponse = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/doctors", adminToken,
            new CreateDoctorDto
            {
                FullName = $"Dr. Consent Persistence {suffix}",
                Specialty = "Cardiology",
                LicenseNumber = $"LIC-CP-{suffix}",
                Phone = "+2010" + Random.Shared.Next(10000000, 99999999),
                Email = $"dr.consent.persistence_{suffix}@sehati.com",
                Password = TestAuthHelper.CreateValidPassword()
            }));
        doctorResponse.StatusCode.Should().Be(HttpStatusCode.Created);
        var doctor = await doctorResponse.Content.ReadFromJsonAsync<DoctorDto>(JsonOptions);
        doctor.Should().NotBeNull();

        var grantResponse = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post,
            $"/api/v1/consent/patient/{patient.PatientId}", patientToken,
            new GrantAccessPermissionDto
            {
                DoctorId = doctor!.DoctorId,
                AccessType = AccessType.ViewAndAddRecords,
                ExpiresAt = DateTime.UtcNow.AddDays(7)
            }));
        grantResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        var granted = await grantResponse.Content.ReadFromJsonAsync<AccessPermissionDto>(JsonOptions);
        granted.Should().NotBeNull();

        var permissionsAfterGrant = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Get,
            $"/api/v1/consent/patient/{patient.PatientId}", patientToken));
        permissionsAfterGrant.StatusCode.Should().Be(HttpStatusCode.OK);
        var persistedGrant = await permissionsAfterGrant.Content.ReadFromJsonAsync<List<AccessPermissionDto>>(JsonOptions);
        persistedGrant.Should().ContainSingle(permission =>
            permission.AccessPermissionId == granted!.AccessPermissionId &&
            permission.DoctorId == doctor.DoctorId &&
            permission.AccessType == AccessType.ViewAndAddRecords &&
            permission.Status == AccessPermissionStatus.Active);

        var revokeResponse = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post,
            $"/api/v1/consent/patient/{patient.PatientId}/revoke/{granted!.AccessPermissionId}", patientToken));
        revokeResponse.StatusCode.Should().Be(HttpStatusCode.NoContent);

        var permissionsAfterRevoke = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Get,
            $"/api/v1/consent/patient/{patient.PatientId}", patientToken));
        permissionsAfterRevoke.StatusCode.Should().Be(HttpStatusCode.OK);
        var persistedRevocation = await permissionsAfterRevoke.Content.ReadFromJsonAsync<List<AccessPermissionDto>>(JsonOptions);
        persistedRevocation.Should().ContainSingle(permission =>
            permission.AccessPermissionId == granted.AccessPermissionId &&
            permission.Status == AccessPermissionStatus.Revoked);

        var checkResponse = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/consent/check", patientToken,
            new CheckAccessDto { PatientId = patient.PatientId, DoctorId = doctor.DoctorId }));
        checkResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        var checkAfterRevoke = await checkResponse.Content.ReadFromJsonAsync<AccessCheckResultDto>(JsonOptions);
        checkAfterRevoke!.HasAccess.Should().BeFalse();
    }

    [Fact]
    public async Task Patient_CanReadOwnPermissions_ButCannotReadAnotherPatientsPermissions()
    {
        var (ownerToken, owner) = await RegisterPatientAsync();
        var (_, anotherPatient) = await RegisterPatientAsync();

        var ownResponse = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Get, $"/api/v1/consent/patient/{owner.PatientId}", ownerToken));
        var otherResponse = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Get, $"/api/v1/consent/patient/{anotherPatient.PatientId}", ownerToken));

        ownResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        otherResponse.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Patient_CannotGrantOrRevokeAnotherPatientsPermission()
    {
        var (ownerToken, owner) = await RegisterPatientAsync();
        var (anotherPatientToken, anotherPatient) = await RegisterPatientAsync();
        var adminToken = await GetUserTokenAsync("ClinicAdmin");
        var suffix = Guid.NewGuid().ToString("N")[..8];
        var doctorResponse = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/doctors", adminToken,
            new CreateDoctorDto
            {
                FullName = $"Dr. Consent {suffix}",
                Specialty = "Cardiology",
                LicenseNumber = $"LIC-C-{suffix}",
                Phone = "+2010" + Random.Shared.Next(10000000, 99999999),
                Email = $"dr.consent_{suffix}@sehati.com",
                Password = TestAuthHelper.CreateValidPassword()
            }));
        var doctor = await doctorResponse.Content.ReadFromJsonAsync<DoctorDto>(JsonOptions);
        doctor.Should().NotBeNull();

        var grantDto = new GrantAccessPermissionDto
        {
            DoctorId = doctor!.DoctorId,
            AccessType = AccessType.ViewOnly,
            ExpiresAt = DateTime.UtcNow.AddDays(30)
        };
        var ownerGrant = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post,
            $"/api/v1/consent/patient/{anotherPatient.PatientId}", anotherPatientToken, grantDto));
        var grantAsOtherPatient = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post,
            $"/api/v1/consent/patient/{anotherPatient.PatientId}", ownerToken, grantDto));
        ownerGrant.StatusCode.Should().Be(HttpStatusCode.OK);
        grantAsOtherPatient.StatusCode.Should().Be(HttpStatusCode.NotFound);

        var permission = await ownerGrant.Content.ReadFromJsonAsync<AccessPermissionDto>(JsonOptions);
        var revokeAsOtherPatient = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post,
            $"/api/v1/consent/patient/{anotherPatient.PatientId}/revoke/{permission!.AccessPermissionId}", ownerToken));
        var ownerPermissions = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Get,
            $"/api/v1/consent/patient/{anotherPatient.PatientId}", anotherPatientToken));
        var permissions = await ownerPermissions.Content.ReadFromJsonAsync<List<AccessPermissionDto>>(JsonOptions);

        revokeAsOtherPatient.StatusCode.Should().Be(HttpStatusCode.NotFound);
        permissions.Should().ContainSingle(p => p.AccessPermissionId == permission.AccessPermissionId && p.Status == AccessPermissionStatus.Active);
        owner.PatientId.Should().NotBe(anotherPatient.PatientId);
    }
}

