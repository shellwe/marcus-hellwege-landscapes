using Landscaper.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Landscaper.Api.Controllers;

public record LoginRequest(string Password);
public record LoginResponse(string Token);

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IConfiguration _configuration;
    private readonly TokenService _tokenService;

    public AuthController(IConfiguration configuration, TokenService tokenService)
    {
        _configuration = configuration;
        _tokenService = tokenService;
    }

    [EnableRateLimiting("login")]
    [HttpPost("login")]
    public ActionResult<LoginResponse> Login(LoginRequest request)
    {
        var storedHash = _configuration["Admin:PasswordHash"];
        if (storedHash is null || !BCrypt.Net.BCrypt.Verify(request.Password, storedHash))
        {
            return Unauthorized();
        }

        return Ok(new LoginResponse(_tokenService.CreateToken()));
    }
}