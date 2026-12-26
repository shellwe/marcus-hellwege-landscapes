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
        if (await _context.Categories.AnyAsync(c => c.Slug == request.Slug))
        {
            return Conflict("Another category already uses that title.");
        }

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

    /// <summary>
    /// Applies a whole new ordering in one transaction. Send every row in the
    /// collection, not just the ones that moved - the client already knows the
    /// final order, and sending all of it makes the result independent of
    /// whatever the server currently holds.
    /// </summary>
    [Authorize]
    [HttpPut("reorder")]
    public async Task<IActionResult> ReorderCategories(List<ReorderItem> items)
    {
        if (items.Count == 0)
        {
            return BadRequest("No items supplied.");
        }

        var ids = items.Select(i => i.Id).ToList();
        if (ids.Distinct().Count() != ids.Count)
        {
            return BadRequest("The same id appeared more than once.");
        }

        var rows = await _context.Categories
            .Where(r => ids.Contains(r.Id))
            .ToListAsync();

        // Fail the whole batch rather than reordering a subset: a partial
        // apply would leave the collection in an order the client never asked
        // for and cannot predict.
        if (rows.Count != ids.Count)
        {
            return NotFound("One or more categories no longer exist.");
        }

        var newOrder = items.ToDictionary(i => i.Id, i => i.SortOrder);
        foreach (var row in rows)
        {
            row.SortOrder = newOrder[row.Id];
        }

        await _context.SaveChangesAsync();
        return NoContent();
    }

    [Authorize]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateCategory(int id, UpdateCategoryRequest request)
    {
        var categoryToUpdate = await _context.Categories.FindAsync(id);
        if (categoryToUpdate == null)
            return NotFound();

        if (await _context.Categories.AnyAsync(c => c.Id != id && c.Slug == request.Slug))
        {
            return Conflict("Another category already uses that title.");
        }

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
