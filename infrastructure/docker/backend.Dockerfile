# ASP.NET Core API — multi-stage build (architecture bootstrap; no runtime dependencies wired).
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src
COPY apps/backend/ ./apps/backend/
RUN dotnet publish apps/backend/src/Api/Asap.Api.csproj -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish ./
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "Asap.Api.dll"]
