namespace HistCar.Api;

public sealed record RegisterRequest(string UserName, string Email, string Password, string? FullName);
public sealed record LoginRequest(string Login, string Password);
public sealed record ProfileRequest(string FullName, string? PreferredName, string? Email, string? Phone, DateOnly? BirthDate);

public sealed record VehicleRequest(
    string Make,
    string Model,
    string? Version,
    short? ManufactureYear,
    short? ModelYear,
    string? Plate,
    string? Vin,
    string? Color,
    decimal Mileage,
    bool IsActive);

public sealed record MaintenanceRequest(
    int VehicleId,
    int? ServiceCenterId,
    string? ServiceCenterName,
    DateOnly MaintenanceDate,
    decimal OdometerKm,
    string MaintenanceType,
    string? Description,
    decimal LaborCost,
    decimal OtherCost,
    decimal PartsCost,
    string? Notes,
    IReadOnlyList<MaintenancePartRequest>? Parts);

public sealed record MaintenancePartRequest(
    int? PartId,
    decimal Quantity,
    decimal UnitCost,
    decimal Discount,
    string? Notes);

public sealed record ApiError(string Code, string Message);
