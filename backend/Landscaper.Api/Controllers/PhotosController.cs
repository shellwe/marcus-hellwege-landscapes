using Landscaper.Api.Data;
using Landscaper.Api.Dtos;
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
    public async Task<ActionResult<IEnumerable<PhotoDto>>> GetAllPhotos()
    {
        var photos = await _context.Photos
            .Select(p => new PhotoDto(p.Id, p.CategoryId, p.StorageBaseName, p.ThumbnailUrl, p.FullUrl, p.AltText, p.SortOrder, p.IsFeatured, p.UploadedAt  ))
            .OrderBy(p => p.StorageBaseName)
            .ToListAsync();
        return Ok(photos);
    }

    [HttpGet("category/{categoryId:int}")]
    public async Task<ActionResult<IEnumerable<PhotoDto>>> GetAllPhotosByCategory(int categoryId)
    {
        var photos = await _context.Photos
            .Select(p => new PhotoDto(p.Id, p.CategoryId, p.StorageBaseName, p.ThumbnailUrl, p.FullUrl, p.AltText, p.SortOrder, p.IsFeatured, p.UploadedAt  ))
            .Where(p => p.CategoryId == categoryId)
            .OrderBy(p => p.StorageBaseName)
            .ToListAsync();
        return Ok(photos);
    }
    
    [HttpGet("{id:int}")]
    public async Task<ActionResult<PhotoDto>> GetPhoto(int id)
    {
        var photo = await _context.Photos.FindAsync(id);
        
        if (photo == null)
        {
            return NotFound();
        }

        var photoDto = new PhotoDto(photo.Id, photo.CategoryId, photo.StorageBaseName, photo.ThumbnailUrl,
            photo.FullUrl, photo.AltText, photo.SortOrder, photo.IsFeatured, photo.UploadedAt);
        return Ok(photoDto);
    }
    
    [Authorize]
    [HttpPost]
    public async Task<ActionResult<PhotoDto>> CreatePhoto(CreatePhotoRequest request)
    {
        var photo = new Photo
        {
            CategoryId = request.CategoryId,
            StorageBaseName = request.StorageBaseName,
            ThumbnailUrl = request.ThumbnailUrl,
            FullUrl = request.FullUrl,
            AltText = request.AltText,
            SortOrder = request.SortOrder,
            IsFeatured = request.IsFeatured,
            UploadedAt = DateTimeOffset.UtcNow
        };
        
        _context.Photos.Add(photo);
        await _context.SaveChangesAsync();

        var photoDto = new PhotoDto(photo.Id, photo.CategoryId, photo.StorageBaseName, photo.ThumbnailUrl, photo.FullUrl, photo.AltText, photo.SortOrder, photo.IsFeatured, photo.UploadedAt);

        return CreatedAtAction(nameof(GetPhoto), new { photo.Id }, photoDto);
    }
    
    [Authorize]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdatePhoto(int id, UpdatePhotoRequest request)
    {
        var photoToUpdate = await _context.Photos.FindAsync(id);
        if (photoToUpdate == null)
            return NotFound();

        photoToUpdate.AltText = request.AltText;

        await _context.SaveChangesAsync();
        return NoContent();
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeletePhoto(int id)
    {
        var photoToDelete = await _context.Photos.FindAsync(id);
        
        if (photoToDelete == null)
            return NotFound();
        
        _context.Photos.Remove(photoToDelete);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
