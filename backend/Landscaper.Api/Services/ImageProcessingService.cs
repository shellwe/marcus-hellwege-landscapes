using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Webp;
using SixLabors.ImageSharp.Processing;
using Landscaper.Api.Dtos;

namespace Landscaper.Api.Services;

public record ProcessedImages(byte[] FullBytes, byte[] ThumbnailBytes);

public class ImageProcessingService
{
    // Longest edge in pixels. Sized for retina screens: the full image also
    // fills the page-wide hero, and the thumbnail fills a grid tile.
    private const int FullSize = 2400;
    private const int ThumbnailSize = 1000;

    public ProcessedImages ImageResize(Stream stream)
    {
        using Image image = Image.Load(stream);

        // Rotate the pixels first, for every size of image: the orientation tag
        // is about to be removed, so nothing downstream can correct it.
        image.Mutate(x => x.AutoOrient());

        // Phone photos carry GPS coordinates, and these files are public, so
        // leaving the metadata in would publish customers' home locations.
        // Cleared before either encode, so it covers both files. The ICC colour
        // profile is kept on purpose; without it colours shift.
        image.Metadata.ExifProfile = null;
        image.Metadata.XmpProfile = null;
        image.Metadata.IptcProfile = null;

        if (image.Width > FullSize || image.Height > FullSize)
        {
            image.Mutate(x => x
                .Resize(new ResizeOptions
                {
                    Size = new Size(FullSize, FullSize),
                    Mode = ResizeMode.Max
                }));
        }

        using MemoryStream memoryStream = new MemoryStream();
        
        image.SaveAsWebp(memoryStream, new WebpEncoder
        {
            FileFormat = WebpFileFormatType.Lossy,
            Quality = 80,
            Method = WebpEncodingMethod.BestQuality,
        });
        
        if (image.Width > ThumbnailSize || image.Height > ThumbnailSize)
        {
            image.Mutate(x => x
                .Resize(new ResizeOptions
                {
                    Size = new Size(ThumbnailSize, ThumbnailSize),
                    Mode = ResizeMode.Max
                }));
        }

        using MemoryStream memoryStreamThumbnail = new MemoryStream();
        
        image.SaveAsWebp(memoryStreamThumbnail, new WebpEncoder
        {
            FileFormat = WebpFileFormatType.Lossy,
            Quality = 80,
            Method = WebpEncodingMethod.BestQuality,
        });

        ProcessedImages processedImages = new ProcessedImages(memoryStream.ToArray(), memoryStreamThumbnail.ToArray());
        
        return processedImages;
    }
}