<#
.SYNOPSIS
Applies the idempotent Sehati EF Core SQL migration script and verifies database readiness.

.DESCRIPTION
Runs infra/sql/sehati-migrations.sql and infra/sql/verify-database.sql via sqlcmd.
Optionally creates and verifies a pre-migration backup on on-premises/local SQL Server instances.
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$Server,

    [Parameter(Mandatory = $true)]
    [string]$Database,

    [switch]$UseIntegratedSecurity,

    [string]$Username,

    [string]$Password,

    [string]$BackupPath,

    [switch]$TrustServerCertificate
)

$ErrorActionPreference = 'Stop'

if (-not (Get-Command sqlcmd -ErrorAction SilentlyContinue)) {
    throw 'sqlcmd is required on PATH to run database deployment.'
}

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$migrationScript = Join-Path $scriptDir 'sehati-migrations.sql'
$verifyScript = Join-Path $scriptDir 'verify-database.sql'

if (-not (Test-Path $migrationScript)) {
    throw "Migration script not found: $migrationScript"
}
if (-not (Test-Path $verifyScript)) {
    throw "Verification script not found: $verifyScript"
}

$authArgs = @()
if ($UseIntegratedSecurity) {
    $authArgs += '-E'
}
else {
    if ([string]::IsNullOrWhiteSpace($Username) -or [string]::IsNullOrWhiteSpace($Password)) {
        throw 'Provide -UseIntegratedSecurity or both -Username and -Password.'
    }
    $authArgs += @('-U', $Username, '-P', $Password)
}

$tlsArgs = @()
if ($TrustServerCertificate) {
    $tlsArgs += '-C'
}

if (-not [string]::IsNullOrWhiteSpace($BackupPath)) {
    Write-Host "Creating and verifying backup at '$BackupPath'..."
    $escapedDb = $Database.Replace(']', ']]')
    $escapedPath = $BackupPath.Replace("'", "''")
    $backupSql = "BACKUP DATABASE [$escapedDb] TO DISK = N'$escapedPath' WITH INIT, CHECKSUM; RESTORE VERIFYONLY FROM DISK = N'$escapedPath' WITH CHECKSUM;"
    & sqlcmd -S $Server @authArgs @tlsArgs -b -Q $backupSql
    if ($LASTEXITCODE -ne 0) {
        throw "Database backup or verification failed with exit code $LASTEXITCODE."
    }
}

Write-Host "Applying idempotent migrations to [$Database] on '$Server'..."
& sqlcmd -S $Server -d $Database @authArgs @tlsArgs -b -i $migrationScript
if ($LASTEXITCODE -ne 0) {
    throw "Migration script failed with exit code $LASTEXITCODE."
}

Write-Host "Verifying schema, migration history, and seeded roles on [$Database]..."
& sqlcmd -S $Server -d $Database @authArgs @tlsArgs -b -i $verifyScript
if ($LASTEXITCODE -ne 0) {
    throw "Database verification failed with exit code $LASTEXITCODE."
}

Write-Host "Database [$Database] on '$Server' migrated and verified successfully."
