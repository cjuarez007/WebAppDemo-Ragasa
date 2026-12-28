using Backend.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace Backend.Controllers
{
    [Route("api/admin/usuarios")]
    [ApiController]
    [Authorize(Roles = "Administrador")]
    public class AdministracionUsuariosController : ControllerBase
    {
        private readonly DBC_usuarios _context;

        public AdministracionUsuariosController(
            DBC_usuarios context)
        {
            _context = context;
        }

        // Consultar los usuarios registrados
        [HttpGet]
        [ResponseCache(
            NoStore = true,
            Location = ResponseCacheLocation.None)]
        public async Task<IActionResult> ObtenerUsuarios()
        {
            var identificador = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(
                identificador, out int administradorId))
            {
                return Unauthorized();
            }

            // Comprobar los permisos y el estado de la cuenta
            var administradorAutorizado = await _context.Usuarios
                .AnyAsync(u =>
                    u.UsuarioId == administradorId &&
                    u.Activo &&
                    u.RolId == 1 &&
                    u.PasswordHash != null &&
                    !u.RequiereCambioPassword);

            if (!administradorAutorizado)
            {
                return Forbid();
            }

            // Consultar únicamente los campos necesarios
            var usuarios = await _context.Usuarios
                .AsNoTracking()
                .OrderBy(u => u.Nombres)
                .ThenBy(u => u.ApellidoPaterno)
                .Select(u => new
                {
                    u.UsuarioId,
                    u.NominaId,
                    u.Nombres,
                    u.ApellidoPaterno,
                    u.ApellidoMaterno,
                    u.Puesto,
                    u.RolId,
                    u.Activo,
                    u.RequiereCambioPassword
                })
                .ToListAsync();

            return Ok(usuarios);
        }
    }
}