using Landscaper.Api.Data;
using Landscaper.Api.Dtos;
using Landscaper.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Landscaper.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CategoriesController : ControllerBase
{
    private readonly AppDbContext _context;

    public CategoriesController(AppDbContext context)
    {
        _context = context;
    }
    
    [HttpGet]
    public async Task<ActionResult<IEnumerable<CategoryDto>>> GetAllCategories()
    {
        var categories = await _context.Categories
            .Select(c => new CategoryDto(c.Id, c.Title, c.Slug, c.ParagraphText, c.SortOrder, c.IsVisible))
            .OrderBy(c => c.Title)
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
            IsVisible = request.IsVisible,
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
        var categoryToDelete = await _context.Categories.FindAsync(id);
        
        if (categoryToDelete == null)
            return NotFound();
        
        _context.Categories.Remove(categoryToDelete);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
