using Backend.Data;
using Backend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;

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
[HttpPost("login")]
public IActionResult Login([FromBody] LoginRequest model)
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

        private IActionResult CredencialesInvalidas()
        {
            return Unauthorized(new
            {
                success = false,
                message = "Usuario o contraseña incorrectos"
            });
        }

        // PUT api/<UsuariosConreoller>/5
        [HttpPut("{id}")]
        public void Put(int id, [FromBody] string value)
        {
        }

        // DELETE api/<UsuariosConreoller>/5
        [HttpDelete("{id}")]
        public void Delete(int id)
        {
        }
    }

    public class LoginRequest
    {
        public int NominaID { get; set; } = 0;
        public string Password { get; set; } = string.Empty;
    }

}
