using Landscaper.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Landscaper.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<Photo> Photos => Set<Photo>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<ContactSubmission> ContactSubmissions => Set<ContactSubmission>();
    public DbSet<SiteSettings> SiteSettings => Set<SiteSettings>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Category>().HasIndex(c => c.Slug).IsUnique();
        modelBuilder.Entity<Category>()
            .HasMany(c => c.Photos)
            .WithOne()
            .HasForeignKey(p => p.CategoryId)
            .OnDelete(DeleteBehavior.Cascade);

        // Deleting the chosen hero photo falls back to the first featured one.
        modelBuilder.Entity<SiteSettings>()
            .HasOne<Photo>()
            .WithMany()
            .HasForeignKey(s => s.HeroPhotoId)
            .OnDelete(DeleteBehavior.SetNull);

        // The single row. These are starting values only: changing them here
        // would generate a migration that overwrites the owner's edits.
        modelBuilder.Entity<SiteSettings>().HasData(new SiteSettings
        {
            Id = Models.SiteSettings.SingletonId,
            HeroHeadline = "Outdoor spaces, built to last",
            HeroText = "Patios, walls, walkways and planting, designed around your property.",
            Phone = "(555) 123-4567",
            Email = "info@example.com",
            Hours = "Mon-Fri, 8am-5pm",
            Street = "123 Example Road",
            City = "Your Town",
            State = "ST",
            Zip = "00000"
        });
    }
}