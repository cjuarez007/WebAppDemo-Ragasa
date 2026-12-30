USE demo_web;
GO

SET XACT_ABORT ON;

BEGIN TRY

    BEGIN TRANSACTION;

    IF OBJECT_ID('dbo.auditoria_usuarios', 'U') IS NULL
    BEGIN

        CREATE TABLE dbo.auditoria_usuarios
        (
            auditoria_id BIGINT IDENTITY(1,1) NOT NULL,

            usuario_actor_id INT NOT NULL,

            usuario_objetivo_id INT NOT NULL,

            accion VARCHAR(30) NOT NULL,

            fecha_utc DATETIME2(3) NOT NULL
                CONSTRAINT DF_auditoria_fecha
                DEFAULT SYSUTCDATETIME(),

            detalle NVARCHAR(500) NULL,

            CONSTRAINT PK_auditoria_usuarios
                PRIMARY KEY (auditoria_id),

            CONSTRAINT FK_auditoria_actor
                FOREIGN KEY (usuario_actor_id)
                REFERENCES dbo.usuarios(usuario_id),

            CONSTRAINT FK_auditoria_objetivo
                FOREIGN KEY (usuario_objetivo_id)
                REFERENCES dbo.usuarios(usuario_id)
        );

        CREATE INDEX IX_auditoria_fecha
            ON dbo.auditoria_usuarios (fecha_utc DESC);

        CREATE INDEX IX_auditoria_objetivo
            ON dbo.auditoria_usuarios (usuario_objetivo_id);

        PRINT 'Tabla de auditoria creada correctamente.';

    END
    ELSE
    BEGIN

        PRINT 'La tabla de auditoria ya existe.';

    END;

    COMMIT TRANSACTION;

END TRY

BEGIN CATCH

    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;

    THROW;

END CATCH;