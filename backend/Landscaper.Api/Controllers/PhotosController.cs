using Landscaper.Api.Data;
using Landscaper.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Landscaper.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PhotosController : ControllerBase
{
    private readonly AppDbContext _context;

    public PhotosController(AppDbContext context)
    {
        _context = context;
    }
    
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Photo>>> GetAllPhotos()
    {
        var photos = await _context.Photos
            .OrderBy(c => c.StorageBaseName)
            .ToListAsync();
        return Ok(photos);
    }

    [HttpGet("category/{categoryId:int}")]
    public async Task<ActionResult<IEnumerable<Photo>>> GetAllPhotosByCategory(int categoryId)
    {
        var photos = await _context.Photos
            .Where(p => p.CategoryId == categoryId)
            .OrderBy(c => c.StorageBaseName)
            .ToListAsync();
        return Ok(photos);
    }
    
    [HttpGet("{id:int}")]
    public async Task<ActionResult<Photo>> GetPhoto(int id)
    {
        var photo = await _context.Photos.FindAsync(id);
        
        if (photo == null)
        {
            return NotFound();
        }
        return Ok(photo);
    }
    
    [Authorize]
    [HttpPost]
    public async Task<ActionResult<Photo>> CreatePhoto(Photo photo)
    {
        _context.Photos.Add(photo);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetPhoto), new { photo.Id }, photo);
    }
    
    [Authorize]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdatePhoto(int id, Photo photo)
    {
        var photoToUpdate = await _context.Photos.FindAsync(id);
        if (photoToUpdate == null)
            return NotFound();

        photoToUpdate.AltText = photo.AltText;

        await _context.SaveChangesAsync();
        return NoContent();
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<ActionResult<Photo>> DeletePhoto(int id)
    {
        var photoToDelete = await _context.Photos.FindAsync(id);
        
        if (photoToDelete == null)
            return NotFound();
        
        _context.Photos.Remove(photoToDelete);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
