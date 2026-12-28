using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Webp;
using SixLabors.ImageSharp.PixelFormats;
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
    private const int PortraitWidth = 1000;
    private const int PortraitHeight = 1250;

    // Photos whose longest edge is below this can be enlarged: too small even for
    // the thumbnail. Raising it is slow, since the time grows with the area and
    // browsers give up after about five minutes. Keep in step with PhotoUploader.tsx.
    private const int EnhanceBelow = 1000;

    private readonly UpscalingService _upscaler;
    private readonly ILogger<ImageProcessingService> _logger;

    public ImageProcessingService(UpscalingService upscaler, ILogger<ImageProcessingService> logger)
    {
        _upscaler = upscaler;
        _logger = logger;
    }

    /// <param name="enhance">Enlarge the photo with AI first, if it is small.</param>
    public async Task<ProcessedImages> ProcessPhotoAsync(Stream stream, bool enhance, CancellationToken ct)
    {
        using var original = Image.Load(stream);
        PrepareForPublishing(original);

        using var enhanced = enhance && Math.Max(original.Width, original.Height) < EnhanceBelow
            ? await TryEnhanceAsync(original, ct)
            : null;

        return Encode(enhanced ?? original);
    }

    /// <summary>Null if it fails: a small photo is better than no photo.</summary>
    private async Task<Image?> TryEnhanceAsync(Image original, CancellationToken ct)
    {
        try
        {
            // The model has no transparency, so any goes on white.
            using var source = original.CloneAs<Rgba32>();
            source.Mutate(x => x.BackgroundColor(Color.White));
            using var opaque = source.CloneAs<Rgb24>();

            var enhanced = await _upscaler.UpscaleAsync(opaque, ct);
            enhanced.Metadata.IccProfile = original.Metadata.IccProfile?.DeepClone();
            return enhanced;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _logger.LogError(ex, "Enlarging a photo failed; publishing it at its original size.");
            return null;
        }
    }

    private static ProcessedImages Encode(Image image)
    {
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

    /// <summary>Crops the owner's photo of himself and returns one WebP file.</summary>
    public byte[] ProcessPortrait(Stream stream, CropArea crop)
    {
        using Image image = Image.Load(stream);
        PrepareForPublishing(image);

        var left = Math.Clamp((int)Math.Round(crop.X / 100 * image.Width), 0, image.Width - 1);
        var top = Math.Clamp((int)Math.Round(crop.Y / 100 * image.Height), 0, image.Height - 1);
        var width = Math.Clamp((int)Math.Round(crop.Width / 100 * image.Width), 1, image.Width - left);
        var height = Math.Clamp((int)Math.Round(crop.Height / 100 * image.Height), 1, image.Height - top);
        image.Mutate(x => x.Crop(new Rectangle(left, top, width, height)));

        if (image.Width > PortraitWidth || image.Height > PortraitHeight)
        {
            image.Mutate(x => x.Resize(new ResizeOptions
            {
                Size = new Size(PortraitWidth, PortraitHeight),
                Mode = ResizeMode.Max
            }));
        }

        using var output = new MemoryStream();
        image.SaveAsWebp(output, new WebpEncoder
        {
            FileFormat = WebpFileFormatType.Lossy,
            Quality = 80,
            Method = WebpEncodingMethod.BestQuality,
        });
        return output.ToArray();
    }

    /// <summary>Must run before any crop, resize or encode.</summary>
    private static void PrepareForPublishing(Image image)
    {
        // Rotate the pixels first, for every size of image: the orientation tag
        // is about to be removed, so nothing downstream can correct it.
        image.Mutate(x => x.AutoOrient());

        // Phone photos carry GPS coordinates, and these files are public, so
        // leaving the metadata in would publish customers' home locations. The
        // ICC colour profile is kept on purpose; without it colours shift.
        image.Metadata.ExifProfile = null;
        image.Metadata.XmpProfile = null;
        image.Metadata.IptcProfile = null;
    }
}