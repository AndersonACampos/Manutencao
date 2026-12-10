using System.Security.Cryptography;

namespace HistCar.Api;

public static class PasswordHasher
{
    private const int SaltSize = 32;
    private const int HashSize = 32;
    private const int Iterations = 600000;

    public static byte[] Hash(string password)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(password);
        var salt = RandomNumberGenerator.GetBytes(SaltSize);
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, Iterations, HashAlgorithmName.SHA256, HashSize);
        var result = new byte[1 + SaltSize + HashSize];
        result[0] = 1;
        salt.CopyTo(result, 1);
        hash.CopyTo(result, 1 + SaltSize);
        return result;
    }

    public static bool Verify(string password, byte[] stored)
    {
        if (stored.Length != 1 + SaltSize + HashSize || stored[0] != 1)
            return false;

        var salt = stored[1..(1 + SaltSize)];
        var expected = stored[(1 + SaltSize)..];
        var actual = Rfc2898DeriveBytes.Pbkdf2(password, salt, Iterations, HashAlgorithmName.SHA256, HashSize);
        return CryptographicOperations.FixedTimeEquals(actual, expected);
    }
}
