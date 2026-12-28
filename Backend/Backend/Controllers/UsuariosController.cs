using Backend.Data;
using Backend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;

using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;

using Microsoft.AspNetCore.Antiforgery;
// For more information on enabling Web API for empty projects, visit https://go.microsoft.com/fwlink/?LinkID=397860

namespace Backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class UsuariosController : ControllerBase
    {
    private readonly DBC_usuarios _context;
    private readonly IPasswordHasher<Usuario> _passwordHasher;

    public UsuariosController(
        DBC_usuarios context,
        IPasswordHasher<Usuario> passwordHasher)
    {
        _context = context;
        _passwordHasher = passwordHasher;
    }

        // GET: api/<UsuariosConreoller>
        [HttpGet]
        public IEnumerable<string> Get()
        {
            return new string[] { "value1", "value2" };
        }

        // GET api/<UsuariosConreoller>/5
        [HttpGet("{id}")]
        public string Get(int id)
        {
            return "value";
        }

        // POST api/<UsuariosConreoller>
        [AllowAnonymous]
        [ValidateAntiForgeryToken]
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest model)
    {
            // 1. Validar los datos recibidos
            if (model.NominaID <= 0 ||
            string.IsNullOrEmpty(model.Password))
        {
            return BadRequest("Datos incompletos");
        }

    // 2. Buscar al usuario por su nómina
    var usuario = _context.Usuarios
        .FirstOrDefault(u =>
            u.NominaId == model.NominaID);

// 3. Verificar que exista y esté activo
if (usuario == null || !usuario.Activo)
{
    return CredencialesInvalidas();
}

// Identificar el rol autorizado del usuario
string rol = usuario.RolId switch
{
    1 => "Administrador",
    2 => "Director",
    3 => "Gerente",
    _ => string.Empty
};

if (string.IsNullOrEmpty(rol))
{
    return CredencialesInvalidas();
}
    // 4. Migrar temporalmente las contraseñas anteriores
    if (usuario.PasswordHash == null)
    {
        if (!string.Equals(
            usuario.Password,
            model.Password,
            StringComparison.Ordinal))
        {
            return CredencialesInvalidas();
        }

        usuario.PasswordHash = _passwordHasher.HashPassword(
            usuario,
            model.Password);

        _context.SaveChanges();
    }
    else
    {
        // 5. Validar contraseña mediante hash
        var resultado = _passwordHasher.VerifyHashedPassword(
            usuario,
            usuario.PasswordHash,
            model.Password);

        if (resultado == PasswordVerificationResult.Failed)
        {
            return CredencialesInvalidas();
        }

        // Actualizar el hash cuando sea necesario
        if (resultado ==
            PasswordVerificationResult.SuccessRehashNeeded)
        {
            usuario.PasswordHash = _passwordHasher.HashPassword(
                usuario,
                model.Password);

            _context.SaveChanges();
        }
    }

    // Establecer la identidad del usuario
var claims = new List<Claim>
{
    new Claim(
        ClaimTypes.NameIdentifier,
        usuario.UsuarioId.ToString()),

    new Claim(
        ClaimTypes.Role,
        rol)
};

var identidad = new ClaimsIdentity(
    claims,
    CookieAuthenticationDefaults.AuthenticationScheme);

var principal = new ClaimsPrincipal(identidad);

// Crear la sesión autenticada
await HttpContext.SignInAsync(
    CookieAuthenticationDefaults.AuthenticationScheme,
    principal,
    new AuthenticationProperties
    {
        IsPersistent = false
    });

    // 6. Devolver información del usuario
    return Ok(new
    {
        success = true,
        usuario = new
        {
            usuario.UsuarioId,
            usuario.Nombres,
            usuario.ApellidoPaterno,
            usuario.ApellidoMaterno,
            usuario.Puesto,
            usuario.NominaId,
            usuario.RolId
        }
    });
}

[Authorize]
[HttpGet("me")]
public IActionResult Me()
{
    var identificador = User.FindFirstValue(
        ClaimTypes.NameIdentifier);

    if (!int.TryParse(identificador, out int usuarioId))
    {
        return Unauthorized();
    }

    var usuario = _context.Usuarios
        .FirstOrDefault(u =>
            u.UsuarioId == usuarioId && u.Activo);

    if (usuario == null)
    {
        return Unauthorized();
    }

    string rol = usuario.RolId switch
    {
        1 => "Administrador",
        2 => "Director",
        3 => "Gerente",
        _ => string.Empty
    };

    if (string.IsNullOrEmpty(rol) || !User.IsInRole(rol))
    {
        return Unauthorized();
    }

    return Ok(new
    {
        success = true,
        usuario = new
        {
            usuario.UsuarioId,
            usuario.Nombres,
            usuario.ApellidoPaterno,
            usuario.ApellidoMaterno,
            usuario.Puesto,
            usuario.NominaId,
            usuario.RolId,
            usuario.RequiereCambioPassword
        }
    });
}

[Authorize]
[ValidateAntiForgeryToken]
[HttpPost("logout")]
public async Task<IActionResult> Logout()
{
    await HttpContext.SignOutAsync(
        CookieAuthenticationDefaults.AuthenticationScheme);

    return Ok(new
    {
        success = true,
        message = "Sesion finalizada correctamente."
    });
}

        private IActionResult CredencialesInvalidas()
        {
            return Unauthorized(new
            {
                success = false,
                message = "Usuario o contraseña incorrectos"
            });
        }

        // PUT api/Usuarios/5
        [HttpPut("{id}")]
        public void Put(int id, [FromBody] string value)
        {
        }

        // DELETE api/Usuarios/5
        [HttpDelete("{id}")]
        public void Delete(int id)
        {
        }

        // Obtener token de protección CSRF
        [AllowAnonymous]
        [HttpGet("csrf")]
        public IActionResult ObtenerCsrf(
            [FromServices] IAntiforgery antiforgery)
        {
            var tokens =
                antiforgery.GetAndStoreTokens(HttpContext);

            return Ok(new
            {
                csrfToken = tokens.RequestToken
            });
        }

    } // Fin de UsuariosController

    public class LoginRequest
    {
        public int NominaID { get; set; } = 0;

        public string Password { get; set; } = string.Empty;
    }

}