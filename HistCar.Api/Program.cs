using System.Security.Claims;
using System.Text.RegularExpressions;
using HistCar.Api;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Data.SqlClient;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddSingleton<Database>();
builder.Services.AddAntiforgery();
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "HistCar.Auth";
        options.Cookie.HttpOnly = true;
        options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
        options.Cookie.SameSite = SameSiteMode.Strict;
        options.SlidingExpiration = true;
        options.ExpireTimeSpan = TimeSpan.FromHours(8);
        options.Events.OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        };
        options.Events.OnRedirectToAccessDenied = context =>
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        };
    });
builder.Services.AddAuthorization();
builder.Services.AddRateLimiter(options =>
{
    options.AddFixedWindowLimiter("auth", limiter =>
    {
        limiter.PermitLimit = 10;
        limiter.Window = TimeSpan.FromMinutes(10);
        limiter.QueueLimit = 0;
    });
    options.AddFixedWindowLimiter("api", limiter =>
    {
        limiter.PermitLimit = 120;
        limiter.Window = TimeSpan.FromMinutes(1);
        limiter.QueueLimit = 0;
    });
});

var app = builder.Build();

app.UseHttpsRedirection();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["Permissions-Policy"] = "camera=(), geolocation=(), microphone=()";
    context.Response.Headers["Content-Security-Policy"] =
        "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";
    await next();
});

app.UseDefaultFiles();
app.UseStaticFiles();

static IResult ValidationError(string message) =>
    Results.Json(new ApiError("VALIDATION_ERROR", message), statusCode: 400);

static int AccountId(ClaimsPrincipal user)
{
    var value = user.FindFirstValue(ClaimTypes.NameIdentifier);
    return int.TryParse(value, out var id) ? id : 0;
}

static async Task<bool> ValidateVehicleOwner(Database db, int vehicleId, int accountId)
{
    await using var connection = await db.OpenConnectionAsync();
    await using var command = connection.CreateCommand();
    command.CommandText = "SELECT COUNT(*) FROM vehicle.Vehicle WHERE VehicleId=@VehicleId AND AccountId=@AccountId;";
    command.Parameters.AddWithValue("@VehicleId", vehicleId);
    command.Parameters.AddWithValue("@AccountId", accountId);
    var count = (int)(await command.ExecuteScalarAsync() ?? 0);
    return count == 1;
}

app.MapPost("/api/auth/register", async (RegisterRequest request, Database db, HttpContext http, CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(request.UserName) || request.UserName.Length > 100 ||
        string.IsNullOrWhiteSpace(request.Email) || request.Email.Length > 320 ||
        string.IsNullOrWhiteSpace(request.Password) || request.Password.Length < 10)
        return ValidationError("Dados de cadastro inválidos.");

    if (!Regex.IsMatch(request.Email, @"^[^@\s]+@[^@\s]+\.[^@\s]+$"))
        return ValidationError("E-mail inválido.");

    await using var connection = await db.OpenConnectionAsync(ct);
    await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync(ct);

    await using (var duplicate = connection.CreateCommand())
    {
        duplicate.Transaction = transaction;
        duplicate.CommandText = "SELECT COUNT(*) FROM [user].[Account] WHERE UserName=@UserName OR Email=@Email;";
        duplicate.Parameters.AddWithValue("@UserName", request.UserName.Trim());
        duplicate.Parameters.AddWithValue("@Email", request.Email.Trim().ToLowerInvariant());
        if ((int)(await duplicate.ExecuteScalarAsync(ct) ?? 0) > 0)
            return Results.Json(new ApiError("CONFLICT", "Usuário ou e-mail já cadastrado."), statusCode: 409);
    }

    int accountId;
    await using (var insert = connection.CreateCommand())
    {
        insert.Transaction = transaction;
        insert.CommandText = """
            INSERT INTO [user].[Account] (UserName, Email, PasswordHash, IsActive, CreatedAt)
            OUTPUT INSERTED.AccountId
            VALUES (@UserName, @Email, @PasswordHash, 1, SYSUTCDATETIME());
            """;
        insert.Parameters.AddWithValue("@UserName", request.UserName.Trim());
        insert.Parameters.AddWithValue("@Email", request.Email.Trim().ToLowerInvariant());
        insert.Parameters.Add("@PasswordHash", System.Data.SqlDbType.VarBinary, 512).Value = PasswordHasher.Hash(request.Password);
        accountId = (int)(await insert.ExecuteScalarAsync(ct) ?? 0);
    }

    await using (var person = connection.CreateCommand())
    {
        person.Transaction = transaction;
        person.CommandText = """
            INSERT INTO [user].[Person] (AccountId, FullName, CreatedAt)
            VALUES (@AccountId, @FullName, SYSUTCDATETIME());
            """;
        person.Parameters.AddWithValue("@AccountId", accountId);
        person.Parameters.AddWithValue("@FullName",
            string.IsNullOrWhiteSpace(request.FullName) ? request.UserName.Trim() : request.FullName.Trim());
        await person.ExecuteNonQueryAsync(ct);
    }

    await using (var role = connection.CreateCommand())
    {
        role.Transaction = transaction;
        role.CommandText = """
            IF EXISTS (SELECT 1 FROM [user].[Role] WHERE RoleName=N'User')
                INSERT INTO [user].[AccountRole] (AccountId, RoleId)
                SELECT @AccountId, RoleId FROM [user].[Role] WHERE RoleName=N'User';
            """;
        role.Parameters.AddWithValue("@AccountId", accountId);
        await role.ExecuteNonQueryAsync(ct);
    }

    await transaction.CommitAsync(ct);

    var principal = new ClaimsPrincipal(new ClaimsIdentity(
        [new Claim(ClaimTypes.NameIdentifier, accountId.ToString()),
         new Claim(ClaimTypes.Name, request.UserName.Trim())],
        CookieAuthenticationDefaults.AuthenticationScheme));
    await http.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, principal);
    return Results.Json(new { accountId, userName = request.UserName.Trim() });
}).RequireRateLimiting("auth");

app.MapPost("/api/auth/login", async (LoginRequest request, Database db, HttpContext http, CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(request.Login) || string.IsNullOrWhiteSpace(request.Password))
        return ValidationError("Credenciais inválidas.");

    await using var connection = await db.OpenConnectionAsync(ct);
    await using var command = connection.CreateCommand();
    command.CommandText = """
        SELECT TOP 1 AccountId, UserName, PasswordHash, IsActive
        FROM [user].[Account]
        WHERE UserName=@Login OR Email=@Login;
        """;
    command.Parameters.AddWithValue("@Login", request.Login.Trim());
    await using var reader = await command.ExecuteReaderAsync(ct);
    if (!await reader.ReadAsync(ct))
        return Results.Json(new ApiError("UNAUTHORIZED", "Usuário ou senha inválidos."), statusCode: 401);

    var accountId = reader.GetInt32(0);
    var userName = reader.GetString(1);
    var passwordHash = (byte[])reader["PasswordHash"];
    var active = reader.GetBoolean(3);
    if (!active || !PasswordHasher.Verify(request.Password, passwordHash))
        return Results.Json(new ApiError("UNAUTHORIZED", "Usuário ou senha inválidos."), statusCode: 401);

    var principal = new ClaimsPrincipal(new ClaimsIdentity(
        [new Claim(ClaimTypes.NameIdentifier, accountId.ToString()),
         new Claim(ClaimTypes.Name, userName)],
        CookieAuthenticationDefaults.AuthenticationScheme));
    await http.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, principal);
    return Results.Ok(new { accountId, userName });
}).RequireRateLimiting("auth");

app.MapPost("/api/auth/logout", async (HttpContext http) =>
{
    await http.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
    return Results.NoContent();
}).RequireAuthorization();

app.MapGet("/api/auth/me", (ClaimsPrincipal user) =>
{
    var id = AccountId(user);
    return id == 0 ? Results.Unauthorized() : Results.Ok(new
    {
        accountId = id,
        userName = user.Identity?.Name
    });
}).RequireAuthorization();

app.MapGet("/api/profile", async (Database db, ClaimsPrincipal user, CancellationToken ct) =>
{
    var accountId = AccountId(user);
    await using var connection = await db.OpenConnectionAsync(ct);
    await using var command = connection.CreateCommand();
    command.CommandText = """
        SELECT a.AccountId, a.UserName, a.Email,
               p.FullName, p.PreferredName, p.BirthDate,
               ph.CountryCode, ph.AreaCode, ph.PhoneNumber
        FROM [user].[Account] a
        LEFT JOIN [user].[Person] p ON p.AccountId=a.AccountId
        OUTER APPLY (
            SELECT TOP 1 ap.PhoneId
            FROM [user].[AccountPhone] ap
            WHERE ap.AccountId=a.AccountId AND ap.IsPrimary=1
            ORDER BY ap.CreatedAt DESC
        ) primaryPhone
        LEFT JOIN [user].[Phone] ph ON ph.PhoneId=primaryPhone.PhoneId
        WHERE a.AccountId=@AccountId;
        """;
    command.Parameters.AddWithValue("@AccountId", accountId);
    await using var reader = await command.ExecuteReaderAsync(ct);
    if (!await reader.ReadAsync(ct)) return Results.NotFound();
    return Results.Ok(new
    {
        accountId = reader.GetInt32(0),
        userName = reader.GetString(1),
        email = reader.GetString(2),
        fullName = reader.IsDBNull(3) ? "" : reader.GetString(3),
        preferredName = reader.IsDBNull(4) ? null : reader.GetString(4),
        birthDate = reader.IsDBNull(5) ? null : reader.GetDateTime(5).ToString("yyyy-MM-dd"),
        phone = reader.IsDBNull(8)
            ? null
            : $"({reader.GetString(7)}) {reader.GetString(8)}"
    });
}).RequireAuthorization();

app.MapPut("/api/profile", async (ProfileRequest request, Database db, ClaimsPrincipal user, CancellationToken ct) =>
{
    var accountId = AccountId(user);
    if (string.IsNullOrWhiteSpace(request.FullName) || request.FullName.Length > 200)
        return ValidationError("Nome completo inválido.");
    if (string.IsNullOrWhiteSpace(request.Email) || request.Email.Length > 320 ||
        !Regex.IsMatch(request.Email, @"^[^@\s]+@[^@\s]+\.[^@\s]+$"))
        return ValidationError("E-mail inválido.");
    if (!string.IsNullOrWhiteSpace(request.Phone))
    {
        var phoneDigits = Regex.Replace(request.Phone, @"\D", "");
        if (phoneDigits.Length is not (10 or 11))
            return ValidationError("Telefone celular inválido.");
    }

    await using var connection = await db.OpenConnectionAsync(ct);
    await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync(ct);
    await using (var updateAccount = connection.CreateCommand())
    {
        updateAccount.Transaction = transaction;
        updateAccount.CommandText = """
            UPDATE [user].[Account]
            SET Email=@Email, UpdatedAt=SYSUTCDATETIME()
            WHERE AccountId=@AccountId;
            """;
        updateAccount.Parameters.AddWithValue("@Email",
            string.IsNullOrWhiteSpace(request.Email) ? DBNull.Value : request.Email.Trim().ToLowerInvariant());
        updateAccount.Parameters.AddWithValue("@AccountId", accountId);
        await updateAccount.ExecuteNonQueryAsync(ct);
    }
    await using (var updatePerson = connection.CreateCommand())
    {
        updatePerson.Transaction = transaction;
        updatePerson.CommandText = """
            UPDATE [user].[Person]
            SET FullName=@FullName, PreferredName=@PreferredName, BirthDate=@BirthDate, UpdatedAt=SYSUTCDATETIME()
            WHERE AccountId=@AccountId;
            """;
        updatePerson.Parameters.AddWithValue("@FullName", request.FullName.Trim());
        updatePerson.Parameters.AddWithValue("@PreferredName", (object?)request.PreferredName?.Trim() ?? DBNull.Value);
        updatePerson.Parameters.AddWithValue("@BirthDate", (object?)request.BirthDate ?? DBNull.Value);
        updatePerson.Parameters.AddWithValue("@AccountId", accountId);
        await updatePerson.ExecuteNonQueryAsync(ct);
    }

    if (!string.IsNullOrWhiteSpace(request.Phone))
    {
        var digits = Regex.Replace(request.Phone, @"\D", "");
        if (digits.Length is 10 or 11)
        {
            var areaCode = digits[..2];
            var phoneNumber = digits[2..];

            await using var phoneCommand = connection.CreateCommand();
            phoneCommand.Transaction = transaction;
            phoneCommand.CommandText = """
                DECLARE @PhoneId int;
                SELECT TOP 1 @PhoneId=ap.PhoneId
                FROM [user].[AccountPhone] ap
                WHERE ap.AccountId=@AccountId AND ap.IsPrimary=1;

                IF @PhoneId IS NULL
                BEGIN
                    INSERT INTO [user].[Phone]
                        (PhoneType, CountryCode, AreaCode, PhoneNumber, IsVerified, CreatedAt)
                    OUTPUT INSERTED.PhoneId
                    VALUES
                        (N'Celular', N'+55', @AreaCode, @PhoneNumber, 0, SYSUTCDATETIME());

                    SET @PhoneId=CONVERT(int, @@IDENTITY);
                    INSERT INTO [user].[AccountPhone] (AccountId, PhoneId, IsPrimary, CreatedAt)
                    VALUES (@AccountId, @PhoneId, 1, SYSUTCDATETIME());
                END
                ELSE
                BEGIN
                    UPDATE [user].[Phone]
                    SET PhoneType=N'Celular',
                        CountryCode=N'+55',
                        AreaCode=@AreaCode,
                        PhoneNumber=@PhoneNumber,
                        UpdatedAt=SYSUTCDATETIME()
                    WHERE PhoneId=@PhoneId;
                END
                """;
            phoneCommand.Parameters.AddWithValue("@AccountId", accountId);
            phoneCommand.Parameters.AddWithValue("@AreaCode", areaCode);
            phoneCommand.Parameters.AddWithValue("@PhoneNumber", phoneNumber);
            await phoneCommand.ExecuteNonQueryAsync(ct);
        }
    }

    await transaction.CommitAsync(ct);
    return Results.NoContent();
}).RequireAuthorization();

app.MapGet("/api/vehicles", async (Database db, ClaimsPrincipal user, CancellationToken ct) =>
{
    var accountId = AccountId(user);
    await using var connection = await db.OpenConnectionAsync(ct);
    await using var command = connection.CreateCommand();
    command.CommandText = """
        SELECT VehicleId, Make, Model, Version, ManufactureYear, ModelYear,
               Plate, Vin, Color, CurrentMileageKm, IsActive
        FROM vehicle.Vehicle
        WHERE AccountId=@AccountId
        ORDER BY VehicleId DESC;
        """;
    command.Parameters.AddWithValue("@AccountId", accountId);
    await using var reader = await command.ExecuteReaderAsync(ct);
    var vehicles = new List<object>();
    while (await reader.ReadAsync(ct))
    {
        vehicles.Add(new
        {
            vehicleId = reader.GetInt32(0),
            make = reader.GetString(1),
            model = reader.GetString(2),
            version = reader.IsDBNull(3) ? null : reader.GetString(3),
            manufactureYear = reader.IsDBNull(4) ? null : (int?)reader.GetInt16(4),
            modelYear = reader.IsDBNull(5) ? null : (int?)reader.GetInt16(5),
            plate = reader.IsDBNull(6) ? null : reader.GetString(6),
            vin = reader.IsDBNull(7) ? null : reader.GetString(7),
            color = reader.IsDBNull(8) ? null : reader.GetString(8),
            mileage = reader.GetDecimal(9),
            isActive = reader.GetBoolean(10)
        });
    }
    return Results.Ok(vehicles);
}).RequireAuthorization();

app.MapPost("/api/vehicles", async (VehicleRequest request, Database db, ClaimsPrincipal user, CancellationToken ct) =>
{
    var accountId = AccountId(user);
    if (string.IsNullOrWhiteSpace(request.Make) || string.IsNullOrWhiteSpace(request.Model) ||
        request.Make.Length > 100 || request.Model.Length > 100 || request.Mileage < 0 ||
        request.ModelYear is < 1886 or > 2200 || request.ManufactureYear is < 1886 or > 2200)
        return ValidationError("Dados do veículo inválidos.");

    await using var connection = await db.OpenConnectionAsync(ct);
    await using var command = connection.CreateCommand();
    command.CommandText = """
        INSERT INTO vehicle.Vehicle
            (AccountId, Make, Model, Version, ManufactureYear, ModelYear, Plate, Vin, Color, CurrentMileageKm, IsActive, CreatedAt)
        OUTPUT INSERTED.VehicleId
        VALUES
            (@AccountId, @Make, @Model, @Version, @ManufactureYear, @ModelYear, @Plate, @Vin, @Color, @Mileage, @IsActive, SYSUTCDATETIME());
        """;
    command.Parameters.AddWithValue("@AccountId", accountId);
    command.Parameters.AddWithValue("@Make", request.Make.Trim());
    command.Parameters.AddWithValue("@Model", request.Model.Trim());
    command.Parameters.AddWithValue("@Version", (object?)request.Version?.Trim() ?? DBNull.Value);
    command.Parameters.AddWithValue("@ManufactureYear", (object?)request.ManufactureYear ?? DBNull.Value);
    command.Parameters.AddWithValue("@ModelYear", (object?)request.ModelYear ?? DBNull.Value);
    command.Parameters.AddWithValue("@Plate", (object?)request.Plate?.Trim().ToUpperInvariant() ?? DBNull.Value);
    command.Parameters.AddWithValue("@Vin", (object?)request.Vin?.Trim().ToUpperInvariant() ?? DBNull.Value);
    command.Parameters.AddWithValue("@Color", (object?)request.Color?.Trim() ?? DBNull.Value);
    command.Parameters.AddWithValue("@Mileage", request.Mileage);
    command.Parameters.AddWithValue("@IsActive", request.IsActive);
    var vehicleId = (int)(await command.ExecuteScalarAsync(ct) ?? 0);
    return Results.Created($"/api/vehicles/{vehicleId}", new { vehicleId });
}).RequireAuthorization();

app.MapPut("/api/vehicles/{vehicleId:int}", async (int vehicleId, VehicleRequest request, Database db, ClaimsPrincipal user, CancellationToken ct) =>
{
    var accountId = AccountId(user);
    if (!await ValidateVehicleOwner(db, vehicleId, accountId))
        return Results.Forbid();
    if (string.IsNullOrWhiteSpace(request.Make) || string.IsNullOrWhiteSpace(request.Model) || request.Mileage < 0)
        return ValidationError("Dados do veículo inválidos.");

    await using var connection = await db.OpenConnectionAsync(ct);
    await using var command = connection.CreateCommand();
    command.CommandText = """
        UPDATE vehicle.Vehicle
        SET Make=@Make, Model=@Model, Version=@Version,
            ManufactureYear=@ManufactureYear, ModelYear=@ModelYear,
            Plate=@Plate, Vin=@Vin, Color=@Color,
            CurrentMileageKm=@Mileage, IsActive=@IsActive, UpdatedAt=SYSUTCDATETIME()
        WHERE VehicleId=@VehicleId AND AccountId=@AccountId;
        """;
    command.Parameters.AddWithValue("@VehicleId", vehicleId);
    command.Parameters.AddWithValue("@AccountId", accountId);
    command.Parameters.AddWithValue("@Make", request.Make.Trim());
    command.Parameters.AddWithValue("@Model", request.Model.Trim());
    command.Parameters.AddWithValue("@Version", (object?)request.Version?.Trim() ?? DBNull.Value);
    command.Parameters.AddWithValue("@ManufactureYear", (object?)request.ManufactureYear ?? DBNull.Value);
    command.Parameters.AddWithValue("@ModelYear", (object?)request.ModelYear ?? DBNull.Value);
    command.Parameters.AddWithValue("@Plate", (object?)request.Plate?.Trim().ToUpperInvariant() ?? DBNull.Value);
    command.Parameters.AddWithValue("@Vin", (object?)request.Vin?.Trim().ToUpperInvariant() ?? DBNull.Value);
    command.Parameters.AddWithValue("@Color", (object?)request.Color?.Trim() ?? DBNull.Value);
    command.Parameters.AddWithValue("@Mileage", request.Mileage);
    command.Parameters.AddWithValue("@IsActive", request.IsActive);
    await command.ExecuteNonQueryAsync(ct);
    return Results.NoContent();
}).RequireAuthorization();

app.MapDelete("/api/vehicles/{vehicleId:int}", async (int vehicleId, Database db, ClaimsPrincipal user, CancellationToken ct) =>
{
    var accountId = AccountId(user);
    await using var connection = await db.OpenConnectionAsync(ct);
    await using var command = connection.CreateCommand();
    command.CommandText = """
        UPDATE vehicle.Vehicle
        SET IsActive=0, UpdatedAt=SYSUTCDATETIME()
        WHERE VehicleId=@VehicleId AND AccountId=@AccountId;
        SELECT @@ROWCOUNT;
        """;
    command.Parameters.AddWithValue("@VehicleId", vehicleId);
    command.Parameters.AddWithValue("@AccountId", accountId);
    var affected = (int)(await command.ExecuteScalarAsync(ct) ?? 0);
    return affected == 1 ? Results.NoContent() : Results.NotFound();
}).RequireAuthorization();

app.MapGet("/api/maintenance", async (int? vehicleId, Database db, ClaimsPrincipal user, CancellationToken ct) =>
{
    var accountId = AccountId(user);
    await using var connection = await db.OpenConnectionAsync(ct);
    await using var command = connection.CreateCommand();
    command.CommandText = """
        SELECT m.MaintenanceId, m.VehicleId, m.ServiceCenterId, m.MaintenanceDate,
               m.OdometerKm, m.MaintenanceType, m.Description, m.LaborCost,
               m.OtherCost, m.Notes, sc.Name,
               COALESCE((SELECT SUM(p.TotalCost)
                         FROM vehicle.MaintenancePart p
                         WHERE p.MaintenanceId=m.MaintenanceId), 0)
        FROM vehicle.Maintenance m
        JOIN vehicle.Vehicle v ON v.VehicleId=m.VehicleId
        LEFT JOIN vehicle.ServiceCenter sc ON sc.ServiceCenterId=m.ServiceCenterId
        WHERE v.AccountId=@AccountId
          AND v.IsActive=1
          AND (@VehicleId IS NULL OR m.VehicleId=@VehicleId)
        ORDER BY m.MaintenanceDate DESC, m.MaintenanceId DESC;
        """;
    command.Parameters.AddWithValue("@AccountId", accountId);
    command.Parameters.AddWithValue("@VehicleId", (object?)vehicleId ?? DBNull.Value);
    await using var reader = await command.ExecuteReaderAsync(ct);
    var items = new List<object>();
    while (await reader.ReadAsync(ct))
    {
        items.Add(new
        {
            maintenanceId = reader.GetInt32(0),
            vehicleId = reader.GetInt32(1),
            serviceCenterId = reader.IsDBNull(2) ? null : (int?)reader.GetInt32(2),
            maintenanceDate = reader.GetDateTime(3).ToString("yyyy-MM-dd"),
            odometerKm = reader.GetDecimal(4),
            maintenanceType = reader.GetString(5),
            description = reader.IsDBNull(6) ? null : reader.GetString(6),
            laborCost = reader.GetDecimal(7),
            otherCost = reader.GetDecimal(8),
            notes = reader.IsDBNull(9) ? null : reader.GetString(9),
            serviceCenter = reader.IsDBNull(10) ? null : reader.GetString(10),
            partsCost = reader.GetDecimal(11)
        });
    }
    return Results.Ok(items);
}).RequireAuthorization();

app.MapGet("/api/maintenance/{maintenanceId:int}/parts", async (int maintenanceId, Database db, ClaimsPrincipal user, CancellationToken ct) =>
{
    var accountId = AccountId(user);
    await using var connection = await db.OpenConnectionAsync(ct);
    await using var command = connection.CreateCommand();
    command.CommandText = """
        SELECT mp.MaintenancePartId, mp.PartId, mp.Quantity, mp.UnitCost,
               mp.Discount, mp.Notes, p.PartName
        FROM vehicle.MaintenancePart mp
        JOIN vehicle.Maintenance m ON m.MaintenanceId=mp.MaintenanceId
        JOIN vehicle.Vehicle v ON v.VehicleId=m.VehicleId
        LEFT JOIN vehicle.Part p ON p.PartId=mp.PartId
        WHERE mp.MaintenanceId=@MaintenanceId
          AND v.AccountId=@AccountId
          AND v.IsActive=1
        ORDER BY mp.MaintenancePartId;
        """;
    command.Parameters.AddWithValue("@MaintenanceId", maintenanceId);
    command.Parameters.AddWithValue("@AccountId", accountId);
    await using var reader = await command.ExecuteReaderAsync(ct);
    var parts = new List<object>();
    while (await reader.ReadAsync(ct))
    {
        parts.Add(new
        {
            maintenancePartId = reader.GetInt32(0),
            partId = reader.IsDBNull(1) ? null : (int?)reader.GetInt32(1),
            quantity = reader.GetDecimal(2),
            unitCost = reader.GetDecimal(3),
            discount = reader.GetDecimal(4),
            notes = reader.IsDBNull(5) ? null : reader.GetString(5),
            partName = reader.IsDBNull(6) ? null : reader.GetString(6)
        });
    }
    return Results.Ok(parts);
}).RequireAuthorization();

app.MapPost("/api/maintenance", async (MaintenanceRequest request, Database db, ClaimsPrincipal user, CancellationToken ct) =>
{
    var accountId = AccountId(user);
    if (!await ValidateVehicleOwner(db, request.VehicleId, accountId))
        return Results.Forbid();
    await using (var activeCheck = await db.OpenConnectionAsync(ct))
    {
        await using var activeCommand = activeCheck.CreateCommand();
        activeCommand.CommandText = "SELECT COUNT(*) FROM vehicle.Vehicle WHERE VehicleId=@VehicleId AND AccountId=@AccountId AND IsActive=1;";
        activeCommand.Parameters.AddWithValue("@VehicleId", request.VehicleId);
        activeCommand.Parameters.AddWithValue("@AccountId", accountId);
        if ((int)(await activeCommand.ExecuteScalarAsync(ct) ?? 0) != 1)
            return Results.Json(new ApiError("VEHICLE_INACTIVE", "Veículo inativo não pode receber manutenção."), statusCode: 409);
    }
    if (request.OdometerKm < 0 || request.LaborCost < 0 || request.OtherCost < 0 ||
        request.PartsCost < 0 ||
        string.IsNullOrWhiteSpace(request.MaintenanceType) || request.MaintenanceType.Length > 100)
        return ValidationError("Dados da manutenção inválidos.");

    await using var connection = await db.OpenConnectionAsync(ct);
    int? serviceCenterId = request.ServiceCenterId;
    if (!string.IsNullOrWhiteSpace(request.ServiceCenterName))
    {
        await using var centerCommand = connection.CreateCommand();
        centerCommand.CommandText = """
            SELECT TOP 1 @ServiceCenterId=ServiceCenterId
            FROM vehicle.ServiceCenter
            WHERE Name=@Name;

            IF @ServiceCenterId IS NULL
            BEGIN
                INSERT INTO vehicle.ServiceCenter (Name, CreatedAt)
                VALUES (@Name, SYSUTCDATETIME());
                SET @ServiceCenterId=CONVERT(int, SCOPE_IDENTITY());
            END
            """;
        centerCommand.Parameters.Add("@ServiceCenterId", System.Data.SqlDbType.Int).Direction = System.Data.ParameterDirection.InputOutput;
        centerCommand.Parameters["@ServiceCenterId"].Value = DBNull.Value;
        centerCommand.Parameters.AddWithValue("@Name", request.ServiceCenterName.Trim());
        await centerCommand.ExecuteNonQueryAsync(ct);
        serviceCenterId = centerCommand.Parameters["@ServiceCenterId"].Value as int?;
    }

    await using var command = connection.CreateCommand();
    command.CommandText = """
        INSERT INTO vehicle.Maintenance
            (VehicleId, ServiceCenterId, MaintenanceDate, OdometerKm, MaintenanceType,
             Description, LaborCost, OtherCost, Notes, CreatedAt)
        OUTPUT INSERTED.MaintenanceId
        VALUES
            (@VehicleId, @ServiceCenterId, @MaintenanceDate, @OdometerKm, @MaintenanceType,
             @Description, @LaborCost, @OtherCost, @Notes, SYSUTCDATETIME());
        """;
    command.Parameters.AddWithValue("@VehicleId", request.VehicleId);
    command.Parameters.AddWithValue("@ServiceCenterId", (object?)serviceCenterId ?? DBNull.Value);
    command.Parameters.AddWithValue("@MaintenanceDate", request.MaintenanceDate.ToDateTime(TimeOnly.MinValue));
    command.Parameters.AddWithValue("@OdometerKm", request.OdometerKm);
    command.Parameters.AddWithValue("@MaintenanceType", request.MaintenanceType.Trim());
    command.Parameters.AddWithValue("@Description", (object?)request.Description?.Trim() ?? DBNull.Value);
    command.Parameters.AddWithValue("@LaborCost", request.LaborCost);
    command.Parameters.AddWithValue("@OtherCost", request.OtherCost);
    command.Parameters.AddWithValue("@Notes", (object?)request.Notes?.Trim() ?? DBNull.Value);
    var maintenanceId = (int)(await command.ExecuteScalarAsync(ct) ?? 0);

    if (request.Parts is { Count: > 0 })
    {
        foreach (var part in request.Parts)
        {
            if (part.Quantity <= 0 || part.UnitCost < 0)
                continue;
            var partName = part.Notes?.Trim();
            if (string.IsNullOrWhiteSpace(partName))
                continue;

            await using var partCommand = connection.CreateCommand();
            partCommand.CommandText = """
                DECLARE @PartId int;
                SELECT TOP 1 @PartId=PartId
                FROM vehicle.Part
                WHERE PartName=@PartName;

                IF @PartId IS NULL
                BEGIN
                    INSERT INTO vehicle.Part (PartName, Category, CreatedAt)
                    VALUES (@PartName, N'Diversos', SYSUTCDATETIME());
                    SET @PartId=CONVERT(int, SCOPE_IDENTITY());
                END

                INSERT INTO vehicle.MaintenancePart
                    (MaintenanceId, PartId, Quantity, UnitCost, Discount, Notes, CreatedAt)
                VALUES
                    (@MaintenanceId, @PartId, @Quantity, @UnitCost, @Discount, @Notes, SYSUTCDATETIME());
                """;
            partCommand.Parameters.AddWithValue("@MaintenanceId", maintenanceId);
            partCommand.Parameters.AddWithValue("@PartName", partName);
            partCommand.Parameters.AddWithValue("@Quantity", part.Quantity);
            partCommand.Parameters.AddWithValue("@UnitCost", part.UnitCost);
            partCommand.Parameters.AddWithValue("@Discount", part.Discount);
            partCommand.Parameters.AddWithValue("@Notes", partName);
            await partCommand.ExecuteNonQueryAsync(ct);
        }
    }
    else if (request.PartsCost > 0)
    {
        await using var fallbackCommand = connection.CreateCommand();
        fallbackCommand.CommandText = """
            DECLARE @PartId int;
            SELECT TOP 1 @PartId=PartId FROM vehicle.Part WHERE PartName=N'Peças informadas na manutenção';
            IF @PartId IS NULL
            BEGIN
                INSERT INTO vehicle.Part (PartName, Category, CreatedAt)
                VALUES (N'Peças informadas na manutenção', N'Diversos', SYSUTCDATETIME());
                SET @PartId=CONVERT(int, SCOPE_IDENTITY());
            END
            INSERT INTO vehicle.MaintenancePart
                (MaintenanceId, PartId, Quantity, UnitCost, Discount, Notes, CreatedAt)
            VALUES (@MaintenanceId, @PartId, 1, @PartsCost, 0, N'Valor calculado pelo cadastro da manutenção', SYSUTCDATETIME());
            """;
        fallbackCommand.Parameters.AddWithValue("@MaintenanceId", maintenanceId);
        fallbackCommand.Parameters.AddWithValue("@PartsCost", request.PartsCost);
        await fallbackCommand.ExecuteNonQueryAsync(ct);
    }
    return Results.Created($"/api/maintenance/{maintenanceId}", new { maintenanceId });
}).RequireAuthorization();

app.MapPut("/api/maintenance/{maintenanceId:int}", async (int maintenanceId, MaintenanceRequest request, Database db, ClaimsPrincipal user, CancellationToken ct) =>
{
    var accountId = AccountId(user);
    if (request.OdometerKm < 0 || request.LaborCost < 0 || request.OtherCost < 0 ||
        request.PartsCost < 0 || string.IsNullOrWhiteSpace(request.MaintenanceType))
        return ValidationError("Dados da manutenção inválidos.");

    await using var connection = await db.OpenConnectionAsync(ct);
    await using var ownership = connection.CreateCommand();
    ownership.CommandText = """
        SELECT COUNT(*)
        FROM vehicle.Maintenance m
        JOIN vehicle.Vehicle v ON v.VehicleId=m.VehicleId
        WHERE m.MaintenanceId=@MaintenanceId
          AND v.AccountId=@AccountId
          AND m.VehicleId=@VehicleId
          AND v.IsActive=1;
        """;
    ownership.Parameters.AddWithValue("@MaintenanceId", maintenanceId);
    ownership.Parameters.AddWithValue("@AccountId", accountId);
    ownership.Parameters.AddWithValue("@VehicleId", request.VehicleId);
    if ((int)(await ownership.ExecuteScalarAsync(ct) ?? 0) != 1)
        return Results.Forbid();

    int? serviceCenterId = request.ServiceCenterId;
    if (!string.IsNullOrWhiteSpace(request.ServiceCenterName))
    {
        await using var centerCommand = connection.CreateCommand();
        centerCommand.CommandText = """
            SELECT TOP 1 @ServiceCenterId=ServiceCenterId
            FROM vehicle.ServiceCenter
            WHERE Name=@Name;

            IF @ServiceCenterId IS NULL
            BEGIN
                INSERT INTO vehicle.ServiceCenter (Name, CreatedAt)
                VALUES (@Name, SYSUTCDATETIME());
                SET @ServiceCenterId=CONVERT(int, SCOPE_IDENTITY());
            END
            """;
        centerCommand.Parameters.Add("@ServiceCenterId", System.Data.SqlDbType.Int).Direction = System.Data.ParameterDirection.InputOutput;
        centerCommand.Parameters["@ServiceCenterId"].Value = DBNull.Value;
        centerCommand.Parameters.AddWithValue("@Name", request.ServiceCenterName.Trim());
        await centerCommand.ExecuteNonQueryAsync(ct);
        if (centerCommand.Parameters["@ServiceCenterId"].Value is int id)
            serviceCenterId = id;
    }

    await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync(ct);
    await using (var update = connection.CreateCommand())
    {
        update.Transaction = transaction;
        update.CommandText = """
            UPDATE vehicle.Maintenance
            SET VehicleId=@VehicleId,
                ServiceCenterId=@ServiceCenterId,
                MaintenanceDate=@MaintenanceDate,
                OdometerKm=@OdometerKm,
                MaintenanceType=@MaintenanceType,
                Description=@Description,
                LaborCost=@LaborCost,
                OtherCost=@OtherCost,
                Notes=@Notes,
                UpdatedAt=SYSUTCDATETIME()
            WHERE MaintenanceId=@MaintenanceId;
            """;
        update.Parameters.AddWithValue("@MaintenanceId", maintenanceId);
        update.Parameters.AddWithValue("@VehicleId", request.VehicleId);
        update.Parameters.AddWithValue("@ServiceCenterId", (object?)serviceCenterId ?? DBNull.Value);
        update.Parameters.AddWithValue("@MaintenanceDate", request.MaintenanceDate.ToDateTime(TimeOnly.MinValue));
        update.Parameters.AddWithValue("@OdometerKm", request.OdometerKm);
        update.Parameters.AddWithValue("@MaintenanceType", request.MaintenanceType.Trim());
        update.Parameters.AddWithValue("@Description", (object?)request.Description?.Trim() ?? DBNull.Value);
        update.Parameters.AddWithValue("@LaborCost", request.LaborCost);
        update.Parameters.AddWithValue("@OtherCost", request.OtherCost);
        update.Parameters.AddWithValue("@Notes", (object?)request.Notes?.Trim() ?? DBNull.Value);
        await update.ExecuteNonQueryAsync(ct);
    }

    await using (var partsDelete = connection.CreateCommand())
    {
        partsDelete.Transaction = transaction;
        partsDelete.CommandText = "DELETE FROM vehicle.MaintenancePart WHERE MaintenanceId=@MaintenanceId;";
        partsDelete.Parameters.AddWithValue("@MaintenanceId", maintenanceId);
        await partsDelete.ExecuteNonQueryAsync(ct);
    }

    if (request.Parts is { Count: > 0 })
    {
        foreach (var part in request.Parts)
        {
            if (part.Quantity <= 0 || part.UnitCost < 0)
                continue;
            var partName = part.Notes?.Trim();
            if (string.IsNullOrWhiteSpace(partName))
                continue;

            await using var partsInsert = connection.CreateCommand();
            partsInsert.Transaction = transaction;
            partsInsert.CommandText = """
                DECLARE @PartId int;
                SELECT TOP 1 @PartId=PartId
                FROM vehicle.Part
                WHERE PartName=@PartName;

                IF @PartId IS NULL
                BEGIN
                    INSERT INTO vehicle.Part (PartName, Category, CreatedAt)
                    VALUES (@PartName, N'Diversos', SYSUTCDATETIME());
                    SET @PartId=CONVERT(int, SCOPE_IDENTITY());
                END

                INSERT INTO vehicle.MaintenancePart
                    (MaintenanceId, PartId, Quantity, UnitCost, Discount, Notes, CreatedAt)
                VALUES
                    (@MaintenanceId, @PartId, @Quantity, @UnitCost, @Discount,
                     @Notes, SYSUTCDATETIME());
                """;
            partsInsert.Parameters.AddWithValue("@MaintenanceId", maintenanceId);
            partsInsert.Parameters.AddWithValue("@PartName", partName);
            partsInsert.Parameters.AddWithValue("@Quantity", part.Quantity);
            partsInsert.Parameters.AddWithValue("@UnitCost", part.UnitCost);
            partsInsert.Parameters.AddWithValue("@Discount", part.Discount);
            partsInsert.Parameters.AddWithValue("@Notes", partName);
            await partsInsert.ExecuteNonQueryAsync(ct);
        }
    }

    await transaction.CommitAsync(ct);
    return Results.NoContent();
}).RequireAuthorization();

app.MapDelete("/api/maintenance/{maintenanceId:int}", async (int maintenanceId, Database db, ClaimsPrincipal user, CancellationToken ct) =>
{
    var accountId = AccountId(user);
    await using var connection = await db.OpenConnectionAsync(ct);
    await using var command = connection.CreateCommand();
    command.CommandText = """
        DELETE p
        FROM vehicle.MaintenancePart p
        JOIN vehicle.Maintenance m ON m.MaintenanceId=p.MaintenanceId
        JOIN vehicle.Vehicle v ON v.VehicleId=m.VehicleId
        WHERE p.MaintenanceId=@MaintenanceId AND v.AccountId=@AccountId;

        DELETE ph
        FROM vehicle.MaintenancePhoto ph
        JOIN vehicle.Maintenance m ON m.MaintenanceId=ph.MaintenanceId
        JOIN vehicle.Vehicle v ON v.VehicleId=m.VehicleId
        WHERE ph.MaintenanceId=@MaintenanceId AND v.AccountId=@AccountId;

        DELETE m
        FROM vehicle.Maintenance m
        JOIN vehicle.Vehicle v ON v.VehicleId=m.VehicleId
        WHERE m.MaintenanceId=@MaintenanceId AND v.AccountId=@AccountId;
        SELECT @@ROWCOUNT;
        """;
    command.Parameters.AddWithValue("@MaintenanceId", maintenanceId);
    command.Parameters.AddWithValue("@AccountId", accountId);
    var affected = (int)(await command.ExecuteScalarAsync(ct) ?? 0);
    return affected == 1 ? Results.NoContent() : Results.NotFound();
}).RequireAuthorization();

app.MapGet("/api/dashboard", async (Database db, ClaimsPrincipal user, CancellationToken ct) =>
{
    var accountId = AccountId(user);
    await using var connection = await db.OpenConnectionAsync(ct);
    await using var command = connection.CreateCommand();
    command.CommandText = """
        WITH MaintenanceTotals AS
        (
            SELECT m.MaintenanceId,
                   m.LaborCost,
                   m.OtherCost,
                   COALESCE((SELECT SUM(p.TotalCost)
                             FROM vehicle.MaintenancePart p
                             WHERE p.MaintenanceId=m.MaintenanceId),0) AS PartsCost
            FROM vehicle.Maintenance m
            JOIN vehicle.Vehicle v ON v.VehicleId=m.VehicleId
                WHERE v.AccountId=@AccountId
                  AND v.IsActive=1
        )
        SELECT
          (SELECT COUNT(*) FROM vehicle.Vehicle WHERE AccountId=@AccountId AND IsActive=1),
          (SELECT COUNT(*) FROM MaintenanceTotals),
          (SELECT COALESCE(SUM(LaborCost+OtherCost+PartsCost),0) FROM MaintenanceTotals);
        """;
    command.Parameters.AddWithValue("@AccountId", accountId);
    await using var reader = await command.ExecuteReaderAsync(ct);
    await reader.ReadAsync(ct);
    return Results.Ok(new
    {
        activeVehicles = reader.GetInt32(0),
        maintenanceCount = reader.GetInt32(1),
        totalSpent = reader.GetDecimal(2)
    });
}).RequireAuthorization();

app.MapFallback(async context =>
{
    if (context.Request.Path.StartsWithSegments("/api"))
    {
        context.Response.StatusCode = 404;
        await context.Response.WriteAsJsonAsync(new ApiError("NOT_FOUND", "Recurso não encontrado."));
        return;
    }
    context.Response.ContentType = "text/html";
    await context.Response.SendFileAsync(
        Path.Combine(app.Environment.WebRootPath, "index.html"));
});

app.Run();

public partial class Program;
