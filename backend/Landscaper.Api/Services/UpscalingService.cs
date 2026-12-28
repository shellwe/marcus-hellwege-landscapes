using Microsoft.ML.OnnxRuntime;
using Microsoft.ML.OnnxRuntime.Tensors;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.PixelFormats;
using SessionOptions = Microsoft.ML.OnnxRuntime.SessionOptions;

namespace Landscaper.Api.Services;

/// <summary>
/// Enlarges small photos four times with a bundled AI model (Real-ESRGAN
/// general-x4v3, licence beside it in Upscaler/). Runs entirely on this server.
///
/// Tuned for a 1 GB, single-core droplet: one photo at a time, in small tiles,
/// and the model is only in memory while it is working.
/// </summary>
public class UpscalingService
{
    private const int Scale = 4;
    // Each tile is read with a margin of its surroundings, which is then thrown
    // away. Under 24px the joins between tiles start to show.
    private const int TileSize = 208;
    private const int Margin = 24;

    private static readonly string ModelPath =
        Path.Combine(AppContext.BaseDirectory, "Upscaler", "realesr-general-x4v3.onnx");

    private readonly SemaphoreSlim _oneAtATime = new(1, 1);

    public async Task<Image<Rgb24>> UpscaleAsync(Image<Rgb24> source, CancellationToken ct)
    {
        await _oneAtATime.WaitAsync(ct);
        try
        {
            return await Task.Run(() => Upscale(source, ct), ct);
        }
        finally
        {
            _oneAtATime.Release();
        }
    }

    private static Image<Rgb24> Upscale(Image<Rgb24> source, CancellationToken ct)
    {
        using var options = new SessionOptions
        {
            IntraOpNumThreads = 1,
            InterOpNumThreads = 1,
            // Otherwise it holds on to its largest working buffers.
            EnableCpuMemArena = false,
        };
        using var session = new InferenceSession(ModelPath, options);

        var result = new Image<Rgb24>(source.Width * Scale, source.Height * Scale);
        try
        {
            for (var top = 0; top < source.Height; top += TileSize)
            {
                for (var left = 0; left < source.Width; left += TileSize)
                {
                    ct.ThrowIfCancellationRequested();
                    var tile = Rectangle.Intersect(
                        new Rectangle(left, top, TileSize, TileSize), source.Bounds);
                    UpscaleTile(session, source, result, tile);
                }
            }
            return result;
        }
        catch
        {
            result.Dispose();
            throw;
        }
    }

    private static void UpscaleTile(
        InferenceSession session, Image<Rgb24> source, Image<Rgb24> result, Rectangle tile)
    {
        var area = Rectangle.Intersect(Rectangle.Inflate(tile, Margin, Margin), source.Bounds);

        // The model takes and returns separate red, green and blue planes, 0 to 1.
        var plane = area.Width * area.Height;
        var input = new float[3 * plane];
        source.ProcessPixelRows(rows =>
        {
            for (var y = 0; y < area.Height; y++)
            {
                var row = rows.GetRowSpan(area.Y + y).Slice(area.X, area.Width);
                for (var x = 0; x < row.Length; x++)
                {
                    var i = y * area.Width + x;
                    input[i] = row[x].R / 255f;
                    input[plane + i] = row[x].G / 255f;
                    input[2 * plane + i] = row[x].B / 255f;
                }
            }
        });

        using var outputs = session.Run(
        [
            NamedOnnxValue.CreateFromTensor("x",
                new DenseTensor<float>(input, [1, 3, area.Height, area.Width]))
        ]);
        var output = outputs[0].AsTensor<float>().ToDenseTensor().Buffer;

        var outWidth = area.Width * Scale;
        var outPlane = outWidth * area.Height * Scale;
        var offsetX = (tile.X - area.X) * Scale;
        var offsetY = (tile.Y - area.Y) * Scale;
        result.ProcessPixelRows(rows =>
        {
            var values = output.Span;
            for (var y = 0; y < tile.Height * Scale; y++)
            {
                var row = rows.GetRowSpan(tile.Y * Scale + y).Slice(tile.X * Scale, tile.Width * Scale);
                for (var x = 0; x < row.Length; x++)
                {
                    var i = (offsetY + y) * outWidth + offsetX + x;
                    row[x] = new Rgb24(
                        ToByte(values[i]), ToByte(values[outPlane + i]), ToByte(values[2 * outPlane + i]));
                }
            }
        });
    }

    private static byte ToByte(float value) => (byte)(Math.Clamp(value, 0f, 1f) * 255f + 0.5f);
}
