using System;

namespace Backend.Models;

public partial class AuditoriaUsuario
{
    public long AuditoriaId { get; set; }

    public int UsuarioActorId { get; set; }

    public int UsuarioObjetivoId { get; set; }

    public string Accion { get; set; } = null!;

    public DateTime FechaUtc { get; set; }

    public string? Detalle { get; set; }
}