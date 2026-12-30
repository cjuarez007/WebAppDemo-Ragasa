using Microsoft.AspNetCore.Authentication.Cookies;
using Backend.Data;
using Backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;

using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;

using Backend.Security;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);

// Servicio de protección de contraseñas
builder.Services.AddScoped<
    IPasswordHasher<Usuario>,
    PasswordHasher<Usuario>>();

    // Configurar autenticación mediante cookies
builder.Services
    .AddAuthentication(
        CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "__Host-Ragasa.Session";
        options.Cookie.Path = "/";
        options.Cookie.HttpOnly = true;
        options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
        options.Cookie.SameSite = SameSiteMode.Strict;

        options.ExpireTimeSpan = TimeSpan.FromMinutes(30);
        options.SlidingExpiration = false;

        options.Events.OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = 401;
            return Task.CompletedTask;
        };

        options.Events.OnRedirectToAccessDenied = context =>
        {
            context.Response.StatusCode = 403;
            return Task.CompletedTask;
        };

        // Validar que la cuenta y sus permisos sigan vigentes
options.Events.OnValidatePrincipal = async context =>
{
    var identificador = context.Principal?
        .FindFirstValue(ClaimTypes.NameIdentifier);

    if (!int.TryParse(identificador, out int usuarioId))
    {
        context.RejectPrincipal();

        await context.HttpContext.SignOutAsync(
            CookieAuthenticationDefaults.AuthenticationScheme);

        return;
    }

    var db = context.HttpContext.RequestServices
        .GetRequiredService<DBC_usuarios>();

    var usuario = await db.Usuarios
        .AsNoTracking()
        .Where(u => u.UsuarioId == usuarioId)
        .Select(u => new
        {
            u.Activo,
            u.RolId,
            u.PasswordHash,
            u.SelloSesion
        })
        .FirstOrDefaultAsync();

    // Obtener el rol vigente
    string rolActual = usuario?.RolId switch
    {
        1 => "Administrador",
        2 => "Director",
        3 => "Gerente",
        _ => string.Empty
    };

    // Validar la versión de la sesión
    bool versionValida =
        usuario != null &&
        !string.IsNullOrEmpty(usuario.PasswordHash) &&
        string.Equals(
            context.Principal?.FindFirstValue(
                VersionSesion.NombreClaim),
            VersionSesion.DesdeHash(
    usuario.PasswordHash,
    usuario.SelloSesion),
            StringComparison.Ordinal);

    // Invalidar la sesión cuando corresponda
    if (usuario == null ||
        !usuario.Activo ||
        string.IsNullOrEmpty(rolActual) ||
        context.Principal?.IsInRole(rolActual) != true ||
        !versionValida)
    {
        context.RejectPrincipal();

        await context.HttpContext.SignOutAsync(
            CookieAuthenticationDefaults.AuthenticationScheme);
    }
};
    });

builder.Services.AddAuthorization();
// Protección contra solicitudes falsificadas
builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-XSRF-TOKEN";

    options.Cookie.Name = "__Host-Ragasa.Antiforgery";
    options.Cookie.Path = "/";
    options.Cookie.HttpOnly = true;
    options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
    options.Cookie.SameSite = SameSiteMode.Strict;
});

// Configurar servicios
builder.Services.AddControllersWithViews()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = null;
    });

// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngular",
        policy =>
        {
            policy
                .WithOrigins("http://localhost:4200")
                .AllowAnyHeader()
                .AllowAnyMethod();
        });
});



// Asignacion de ConnectionString a los DBContext
builder.Services.AddDbContext<DBC_admon_sueldos>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("SQL2022")));

builder.Services.AddDbContext<DBC_usuarios>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("SQL2022")));

builder.Services.AddDbContext<DBC_incrementos>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("SQL2022")));

builder.Services.AddDbContext<DBC_Empleados>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("SQL2022")));

builder.Services.AddDbContext<DBC_resultados>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("SQL2022")));

builder.Services.AddDbContext<DBC_porcentajes_estandar>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("SQL2022")));

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("AllowAngular");

// Solo redirigir a HTTPS en producción
if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Servir Angular únicamente durante pruebas locales
if (app.Environment.IsDevelopment() &&
    app.Configuration.GetValue<bool>("ServeLocalFrontend"))
{
var frontendPath = Path.Combine(
    Environment.GetFolderPath(
        Environment.SpecialFolder.LocalApplicationData),
    "RAGASA",
    "frontend-test",
    "browser");

    if (!File.Exists(Path.Combine(frontendPath, "index.html")))
    {
        throw new InvalidOperationException(
            "No se encontró el frontend compilado.");
    }

    var proveedor = new PhysicalFileProvider(frontendPath);

    app.UseFileServer(new FileServerOptions
    {
        FileProvider = proveedor,
        EnableDirectoryBrowsing = false
    });

    var archivosEstaticos = new StaticFileOptions
    {
        FileProvider = proveedor
    };

    // Rutas de navegación de Angular
    app.MapFallbackToFile(
        "auth/{*path:nonfile}",
        "index.html",
        archivosEstaticos);

    app.MapFallbackToFile(
        "main/{*path:nonfile}",
        "index.html",
        archivosEstaticos);

    app.MapFallbackToFile(
        "cambiar-password",
        "index.html",
        archivosEstaticos);
}

app.Run();
