-- Primer script usado  para agregar actualizaciones en el login de usuarios.
USE [demo_web];
GO

SET XACT_ABORT ON;

BEGIN TRY

    BEGIN TRANSACTION;

    -- Verificar la base de datos
    IF DB_NAME() <> 'demo_web'
        THROW 50001, 'Base de datos incorrecta.', 1;

    -- Agregar campos de seguridad
    ALTER TABLE dbo.usuarios
    ADD
        password_hash VARCHAR(255) NULL,

        activo BIT NOT NULL
            CONSTRAINT DF_usuarios_activo DEFAULT (1),

        requiere_cambio_password BIT NOT NULL
            CONSTRAINT DF_usuarios_cambio_password DEFAULT (1);

    -- Evitar números de nómina duplicados
    ALTER TABLE dbo.usuarios
    ADD CONSTRAINT UQ_usuarios_nomina_id
        UNIQUE (nomina_id);

    COMMIT TRANSACTION;

    PRINT 'Actualizacion de usuarios completada correctamente.';

END TRY
BEGIN CATCH

    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;

    THROW;

END CATCH;