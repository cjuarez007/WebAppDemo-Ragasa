using Backend.Data;
using Backend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;
using System.Security.Claims;

namespace Backend.Controllers
{
    [Route("api/admin/usuarios")]
    [ApiController]
    [Authorize(Roles = "Administrador")]
    public class AdministracionUsuariosController : ControllerBase
    {
        private readonly DBC_usuarios _context;
        private readonly DBC_Empleados _contextEmpleados;
        private readonly IPasswordHasher<Usuario> _passwordHasher;

        // Constructor
        public AdministracionUsuariosController(
            DBC_usuarios context,
            DBC_Empleados contextEmpleados,
            IPasswordHasher<Usuario> passwordHasher)
        {
            _context = context;
            _contextEmpleados = contextEmpleados;
            _passwordHasher = passwordHasher;
        }

        // ==========================================
        // VALIDAR PERMISOS DEL ADMINISTRADOR
        // ==========================================

        private async Task<bool> AdministradorAutorizadoAsync()
        {
            var identificador = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(
                identificador, out int administradorId))
            {
                return false;
            }

            return await _context.Usuarios.AnyAsync(u =>
                u.UsuarioId == administradorId &&
                u.Activo &&
                u.RolId == 1 &&
                u.PasswordHash != null &&
                !u.RequiereCambioPassword);
        }

        // ==========================================
        // CONSULTAR USUARIOS REGISTRADOS
        // ==========================================

        [HttpGet]
        [ResponseCache(
            NoStore = true,
            Location = ResponseCacheLocation.None)]
        public async Task<IActionResult> ObtenerUsuarios()
        {
            if (!await AdministradorAutorizadoAsync())
            {
                return Forbid();
            }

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

        // ==========================================
        // BUSCAR EMPLEADO POR NÓMINA
        // ==========================================

        [HttpGet("empleado/{nomina:int}")]
        [ResponseCache(
            NoStore = true,
            Location = ResponseCacheLocation.None)]
        public async Task<IActionResult> BuscarEmpleado(int nomina)
        {
            if (!await AdministradorAutorizadoAsync())
            {
                return Forbid();
            }

            if (nomina <= 0)
            {
                return BadRequest(new
                {
                    message = "El número de nómina no es válido."
                });
            }

            var existeUsuario = await _context.Usuarios
                .AnyAsync(u => u.NominaId == nomina);

            if (existeUsuario)
            {
                return Conflict(new
                {
                    message = "Este empleado ya tiene una cuenta registrada."
                });
            }

            var coincidencias = await _contextEmpleados.Empleados
                .AsNoTracking()
                .Where(e => e.Nomina == nomina)
                .Select(e => new
                {
                    e.Nomina,
                    e.Nombre,
                    e.Puesto
                })
                .Take(2)
                .ToListAsync();

            if (coincidencias.Count == 0)
            {
                return NotFound(new
                {
                    message = "No se encontró un empleado con esa nómina."
                });
            }

            if (coincidencias.Count > 1)
            {
                return Conflict(new
                {
                    message = "Existen varios empleados con esa nómina."
                });
            }

            var empleado = coincidencias[0];

            if (string.IsNullOrWhiteSpace(empleado.Nombre))
            {
                return Conflict(new
                {
                    message = "El empleado tiene información incompleta."
                });
            }

            return Ok(empleado);
        }

        // ==========================================
        // REGISTRAR NUEVO USUARIO
        // ==========================================

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> RegistrarUsuario(
            [FromBody] RegistrarUsuarioRequest model)
        {
            // Validar permisos
            if (!await AdministradorAutorizadoAsync())
            {
                return Forbid();
            }

            // Validar datos obligatorios
            if (model.NominaId <= 0 ||
                string.IsNullOrWhiteSpace(model.Nombres) ||
                string.IsNullOrWhiteSpace(model.ApellidoPaterno))
            {
                return BadRequest(new
                {
                    message = "Completa los datos obligatorios."
                });
            }

            // Validar longitud de los campos
            if (model.Nombres.Trim().Length > 50 ||
                model.ApellidoPaterno.Trim().Length > 50 ||
                (model.ApellidoMaterno?.Trim().Length ?? 0) > 50 ||
                (model.Puesto?.Trim().Length ?? 0) > 50)
            {
                return BadRequest(new
                {
                    message = "Los campos personales no deben superar 50 caracteres."
                });
            }

            // Solo se permite registrar directores y gerentes
            if (model.RolId != 2 && model.RolId != 3)
            {
                return BadRequest(new
                {
                    message = "El rol seleccionado no está permitido."
                });
            }

            // Validar contraseña temporal
            if (string.IsNullOrWhiteSpace(model.PasswordTemporal) ||
                model.PasswordTemporal.Length < 8 ||
                model.PasswordTemporal.Length > 128)
            {
                return BadRequest(new
                {
                    message = "La contraseña temporal debe tener entre 8 y 128 caracteres."
                });
            }

            // Verificar que exista el empleado
            var empleados = await _contextEmpleados.Empleados
                .AsNoTracking()
                .Where(e => e.Nomina == model.NominaId)
                .Select(e => new
                {
                    e.Nomina,
                    e.Nombre
                })
                .Take(2)
                .ToListAsync();

            if (empleados.Count == 0)
            {
                return NotFound(new
                {
                    message = "El empleado no existe."
                });
            }

            if (empleados.Count > 1 ||
                string.IsNullOrWhiteSpace(empleados[0].Nombre))
            {
                return Conflict(new
                {
                    message = "La información del empleado requiere revisión."
                });
            }

            // Verificar que no exista una cuenta
            var existeUsuario = await _context.Usuarios
                .AnyAsync(u => u.NominaId == model.NominaId);

            if (existeUsuario)
            {
                return Conflict(new
                {
                    message = "El empleado ya tiene una cuenta registrada."
                });
            }

            // Construir el nuevo usuario
            var usuario = new Usuario
            {
                NominaId = model.NominaId,
                Nombres = model.Nombres.Trim(),
                ApellidoPaterno = model.ApellidoPaterno.Trim(),
                ApellidoMaterno = model.ApellidoMaterno?.Trim(),
                Puesto = model.Puesto?.Trim(),
                RolId = model.RolId,
                Activo = model.Activo,
                RequiereCambioPassword = true,
                Password = null
            };

            // Generar hash de contraseña
            usuario.PasswordHash = _passwordHasher.HashPassword(
                usuario,
                model.PasswordTemporal);

            // Guardar en la base de datos
            try
            {
                _context.Usuarios.Add(usuario);

                await _context.SaveChangesAsync();
            }
            catch (DbUpdateException ex)
                when (ex.InnerException is SqlException sql &&
                      (sql.Number == 2601 || sql.Number == 2627))
            {
                return Conflict(new
                {
                    message = "El usuario ya existe o hay un registro duplicado."
                });
            }

            return StatusCode(201, new
            {
                success = true,
                message = "Usuario registrado correctamente.",
                usuario.UsuarioId,
                usuario.NominaId,
                usuario.RolId
            });
        }

    }

    // ==========================================
    // MODELO PARA REGISTRAR USUARIOS
    // ==========================================

    public class RegistrarUsuarioRequest
    {
        public int NominaId { get; set; }

        public string Nombres { get; set; } = string.Empty;

        public string ApellidoPaterno { get; set; } = string.Empty;

        public string? ApellidoMaterno { get; set; }

        public string? Puesto { get; set; }

        public int RolId { get; set; }

        public string PasswordTemporal { get; set; } = string.Empty;

        public bool Activo { get; set; } = true;
    }
}