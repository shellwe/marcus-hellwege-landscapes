using System.ComponentModel.DataAnnotations;

namespace Landscaper.Api.Dtos;

/// <summary>
/// Replaces the text settings. Only the headline and phone are required; the
/// public site leaves out anything else that is blank. The portrait is left out
/// because it has its own endpoints, so saving text can never undo it.
/// </summary>
public record UpdateSiteSettingsRequest(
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

public record SiteSettingsDto(
    string HeroHeadline,
    string HeroText,
    int? HeroPhotoId,
    string AboutText,
    string? PortraitUrl,
    string Phone,
    string Email,
    string Hours,
    string Street,
    string City,
    string State,
    string Zip);

public record PortraitDto(string PortraitUrl);

/// <summary>
/// The part of the photo to keep, as percentages of its size once upright.
/// </summary>
public record CropArea(double X, double Y, double Width, double Height)
{
    // Allows for rounding in the browser's sums.
    private const double Tolerance = 0.01;

    // Written so that NaN fails every comparison and counts as invalid.
    public bool IsValid =>
        X >= -Tolerance && Y >= -Tolerance && Width > 0 && Height > 0 &&
        X + Width <= 100 + Tolerance && Y + Height <= 100 + Tolerance;
}
