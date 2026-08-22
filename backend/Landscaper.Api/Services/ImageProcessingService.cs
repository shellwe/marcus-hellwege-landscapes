using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Webp;
using SixLabors.ImageSharp.Processing;
using Landscaper.Api.Dtos;

namespace Landscaper.Api.Services;

public record ProcessedImages(byte[] FullBytes, byte[] ThumbnailBytes);

public class ImageProcessingService
{
    public ProcessedImages ImageResize(Stream stream)
    {
        using Image image = Image.Load(stream);

        if (image.Width > 1800 || image.Height > 1800)
        {
            image.Mutate(x => x
                .AutoOrient()
                .Resize(new ResizeOptions
                {
                    Size = new Size(1800, 1800),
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
        
        if (image.Width > 800 || image.Height > 800)
        {
            image.Mutate(x => x
                .Resize(new ResizeOptions
                {
                    Size = new Size(800, 800),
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