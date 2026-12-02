@description('Short, globally unique lowercase alphanumeric prefix used in Azure SQL resource names.')
@minLength(3)
@maxLength(12)
param namePrefix string

@description('Azure region for the Azure SQL server and database.')
param location string = resourceGroup().location

@description('Name of the application database.')
param databaseName string = 'SehatiDb'

@description('SQL administrator login name. Do not use generic names like sa or admin.')
@minLength(4)
param administratorLogin string

@description('SQL administrator password.')
@secure()
@minLength(12)
param administratorPassword string

@description('Azure SQL SKU name (for example S0, S1, or GP_S_Gen5_1).')
param skuName string = 'S0'

@description('Azure SQL service tier matching the selected SKU.')
param skuTier string = 'Standard'

@description('Maximum database size in bytes (defaults to 2 GB).')
param maxSizeBytes int = 2147483648

@description('Short-term automated backup retention in days (7-35).')
@minValue(7)
@maxValue(35)
param backupRetentionDays int = 7

@description('Controls public network access to the Azure SQL logical server. Use Disabled when private endpoints are configured.')
@allowed([
  'Enabled'
  'Disabled'
])
param publicNetworkAccess string = 'Disabled'

@description('Optional single client IPv4 address allowed temporarily to run the migration script when publicNetworkAccess is Enabled.')
param operatorIpAddress string = ''

var sqlServerName = '${namePrefix}-sql'

resource sqlServer 'Microsoft.Sql/servers@2023-08-01-preview' = {
  name: sqlServerName
  location: location
  properties: {
    administratorLogin: administratorLogin
    administratorLoginPassword: administratorPassword
    version: '12.0'
    minimalTlsVersion: '1.2'
    publicNetworkAccess: publicNetworkAccess
  }
}

resource sqlDatabase 'Microsoft.Sql/servers/databases@2023-08-01-preview' = {
  parent: sqlServer
  name: databaseName
  location: location
  sku: {
    name: skuName
    tier: skuTier
  }
  properties: {
    collation: 'SQL_Latin1_General_CP1_CI_AS'
    maxSizeBytes: maxSizeBytes
    zoneRedundant: false
    requestedBackupStorageRedundancy: 'Local'
  }
}

resource backupShortTermRetention 'Microsoft.Sql/servers/databases/backupShortTermRetentionPolicies@2023-08-01-preview' = {
  parent: sqlDatabase
  name: 'default'
  properties: {
    retentionDays: backupRetentionDays
  }
}

resource operatorFirewallRule 'Microsoft.Sql/servers/firewallRules@2023-08-01-preview' = if (publicNetworkAccess == 'Enabled' && !empty(operatorIpAddress)) {
  parent: sqlServer
  name: 'OperatorMigrationIp'
  properties: {
    startIpAddress: operatorIpAddress
    endIpAddress: operatorIpAddress
  }
}

output sqlServerName string = sqlServer.name
output sqlServerFqdn string = sqlServer.properties.fullyQualifiedDomainName
output databaseName string = sqlDatabase.name
