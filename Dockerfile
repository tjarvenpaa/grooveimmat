# syntax=docker/dockerfile:1
# Build: docker build --pull -t grooveimmat-2026:local .
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src
COPY TJPAA-Powerfantasy.csproj ./
RUN dotnet restore TJPAA-Powerfantasy.csproj

# Explicit source allowlist: local secret files and deployment configs are not copied.
COPY Program.cs ./
COPY Controllers/ Controllers/
COPY Models/ Models/
COPY Views/ Views/
COPY wwwroot/ wwwroot/
COPY appsettings.json ./
RUN dotnet publish TJPAA-Powerfantasy.csproj -c Release --no-restore -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS final
WORKDIR /app
ENV ASPNETCORE_ENVIRONMENT=Production \
    ASPNETCORE_HTTP_PORTS=8080 \
    HttpsRedirection__Enabled=false \
    Admin__RequirePassword=true \
    DataProtection__KeysPath=/var/lib/groove/keys \
    Mongo__ConnectionString=mongodb://host.docker.internal:27017
RUN mkdir -p /var/lib/groove/keys && chown app:app /var/lib/groove/keys && chmod 700 /var/lib/groove/keys
COPY --from=build /app/publish/ ./
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "TJPAA-Powerfantasy.dll"]
