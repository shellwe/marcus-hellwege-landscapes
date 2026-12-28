namespace Landscaper.Api.Models;

/// <summary>
/// Owner-editable text and contact details for the public site. There is only
/// ever one row, created by the migration.
/// </summary>
public class SiteSettings
{
    public const int SingletonId = 1;

    public int Id { get; set; } = SingletonId;

    public required string HeroHeadline { get; set; }
    public string HeroText { get; set; } = string.Empty;
    /// <summary>Null means "use the first featured photo".</summary>
    public int? HeroPhotoId { get; set; }

    public string AboutText { get; set; } = string.Empty;
    /// <summary>File name in R2. Null means "use the photo built into the site".</summary>
    public string? PortraitKey { get; set; }

    public required string Phone { get; set; }
    public string Email { get; set; } = string.Empty;
    public string Hours { get; set; } = string.Empty;
    public string Street { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string State { get; set; } = string.Empty;
    public string Zip { get; set; } = string.Empty;
}
