using FluentAssertions;
using Microsoft.Extensions.Configuration;
using Sehati.API.Middleware;

namespace Sehati.Tests.Unit.Middleware;

public class JwtSecretValidationHostedServiceTests
{
    [Fact]
    public void GetRequiredSecret_WithValidSecret_ReturnsSecret()
    {
        var secret = "SehatiValidSecretKeyWithAtLeast32Bytes!";
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["JwtSettings:Secret"] = secret
            })
            .Build();

        var result = JwtSecretValidationHostedService.GetRequiredSecret(config);

        result.Should().Be(secret);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("too-short-secret-under-32-bytes")]
    public void GetRequiredSecret_WithMissingOrShortSecret_ThrowsInvalidOperationException(string? secret)
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["JwtSettings:Secret"] = secret
            })
            .Build();

        Action act = () => JwtSecretValidationHostedService.GetRequiredSecret(config);

        act.Should().Throw<InvalidOperationException>()
            .WithMessage("*at least 32 bytes*");
    }

    [Fact]
    public async Task StartAsync_WithValidSecret_CompletesSuccessfully()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["JwtSettings:Secret"] = "SehatiValidSecretKeyWithAtLeast32Bytes!"
            })
            .Build();

        var service = new JwtSecretValidationHostedService(config);

        await service.StartAsync(CancellationToken.None);
        await service.StopAsync(CancellationToken.None);
    }

    [Fact]
    public async Task StartAsync_WithInvalidSecret_ThrowsInvalidOperationException()
    {
        var config = new ConfigurationBuilder().Build();
        var service = new JwtSecretValidationHostedService(config);

        Func<Task> act = () => service.StartAsync(CancellationToken.None);

        await act.Should().ThrowAsync<InvalidOperationException>();
    }
}
