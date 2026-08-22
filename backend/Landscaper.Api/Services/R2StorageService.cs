using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;

namespace Landscaper.Api.Services;

public class R2StorageService
{
    private readonly IAmazonS3 _client;
    private readonly string _bucketName;
    private readonly string _publicUrl;
    
    public R2StorageService(IConfiguration configuration)
    {
        var accountId = configuration["R2:AccountId"]
                     ?? throw new InvalidOperationException("AccountId secret is missing.");
        var accessKeyId = configuration["R2:AccessKeyId"]
                       ?? throw new InvalidOperationException("AccessKeyId secret is missing.");
        var secretAccessKey = configuration["R2:SecretAccessKey"]
                           ?? throw new InvalidOperationException("SecretAccessKey secret is missing.");
        _bucketName = configuration["R2:BucketName"]
                      ?? throw new InvalidOperationException("BucketName secret is missing.");
        _publicUrl = configuration["R2:PublicUrl"]
                     ?? throw new InvalidOperationException("PublicUrl secret is missing.");
        
        var config = new AmazonS3Config
        {
            ServiceURL = $"https://{accountId}.r2.cloudflarestorage.com",
            ForcePathStyle = true,
            RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
            ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED
        };

        _client = new AmazonS3Client(accessKeyId, secretAccessKey, config);
    }

    public async Task UploadAsync(byte[] bytes, string key)
    {
        using var memoryStream = new MemoryStream(bytes);

        var request = new PutObjectRequest
        {
            BucketName = _bucketName,
            Key = key,
            InputStream = memoryStream,
            ContentType = "image/webp",
            DisablePayloadSigning = true,
            DisableDefaultChecksumValidation = true
        };

        await _client.PutObjectAsync(request);
    }

    public async Task DeleteAsync(string key)
    {
        var request = new DeleteObjectRequest
        {
            BucketName = _bucketName,
            Key = key
        };

        await _client.DeleteObjectAsync(request);
    }
    
    public string GetPublicUrl(string key) => $"{_publicUrl}/{key}";
}