using System;
using System.Collections.Generic;
using Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace Backend.Data;

public partial class DBC_usuarios : DbContext
{
    public DBC_usuarios()
    {
    }

    public DBC_usuarios(DbContextOptions<DBC_usuarios> options)
        : base(options)
    {
    }

    public virtual DbSet<Usuario> Usuarios { get; set; }
    public virtual DbSet<AuditoriaUsuario> AuditoriaUsuarios { get; set; }

    //protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
    //    #warning To protect potentially sensitive information in your connection string, you should move it out of source code. You can avoid scaffolding the connection string by using the Name= syntax to read it from configuration - see https://go.microsoft.com/fwlink/?linkid=2131148. For more guidance on storing connection strings, see https://go.microsoft.com/fwlink/?LinkId=723263.
    //    => optionsBuilder.UseSqlServer("Server=DESKTOP-KC7649P\\ALEXSIS007;Database=demo_web;Trusted_Connection=True;TrustServerCertificate=True");

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Usuario>(entity =>
        {
            entity.HasKey(e => e.UsuarioId).HasName("PK__usuarios__2ED7D2AF4C403773");

            entity.ToTable("usuarios");

            entity.Property(e => e.UsuarioId).HasColumnName("usuario_id");
            entity.Property(e => e.ApellidoMaterno)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("apellido_materno");
            entity.Property(e => e.ApellidoPaterno)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("apellido_paterno");
            entity.Property(e => e.Nombres)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("nombres");
            entity.Property(e => e.NominaId).HasColumnName("nomina_id");
            entity.Property(e => e.Password)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("password");
            entity.Property(e => e.Puesto)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("puesto");
            entity.Property(e => e.RolId).HasColumnName("rol_id");

            entity.Property(e => e.PasswordHash)
                .HasMaxLength(255)
                .IsUnicode(false)
                .HasColumnName("password_hash");

            entity.Property(e => e.Activo)
                .HasColumnName("activo");

            entity.Property(e => e.RequiereCambioPassword)
                .HasColumnName("requiere_cambio_password");

                entity.Property(e => e.SelloSesion)
                .HasColumnName("sello_sesion")
                .HasDefaultValueSql("NEWID()");
        });

        modelBuilder.Entity<AuditoriaUsuario>(entity =>
{
    entity.ToTable("auditoria_usuarios", "dbo");

    entity.HasKey(e => e.AuditoriaId)
        .HasName("PK_auditoria_usuarios");

    entity.Property(e => e.AuditoriaId)
        .HasColumnName("auditoria_id")
        .ValueGeneratedOnAdd();

    entity.Property(e => e.UsuarioActorId)
        .HasColumnName("usuario_actor_id");

    entity.Property(e => e.UsuarioObjetivoId)
        .HasColumnName("usuario_objetivo_id");

    entity.Property(e => e.Accion)
        .IsRequired()
        .HasMaxLength(30)
        .IsUnicode(false)
        .HasColumnName("accion");

    entity.Property(e => e.FechaUtc)
        .HasColumnType("datetime2(3)")
        .HasDefaultValueSql("SYSUTCDATETIME()")
        .HasColumnName("fecha_utc");

    entity.Property(e => e.Detalle)
        .HasMaxLength(500)
        .HasColumnName("detalle");

    // Relación con el usuario que realiza la acción
    entity.HasOne<Usuario>()
        .WithMany()
        .HasForeignKey(e => e.UsuarioActorId)
        .OnDelete(DeleteBehavior.NoAction)
        .HasConstraintName("FK_auditoria_actor");

    // Relación con el usuario afectado
    entity.HasOne<Usuario>()
        .WithMany()
        .HasForeignKey(e => e.UsuarioObjetivoId)
        .OnDelete(DeleteBehavior.NoAction)
        .HasConstraintName("FK_auditoria_objetivo");
});

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
