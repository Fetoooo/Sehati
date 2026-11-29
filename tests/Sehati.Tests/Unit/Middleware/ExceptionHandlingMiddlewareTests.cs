using System.Net;
using System.Text.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;
using Sehati.API.Middleware;
using Sehati.Application.Common.Exceptions;

namespace Sehati.Tests.Unit.Middleware;

public class ExceptionHandlingMiddlewareTests
{
    private sealed class FakeHostEnvironment(string environmentName) : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = environmentName;
        public string ApplicationName { get; set; } = "Sehati.API";
        public string ContentRootPath { get; set; } = string.Empty;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }

    private static async Task<(int StatusCode, JsonElement Body)> InvokeWithExceptionAsync(Exception ex, string envName = "Production")
    {
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();
        var middleware = new ExceptionHandlingMiddleware(
            _ => Task.FromException(ex),
            NullLogger<ExceptionHandlingMiddleware>.Instance,
            new FakeHostEnvironment(envName));

        await middleware.InvokeAsync(context);

        context.Response.Body.Position = 0;
        var json = await JsonSerializer.DeserializeAsync<JsonElement>(context.Response.Body);
        return (context.Response.StatusCode, json);
    }

    [Fact]
    public async Task InvokeAsync_ValidationException_Returns400WithErrors()
    {
        var ex = new ValidationException(new Dictionary<string, string[]>
        {
            ["email"] = ["Email is required"]
        });

        var (statusCode, body) = await InvokeWithExceptionAsync(ex);

        statusCode.Should().Be((int)HttpStatusCode.BadRequest);
        body.GetProperty("statusCode").GetInt32().Should().Be(400);
        body.GetProperty("errors").GetProperty("email")[0].GetString().Should().Be("Email is required");
    }

    [Fact]
    public async Task InvokeAsync_UnauthorizedException_Returns401()
    {
        var (statusCode, body) = await InvokeWithExceptionAsync(new UnauthorizedException("Invalid credentials"));

        statusCode.Should().Be((int)HttpStatusCode.Unauthorized);
        body.GetProperty("message").GetString().Should().Be("Invalid credentials");
    }

    [Fact]
    public async Task InvokeAsync_ConflictException_Returns409()
    {
        var (statusCode, body) = await InvokeWithExceptionAsync(new ConflictException("Already exists"));

        statusCode.Should().Be((int)HttpStatusCode.Conflict);
        body.GetProperty("message").GetString().Should().Be("Already exists");
    }

    [Fact]
    public async Task InvokeAsync_NotFoundException_Returns404()
    {
        var (statusCode, body) = await InvokeWithExceptionAsync(new NotFoundException("Patient", 42));

        statusCode.Should().Be((int)HttpStatusCode.NotFound);
        body.GetProperty("message").GetString().Should().Contain("Patient");
    }

    [Fact]
    public async Task InvokeAsync_UnhandledExceptionInProduction_HidesExceptionDetails()
    {
        var (statusCode, body) = await InvokeWithExceptionAsync(new InvalidOperationException("Sensitive internal error"), "Production");

        statusCode.Should().Be((int)HttpStatusCode.InternalServerError);
        body.TryGetProperty("details", out _).Should().BeFalse();
    }

    [Fact]
    public async Task InvokeAsync_UnhandledExceptionInDevelopment_IncludesDetails()
    {
        var (statusCode, body) = await InvokeWithExceptionAsync(new InvalidOperationException("Dev diagnostic detail"), "Development");

        statusCode.Should().Be((int)HttpStatusCode.InternalServerError);
        body.GetProperty("details").GetString().Should().Be("Dev diagnostic detail");
    }
}
