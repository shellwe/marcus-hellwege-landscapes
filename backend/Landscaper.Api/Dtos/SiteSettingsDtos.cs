using System.ComponentModel.DataAnnotations;

namespace Landscaper.Api.Dtos;

/// <summary>
/// Used for both reading and replacing the settings. Only the headline and
/// phone are required; the public site leaves out anything else that is blank.
/// </summary>
public record SiteSettingsDto(
    [Required, StringLength(60)] string HeroHeadline,
    [StringLength(200)] string? HeroText,
    int? HeroPhotoId,
    [StringLength(3000)] string? AboutText,
    [Required, StringLength(40)] string Phone,
    [StringLength(200)] string? Email,
    [StringLength(100)] string? Hours,
    [StringLength(200)] string? Street,
    [StringLength(100)] string? City,
    [StringLength(50)] string? State,
    [StringLength(20)] string? Zip);
