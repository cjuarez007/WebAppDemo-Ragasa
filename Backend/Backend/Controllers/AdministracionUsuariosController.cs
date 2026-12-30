using Backend.Data;
using Backend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;
using System.Security.Claims;
using System.Text.RegularExpressions;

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

            // Identificar al administrador que realiza el registro
var identificador = User.FindFirstValue(
    ClaimTypes.NameIdentifier);

if (!int.TryParse(identificador, out int administradorId))
{
    return Unauthorized();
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
// CONSULTAR HISTORIAL ADMINISTRATIVO
// ==========================================

[HttpGet("historial")]
[ResponseCache(
    NoStore = true,
    Location = ResponseCacheLocation.None)]
public async Task<IActionResult> ObtenerHistorial()
{
    if (!await AdministradorAutorizadoAsync())
    {
        return Forbid();
    }

    var historial = await (
        from auditoria in _context.AuditoriaUsuarios.AsNoTracking()

        join actor in _context.Usuarios
            on auditoria.UsuarioActorId equals actor.UsuarioId

        join objetivo in _context.Usuarios
            on auditoria.UsuarioObjetivoId equals objetivo.UsuarioId

        orderby auditoria.FechaUtc descending,
                auditoria.AuditoriaId descending

        select new
        {
            auditoria.AuditoriaId,

            NominaActor = actor.NominaId,

            NombreActor = (
                actor.Nombres + " " +
                actor.ApellidoPaterno + " " +
                (actor.ApellidoMaterno ?? "")
            ).Trim(),

            NominaObjetivo = objetivo.NominaId,

            NombreObjetivo = (
                objetivo.Nombres + " " +
                objetivo.ApellidoPaterno + " " +
                (objetivo.ApellidoMaterno ?? "")
            ).Trim(),

            auditoria.Accion,
            auditoria.FechaUtc,
            auditoria.Detalle
        }
    )
    .Take(100)
    .ToListAsync();

    return Ok(historial.Select(m => new
    {
        m.AuditoriaId,
        m.NominaActor,
        m.NombreActor,
        m.NominaObjetivo,
        m.NombreObjetivo,
        m.Accion,
        FechaUtc = DateTime.SpecifyKind(
            m.FechaUtc, DateTimeKind.Utc),
        m.Detalle
    }));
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

            // Validar número de nómina
            if (nomina <= 0)
            {
                return BadRequest(new
                {
                    message = "El número de nómina no es válido."
                });
            }

            // Verificar si ya tiene una cuenta registrada
            var existeUsuario = await _context.Usuarios
                .AnyAsync(u => u.NominaId == nomina);

            if (existeUsuario)
            {
                return Conflict(new
                {
                    codigo = "USUARIO_DUPLICADO",
                    message = "Esta nómina ya tiene una cuenta registrada."
                });
            }

            // Buscar la nómina en el catálogo de empleados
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

            // Si no existe, se permite iniciar la captura manual
            if (coincidencias.Count == 0)
            {
                return NotFound(new
                {
                    codigo = "EMPLEADO_NO_ENCONTRADO",
                    message = "La nómina no existe en el catálogo de empleados. Puedes registrar los datos manualmente."
                });
            }

            // Evitar utilizar información de empleados duplicados
            if (coincidencias.Count > 1)
            {
                return Conflict(new
                {
                    codigo = "EMPLEADO_DUPLICADO",
                    message = "Existen varios empleados con esa nómina. La información requiere revisión."
                });
            }

            var empleado = coincidencias[0];

            // Validar que el empleado tenga información básica
            if (string.IsNullOrWhiteSpace(empleado.Nombre))
            {
                return Conflict(new
                {
                    codigo = "EMPLEADO_INCOMPLETO",
                    message = "El empleado tiene información incompleta."
                });
            }

            // Devolver los datos encontrados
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

    // Identificar al administrador que realiza el registro
    var identificadorActor = User.FindFirstValue(
        ClaimTypes.NameIdentifier);

    if (!int.TryParse(identificadorActor, out int administradorId))
    {
        return Unauthorized();
    }

    // Validar datos obligatorios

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

            // Validar longitud de los campos personales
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

            // Permitir registrar administradores, directores y gerentes
            if (model.RolId != 1 &&
                model.RolId != 2 &&
                model.RolId != 3)
            {
                return BadRequest(new
                {
                    message = "El rol seleccionado no está permitido."
                });
            }

// Validar longitud y complejidad de contraseña temporal
if (string.IsNullOrWhiteSpace(model.PasswordTemporal) ||
    model.PasswordTemporal.Length < 8 ||
    model.PasswordTemporal.Length > 128 ||
    !Regex.IsMatch(
        model.PasswordTemporal,
       @"\A(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[-_*?!@#$/(){}=.,;:])[A-Za-z0-9\-_*?!@#$/(){}=.,;:]+\z"))
{
    return BadRequest(new
    {
        message = "La contraseña debe tener entre 8 y 128 caracteres, una mayúscula, una minúscula, un número y un carácter especial permitido, sin espacios."
    });
}

            // Verificar que no exista una cuenta con esa nómina
            var existeUsuario = await _context.Usuarios
                .AnyAsync(u => u.NominaId == model.NominaId);

            if (existeUsuario)
            {
                return Conflict(new
                {
                    codigo = "USUARIO_DUPLICADO",
                    message = "Esta nómina ya tiene una cuenta registrada."
                });
            }

            // Consultar el catálogo de empleados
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

            // La existencia del empleado ya no es obligatoria.
            // Si existe, verificar que su información sea válida.

            if (empleados.Count > 1)
            {
                return Conflict(new
                {
                    codigo = "EMPLEADO_DUPLICADO",
                    message = "Existen varios empleados con esa nómina. La información requiere revisión."
                });
            }

            if (empleados.Count == 1 &&
                string.IsNullOrWhiteSpace(empleados[0].Nombre))
            {
                return Conflict(new
                {
                    codigo = "EMPLEADO_INCOMPLETO",
                    message = "La información del empleado requiere revisión."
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

            // Guardar únicamente en la tabla usuarios
try
{
    await using var transaccion =
        await _context.Database.BeginTransactionAsync();

    // Registrar el nuevo usuario
    _context.Usuarios.Add(usuario);

    await _context.SaveChangesAsync();

    // Registrar el movimiento de auditoría
    var auditoria = new AuditoriaUsuario
    {
        UsuarioActorId = administradorId,

        UsuarioObjetivoId = usuario.UsuarioId,

        Accion = "CREACION",

        Detalle = $"Cuenta registrada. Rol asignado: {usuario.RolId}. " +
                  $"Estado: {(usuario.Activo ? "Activo" : "Inactivo")}."
    };

    _context.AuditoriaUsuarios.Add(auditoria);

    await _context.SaveChangesAsync();

    // Confirmar ambas operaciones
    await transaccion.CommitAsync();
}
            catch (DbUpdateException ex)
                when (ex.InnerException is SqlException sql &&
                      (sql.Number == 2601 || sql.Number == 2627))
            {
                return Conflict(new
                {
                    codigo = "USUARIO_DUPLICADO",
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

        // ==========================================
        // EDITAR USUARIO
        // ==========================================

[HttpPut("{id:int}")]
[ValidateAntiForgeryToken]
public async Task<IActionResult> EditarUsuario(
    int id,
    [FromBody] EditarUsuarioRequest model)
{
    // Iniciar transacción para proteger la edición
    await using var transaccion =
        await _context.Database.BeginTransactionAsync(
            System.Data.IsolationLevel.Serializable);

    // Validar permisos del administrador
    if (!await AdministradorAutorizadoAsync())
    {
        return Forbid();
    }

    // Identificar al administrador autenticado
    var identificador = User.FindFirstValue(
        ClaimTypes.NameIdentifier);

    if (!int.TryParse(identificador, out int administradorId))
    {
        return Unauthorized();
    }

    // Validar campos obligatorios
    if (string.IsNullOrWhiteSpace(model.Nombres) ||
        string.IsNullOrWhiteSpace(model.ApellidoPaterno))
    {
        return BadRequest(new
        {
            message = "Completa los campos obligatorios."
        });
    }

    // Validar longitud
    if (model.Nombres.Trim().Length > 50 ||
        model.ApellidoPaterno.Trim().Length > 50 ||
        (model.ApellidoMaterno?.Trim().Length ?? 0) > 50 ||
        (model.Puesto?.Trim().Length ?? 0) > 50)
    {
        return BadRequest(new
        {
            message = "Los campos no deben superar los 50 caracteres."
        });
    }

    // Validar rol
    if (model.RolId != 1 &&
        model.RolId != 2 &&
        model.RolId != 3)
    {
        return BadRequest(new
        {
            message = "El rol seleccionado no es válido."
        });
    }

    // Buscar usuario por su identificador interno
    var usuario = await _context.Usuarios
        .FirstOrDefaultAsync(u => u.UsuarioId == id);

    if (usuario == null)
    {
        return NotFound(new
        {
            message = "El usuario no existe."
        });
    }

    // Evitar que un administrador cambie su propio rol
    if (usuario.UsuarioId == administradorId &&
        usuario.RolId != model.RolId)
    {
        return BadRequest(new
        {
            message = "No puedes modificar tu propio rol."
        });
    }

    // Evitar que el sistema se quede sin administradores activos
    if (usuario.RolId == 1 &&
        model.RolId != 1 &&
        usuario.Activo)
    {
        var existeOtroAdministrador =
            await _context.Usuarios.AnyAsync(u =>
                u.UsuarioId != usuario.UsuarioId &&
                u.RolId == 1 &&
                u.Activo);

        if (!existeOtroAdministrador)
        {
            return Conflict(new
            {
                message = "Debe existir al menos un administrador activo."
            });
        }
    }

    // Preparar los nuevos datos
    var nombres = model.Nombres.Trim();
    var apellidoPaterno = model.ApellidoPaterno.Trim();

    var apellidoMaterno =
        string.IsNullOrWhiteSpace(model.ApellidoMaterno)
            ? null
            : model.ApellidoMaterno.Trim();

    var puesto =
        string.IsNullOrWhiteSpace(model.Puesto)
            ? null
            : model.Puesto.Trim();

    // Identificar campos modificados
    var cambios = new List<string>();

    if (usuario.Nombres != nombres)
        cambios.Add("Nombres");

    if (usuario.ApellidoPaterno != apellidoPaterno)
        cambios.Add("Apellido paterno");

    if (usuario.ApellidoMaterno != apellidoMaterno)
        cambios.Add("Apellido materno");

    if (usuario.Puesto != puesto)
        cambios.Add("Puesto");

    if (usuario.RolId != model.RolId)
        cambios.Add("Rol");

    // Evitar registrar movimientos sin modificaciones
    if (cambios.Count == 0)
    {
        return Ok(new
        {
            success = true,
            message = "No se realizaron modificaciones."
        });
    }

    // Actualizar datos
    usuario.Nombres = nombres;
    usuario.ApellidoPaterno = apellidoPaterno;
    usuario.ApellidoMaterno = apellidoMaterno;
    usuario.Puesto = puesto;
    if (usuario.RolId != model.RolId)
{
    usuario.SelloSesion = Guid.NewGuid();
}

usuario.RolId = model.RolId;

    // Registrar movimiento de auditoría
    var auditoria = new AuditoriaUsuario
    {
        UsuarioActorId = administradorId,

        UsuarioObjetivoId = usuario.UsuarioId,

        Accion = "EDICION",

        Detalle = "Campos modificados: " +
                  string.Join(", ", cambios)
    };

    _context.AuditoriaUsuarios.Add(auditoria);

    // Guardar edición y auditoría
    await _context.SaveChangesAsync();

    await transaccion.CommitAsync();

    return Ok(new
    {
        success = true,
        message = "Usuario actualizado correctamente."
    });
}

[HttpPut("{id:int}/estado")]
[ValidateAntiForgeryToken]
public async Task<IActionResult> CambiarEstadoUsuario(
    int id,
    [FromBody] CambiarEstadoUsuarioRequest model)
{
    // Iniciar transacción
    await using var transaccion =
        await _context.Database.BeginTransactionAsync(
            System.Data.IsolationLevel.Serializable);

    // Validar permisos administrativos
    if (!await AdministradorAutorizadoAsync())
    {
        return Forbid();
    }

    // Identificar al administrador autenticado
    var identificador = User.FindFirstValue(
        ClaimTypes.NameIdentifier);

    if (!int.TryParse(identificador, out int administradorId))
    {
        return Unauthorized();
    }

    // Validar que se proporcione un estado
    if (!model.Activo.HasValue)
    {
        return BadRequest(new
        {
            message = "Debes proporcionar un estado válido."
        });
    }

    bool nuevoEstado = model.Activo.Value;

    // Buscar usuario
    var usuario = await _context.Usuarios
        .FirstOrDefaultAsync(u => u.UsuarioId == id);

    if (usuario == null)
    {
        return NotFound(new
        {
            message = "El usuario no existe."
        });
    }

    // Evitar operaciones innecesarias
    if (usuario.Activo == nuevoEstado)
    {
        return Ok(new
        {
            success = true,
            message = "El usuario ya tiene el estado solicitado."
        });
    }

    // Impedir que el administrador desactive su propia cuenta
    if (!nuevoEstado &&
        usuario.UsuarioId == administradorId)
    {
        return BadRequest(new
        {
            message = "No puedes desactivar tu propia cuenta."
        });
    }

    // Proteger al último administrador activo
    if (!nuevoEstado && usuario.RolId == 1)
    {
        var existeOtroAdministrador =
            await _context.Usuarios.AnyAsync(u =>
                u.UsuarioId != usuario.UsuarioId &&
                u.RolId == 1 &&
                u.Activo);

        if (!existeOtroAdministrador)
        {
            return Conflict(new
            {
                message = "Debe existir al menos un administrador activo."
            });
        }
    }

    // Actualizar estado
    usuario.Activo = nuevoEstado;

    // Invalidar sesiones anteriores
    usuario.SelloSesion = Guid.NewGuid();

    // Registrar auditoría
    var auditoria = new AuditoriaUsuario
    {
        UsuarioActorId = administradorId,

        UsuarioObjetivoId = usuario.UsuarioId,

        Accion = nuevoEstado
            ? "REACTIVACION"
            : "DESACTIVACION",

        Detalle = nuevoEstado
            ? "Cuenta reactivada por un administrador."
            : "Cuenta desactivada por un administrador."
    };

    _context.AuditoriaUsuarios.Add(auditoria);

    // Guardar cambios y auditoría
    await _context.SaveChangesAsync();

    await transaccion.CommitAsync();

    return Ok(new
    {
        success = true,

        message = nuevoEstado
            ? "Usuario reactivado correctamente."
            : "Usuario desactivado correctamente."
    });
}

public class CambiarEstadoUsuarioRequest
{
    public bool? Activo { get; set; }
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

    public class EditarUsuarioRequest
    {
        public string Nombres { get; set; } = string.Empty;

        public string ApellidoPaterno { get; set; } = string.Empty;

        public string? ApellidoMaterno { get; set; }

        public string? Puesto { get; set; }

        public int RolId { get; set; }
    }
}