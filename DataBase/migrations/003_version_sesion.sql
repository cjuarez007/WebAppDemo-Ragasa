USE demo_web;
GO

IF COL_LENGTH('dbo.usuarios', 'sello_sesion') IS NULL
BEGIN

    ALTER TABLE dbo.usuarios
    ADD sello_sesion UNIQUEIDENTIFIER NOT NULL
        CONSTRAINT DF_usuarios_sello_sesion
        DEFAULT NEWID();

END;
GO