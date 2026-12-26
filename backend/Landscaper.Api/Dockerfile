# syntax=docker/dockerfile:1
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY Landscaper.Api.csproj .
RUN dotnet restore
COPY . .
# The ImageSharp licence is a secret: available to this step only, and never
# stored in the image.
RUN --mount=type=secret,id=sixlabors_license,target=/src/sixlabors.lic,required=true \
    dotnet publish -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "Landscaper.Api.dll"]
