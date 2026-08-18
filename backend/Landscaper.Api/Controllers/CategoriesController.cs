using Landscaper.Api.Data;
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
    public async Task<ActionResult<IEnumerable<Category>>> GetAllCategories()
    {
        var categories = await _context.Categories
            .OrderBy(c => c.Title)
            .ToListAsync();
        return Ok(categories);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Category>> GetCategory(int id)
    {
        var category = await _context.Categories.FindAsync(id);
        
        if (category == null)
        {
            return NotFound();
        }
        return Ok(category);
    }
    
    [Authorize]    
    [HttpPost]
    public async Task<ActionResult<Category>> CreateCategory(Category category)
    {
        _context.Categories.Add(category);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetCategory), new { category.Id }, category);
    }
    
    [Authorize]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateCategory(int id, Category category)
    {
        var categoryToUpdate = await _context.Categories.FindAsync(id);
        if (categoryToUpdate == null)
            return NotFound();

        categoryToUpdate.Title = category.Title;
        categoryToUpdate.Slug = category.Slug;
        categoryToUpdate.ParagraphText = category.ParagraphText;
        categoryToUpdate.SortOrder = category.SortOrder;
        categoryToUpdate.IsVisible = category.IsVisible;

        await _context.SaveChangesAsync();
        return NoContent();
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<ActionResult<Category>> DeleteCategory(int id)
    {
        var categoryToDelete = await _context.Categories.FindAsync(id);
        
        if (categoryToDelete == null)
            return NotFound();
        
        _context.Categories.Remove(categoryToDelete);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
