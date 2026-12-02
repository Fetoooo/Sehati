using './sql.bicep'

param namePrefix = 'replace123'
param databaseName = 'SehatiDb'
param administratorLogin = 'sehati_sqladmin'
param administratorPassword = readEnvironmentVariable('SEHATI_SQL_ADMIN_PASSWORD')
param publicNetworkAccess = 'Disabled'
param operatorIpAddress = ''
