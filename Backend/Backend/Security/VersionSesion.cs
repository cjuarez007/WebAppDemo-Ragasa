using System.Security.Cryptography;
using System.Text;

namespace Backend.Security
{
    public static class VersionSesion
    {
        public const string NombreClaim = "ragasa:version_sesion";

        public static string DesdeHash(string passwordHash)
        {
            return Convert.ToHexString(
                SHA256.HashData(
                    Encoding.UTF8.GetBytes(passwordHash)));
        }
    }
}