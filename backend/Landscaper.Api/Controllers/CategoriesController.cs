using Landscaper.Api.Data;
using Landscaper.Api.Dtos;
using Landscaper.Api.Models;
using Landscaper.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Landscaper.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CategoriesController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly R2StorageService _r2StorageService;

    public CategoriesController(AppDbContext context, R2StorageService r2StorageService)
    {
        _context = context;
        _r2StorageService = r2StorageService;
    }

    [Authorize]
    [HttpGet("all")]
    public async Task<ActionResult<IEnumerable<CategoryDto>>> GetAllCategories()
    {
        var categories = await _context.Categories
            .OrderBy(c => c.SortOrder)
            .Select(c => new CategoryDto(c.Id, c.Title, c.Slug, c.ParagraphText, c.SortOrder, c.IsVisible))
            .ToListAsync();
        return Ok(categories);
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<CategoryDto>>> GetVisibleCategories()
    {
        var categories = await _context.Categories
            .OrderBy(c => c.SortOrder)
            .Where(c => c.IsVisible)
            .Select(c => new CategoryDto(c.Id, c.Title, c.Slug, c.ParagraphText, c.SortOrder, c.IsVisible))
            .ToListAsync();
        return Ok(categories);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<CategoryDto>> GetCategory(int id)
    {
        var category = await _context.Categories.FindAsync(id);

        if (category == null)
        {
            return NotFound();
        }

        var categoryDto = new CategoryDto(category.Id, category.Title, category.Slug, category.ParagraphText, category.SortOrder, category.IsVisible);
        return Ok(categoryDto);
    }

    [HttpGet("slug/{slug}")]
    public async Task<ActionResult<CategoryDto>> GetCategoryBySlug(string slug)
    {
        var category = await _context.Categories
            .Where(c => c.Slug == slug && c.IsVisible)
            .Select(c => new CategoryDto(c.Id, c.Title, c.Slug, c.ParagraphText, c.SortOrder, c.IsVisible))
            .FirstOrDefaultAsync();

        if (category == null)
            return NotFound();

        return Ok(category);
    }

    [Authorize]
    [HttpPost]
    public async Task<ActionResult<CategoryDto>> CreateCategory(CreateCategoryRequest request)
    {
        var category = new Category
        {
            Title = request.Title,
            Slug = request.Slug,
            ParagraphText = request.ParagraphText,
            SortOrder = request.SortOrder,
            IsVisible = false,
        };

        _context.Categories.Add(category);
        await _context.SaveChangesAsync();

        var categoryDto = new CategoryDto(category.Id, category.Title, category.Slug, category.ParagraphText, category.SortOrder, category.IsVisible);
        return CreatedAtAction(nameof(GetCategory), new { category.Id }, categoryDto);
    }

    [Authorize]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateCategory(int id, UpdateCategoryRequest request)
    {
        var categoryToUpdate = await _context.Categories.FindAsync(id);
        if (categoryToUpdate == null)
            return NotFound();

        categoryToUpdate.Title = request.Title;
        categoryToUpdate.Slug = request.Slug;
        categoryToUpdate.ParagraphText = request.ParagraphText;
        categoryToUpdate.SortOrder = request.SortOrder;
        categoryToUpdate.IsVisible = request.IsVisible;

        await _context.SaveChangesAsync();
        return NoContent();
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteCategory(int id)
    {
        var photosToDelete = await _context.Photos.Where(p => p.CategoryId == id).ToArrayAsync();
        var categoryToDelete = await _context.Categories.FindAsync(id);
        if (categoryToDelete == null)
            return NotFound();

        foreach (var photo in photosToDelete)
        {
            var fullKey = $"{photo.StorageBaseName}-full.webp";
            var thumbKey = $"{photo.StorageBaseName}-thumb.webp";

            await _r2StorageService.DeleteAsync(fullKey);
            await _r2StorageService.DeleteAsync(thumbKey);
        }

        _context.Categories.Remove(categoryToDelete);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
