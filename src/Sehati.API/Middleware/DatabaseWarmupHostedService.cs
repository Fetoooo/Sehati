using Microsoft.EntityFrameworkCore;
using Sehati.Infrastructure.Persistence;

namespace Sehati.API.Middleware;

/// <summary>
/// Warms up EF Core model metadata and database connections in the background at startup
/// so the first auth/register request does not pay cold-start compilation latency.
/// </summary>
public sealed class DatabaseWarmupHostedService(
    IServiceScopeFactory scopeFactory,
    ILogger<DatabaseWarmupHostedService> logger) : IHostedService
{
    public Task StartAsync(CancellationToken cancellationToken)
    {
        _ = Task.Run(async () =>
        {
            try
            {
                using var scope = scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetService<SehatiDbContext>();
                if (db == null)
                {
                    return;
                }

                _ = db.Model;
                if (await db.Database.CanConnectAsync(CancellationToken.None))
                {
                    await db.Roles.AsNoTracking().AnyAsync(CancellationToken.None);
                    await db.Users.AsNoTracking().AnyAsync(CancellationToken.None);
                    await db.Patients.AsNoTracking().AnyAsync(CancellationToken.None);
                }

                logger.LogInformation("Database and EF Core model warmup completed.");
            }
            catch (Exception ex)
            {
                logger.LogDebug(ex, "Database warmup skipped or encountered a non-fatal error.");
            }
        }, CancellationToken.None);

        return Task.CompletedTask;
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
}
