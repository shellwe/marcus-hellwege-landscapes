using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.OpenApi;
using Microsoft.OpenApi;

namespace Landscaper.Api.OpenApi;

/// <summary>
/// Declares the bearer-token scheme in the generated OpenAPI document.
///
/// AddJwtBearer() configures the runtime middleware that validates tokens; it
/// writes nothing into the OpenAPI document. The two are unrelated systems, so
/// without this transformer the spec describes every endpoint as anonymous and
/// API explorers such as Scalar have nothing to offer a token to.
/// </summary>
internal sealed class BearerSecuritySchemeTransformer : IOpenApiDocumentTransformer
{
    public Task TransformAsync(
        OpenApiDocument document,
        OpenApiDocumentTransformerContext context,
        CancellationToken cancellationToken)
    {
        document.Components ??= new OpenApiComponents();
        document.Components.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();

        document.Components.SecuritySchemes["Bearer"] = new OpenApiSecurityScheme
        {
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT",
            In = ParameterLocation.Header,
            Description = "Paste the token returned by POST /api/Auth/login. "
                        + "Scalar adds the \"Bearer \" prefix for you."
        };

        return Task.CompletedTask;
    }
}

/// <summary>
/// Marks the operations that actually require that scheme, by looking for
/// [Authorize] in each endpoint's metadata. This is what draws the padlock in
/// the explorer and makes it attach the Authorization header on those calls.
/// </summary>
internal sealed class AuthorizeOperationTransformer : IOpenApiOperationTransformer
{
    public Task TransformAsync(
        OpenApiOperation operation,
        OpenApiOperationTransformerContext context,
        CancellationToken cancellationToken)
    {
        var requiresAuthorization = context.Description.ActionDescriptor.EndpointMetadata
            .OfType<IAuthorizeData>()
            .Any();

        if (!requiresAuthorization)
        {
            return Task.CompletedTask;
        }

        operation.Security ??= new List<OpenApiSecurityRequirement>();
        operation.Security.Add(new OpenApiSecurityRequirement
        {
            [new OpenApiSecuritySchemeReference("Bearer", context.Document)] = new List<string>()
        });

        return Task.CompletedTask;
    }
}
