# Documentacao do banco de dados

## Finalidade do sistema

Este banco de dados suporta um sistema de controle de manutenção de veículos. O sistema permite que uma pessoa crie uma conta de usuário para acessar a aplicação, cadastre e mantenha seus dados pessoais e informações de contato, registre seus veículos e mantenha o histórico completo das manutenções realizadas em cada veículo.

Com base nesse histórico, o usuário pode planejar as próximas manutenções, acompanhar os procedimentos já executados e calcular os gastos anteriores com mão de obra, peças e demais custos. O modelo também registra os centros de serviço, as peças utilizadas, os valores das intervenções e as fotos associadas a cada manutenção.

## Objetivos de dados

- Gerenciar contas de acesso e perfis de usuários.
- Centralizar dados pessoais, documentos, endereços, telefones e contatos de emergência.
- Associar pessoas e usuários aos seus veículos.
- Registrar marca, modelo, versão, anos, placa, VIN, cor e quilometragem dos veículos.
- Manter o histórico de manutenção de cada veículo.
- Registrar data, quilometragem, tipo e descrição de cada manutenção.
- Registrar custos de mão de obra, peças e despesas adicionais.
- Associar peças, fornecedores ou fabricantes e centros de serviço às manutenções.
- Guardar referências a fotos do antes e depois dos serviços.
- Disponibilizar dados históricos para planejamento e cálculo de gastos.
- Filtrar veículos inativos nas consultas de manutenção.
- Registrar o centro de serviço utilizado em cada manutenção.
- Permitir que a manutenção seja alterada sem perder o vínculo com o veículo.
- Armazenar peças individuais com quantidade, valor unitário e total.

## Princípios de segurança dos dados

- Dados pessoais, documentos, credenciais e histórico de veículos devem ser tratados como dados privados.
- O sistema deve ser projetado para que nenhum usuário não autorizado obtenha qualquer dado por interface, API, erro, log, exportação, backup ou integração.
- Não existe fluxo de dados que dispense autenticação, autorização ou rastreabilidade.
- Senhas e segredos não devem ser armazenados em texto puro.
- Documentos devem receber proteção por criptografia e controle de acesso no backend.
- Identificadores não devem ser considerados prova de autorização.
- O proprietário de uma conta deve ser validado antes de listar, alterar ou remover veículos e manutenções.
- Consultas e operações devem aplicar menor privilégio e estar protegidas contra SQL injection.
- Logs não devem conter senha, documento, token, VIN completo ou dados pessoais desnecessários.
- Exportações e backups devem receber a mesma classificação e proteção dos dados originais.
- Backups devem ser criptografados, testados e protegidos contra acesso não autorizado.
- Auditoria deve registrar ações administrativas e alterações sensíveis sem armazenar conteúdo secreto.
- O frontend não deve conectar-se diretamente ao banco nem conter credenciais do SQL Server.

## Fluxo principal

1. O usuário cria uma conta em `user.Account`.
2. Os dados pessoais são registrados em `user.Person`.
3. Dados complementares podem ser associados à conta por meio de `user.Document`, `user.Address`, `user.Phone` e `user.EmergencyContact`.
4. Os veículos são cadastrados em `vehicle.Vehicle` e associados à conta.
5. Cada manutenção é registrada em `vehicle.Maintenance` e vinculada ao veículo e ao centro de serviço.
6. Peças utilizadas são registradas em `vehicle.MaintenancePart`.
7. Fotos e evidências são registradas em `vehicle.MaintenancePhoto`.
8. Os valores registrados permitem consultar gastos anteriores e planejar futuras intervenções.

## Identificacao

| Item | Valor |
|---|---|
| Servidor | `DESKTOP-789O81L` |
| Instancia fornecida | `(local)` |
| Banco de dados | `HistCarDB` |
| SQL Server | `17.0.1165.4` |
| Edicao | Enterprise Developer Edition (64-bit) |
| Estado | ONLINE |
| Modelo de recuperacao | FULL |
| Collation | Latin1_General_CI_AS |
| Nivel de compatibilidade | 170 |
| Data de criacao | 2026-12-09 12:55:52.977 |

## Visao geral

O banco possui 16 tabelas de aplicacao distribuidas nos schemas `user` e `vehicle`, alem da tabela `dbo.sysdiagrams`, utilizada pelo Designer do SQL Server. Foram encontradas 16 tabelas relacionaveis no catalogo consultado, sem views ou triggers de aplicacao.

## Schemas

| Schema | Responsabilidade observada |
|---|---|
| `user` | Contas, pessoas, documentos, contatos, enderecos, telefones e perfis. |
| `vehicle` | Veiculos, manutencoes, pecas, fotos e centros de servico. |
| `dbo` | Objetos de infraestrutura do SQL Server, incluindo diagramas. |

## Inventario de tabelas

- `dbo.sysdiagrams`
- `user.Account`
- `user.AccountAddress`
- `user.AccountPhone`
- `user.AccountRole`
- `user.Address`
- `user.Document`
- `user.EmergencyContact`
- `user.Person`
- `user.Phone`
- `user.Role`
- `vehicle.Maintenance`
- `vehicle.MaintenancePart`
- `vehicle.MaintenancePhoto`
- `vehicle.Part`
- `vehicle.ServiceCenter`
- `vehicle.Vehicle`

## dbo.sysdiagrams

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `name` | `sysname` | Nao | Nao | Nao | -- |
| `principal_id` | `int` | Nao | Nao | Nao | -- |
| `diagram_id` | `int` | Nao | Nao | Nao | -- |
| `version` | `int` | Nao | Nao | Nao | -- |
| `definition` | `varbinary(MAX)` | Nao | Nao | Nao | -- |

## user.Account

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `AccountId` | `int` | Nao | Nao | Nao | -- |
| `UserName` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `Email` | `nvarchar(320)` | Nao | Nao | Nao | -- |
| `PasswordHash` | `varbinary(512)` | Nao | Nao | Nao | -- |
| `IsActive` | `bit` | Nao | Nao | Nao | ((1)) |
| `CreatedAt` | `datetime2` | Nao | Nao | Nao | (sysutcdatetime()) |
| `UpdatedAt` | `datetime2` | Nao | Nao | Nao | -- |

## user.AccountAddress

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `AccountId` | `int` | Nao | Nao | Nao | -- |
| `AddressId` | `int` | Nao | Nao | Nao | -- |
| `IsPrimary` | `bit` | Nao | Nao | Nao | ((0)) |
| `CreatedAt` | `datetime2` | Nao | Nao | Nao | (sysutcdatetime()) |

**Chaves estrangeiras:**

- `FK_AccountAddress_Account`: `AccountId` -> `user.Account.AccountId`; DELETE NO_ACTION; UPDATE NO_ACTION.
- `FK_AccountAddress_Address`: `AddressId` -> `user.Address.AddressId`; DELETE NO_ACTION; UPDATE NO_ACTION.

## user.AccountPhone

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `AccountId` | `int` | Nao | Nao | Nao | -- |
| `PhoneId` | `int` | Nao | Nao | Nao | -- |
| `IsPrimary` | `bit` | Nao | Nao | Nao | ((0)) |
| `CreatedAt` | `datetime2` | Nao | Nao | Nao | (sysutcdatetime()) |

**Chaves estrangeiras:**

- `FK_AccountPhone_Account`: `AccountId` -> `user.Account.AccountId`; DELETE NO_ACTION; UPDATE NO_ACTION.
- `FK_AccountPhone_Phone`: `PhoneId` -> `user.Phone.PhoneId`; DELETE NO_ACTION; UPDATE NO_ACTION.

## user.AccountRole

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `AccountId` | `int` | Nao | Nao | Nao | -- |
| `RoleId` | `int` | Nao | Nao | Nao | -- |

**Chaves estrangeiras:**

- `FK_AccountRole_Account`: `AccountId` -> `user.Account.AccountId`; DELETE NO_ACTION; UPDATE NO_ACTION.
- `FK_AccountRole_Role`: `RoleId` -> `user.Role.RoleId`; DELETE NO_ACTION; UPDATE NO_ACTION.

## user.Address

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `AddressId` | `int` | Nao | Nao | Nao | -- |
| `AddressType` | `nvarchar(30)` | Nao | Nao | Nao | -- |
| `PostalCode` | `nvarchar(20)` | Nao | Nao | Nao | -- |
| `Street` | `nvarchar(200)` | Nao | Nao | Nao | -- |
| `Number` | `nvarchar(20)` | Nao | Nao | Nao | -- |
| `Complement` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `Neighborhood` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `City` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `StateProvince` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `Country` | `nvarchar(100)` | Nao | Nao | Nao | (N'Brasil') |
| `CreatedAt` | `datetime2` | Nao | Nao | Nao | (sysutcdatetime()) |
| `UpdatedAt` | `datetime2` | Nao | Nao | Nao | -- |

## user.Document

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `DocumentId` | `int` | Nao | Nao | Nao | -- |
| `AccountId` | `int` | Nao | Nao | Nao | -- |
| `DocumentType` | `nvarchar(50)` | Nao | Nao | Nao | -- |
| `DocumentNumberEncrypted` | `varbinary(8000)` | Nao | Nao | Nao | -- |
| `DocumentNumberHash` | `varbinary(64)` | Nao | Nao | Nao | -- |
| `IssuingAuthority` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `IssueDate` | `date` | Nao | Nao | Nao | -- |
| `ExpirationDate` | `date` | Nao | Nao | Nao | -- |
| `CreatedAt` | `datetime2` | Nao | Nao | Nao | (sysutcdatetime()) |
| `UpdatedAt` | `datetime2` | Nao | Nao | Nao | -- |

**Chaves estrangeiras:**

- `FK_Document_Account`: `AccountId` -> `user.Account.AccountId`; DELETE NO_ACTION; UPDATE NO_ACTION.

## user.EmergencyContact

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `EmergencyContactId` | `int` | Nao | Nao | Nao | -- |
| `AccountId` | `int` | Nao | Nao | Nao | -- |
| `FullName` | `nvarchar(200)` | Nao | Nao | Nao | -- |
| `RelationshipType` | `nvarchar(50)` | Nao | Nao | Nao | -- |
| `PhoneNumber` | `nvarchar(30)` | Nao | Nao | Nao | -- |
| `Email` | `nvarchar(320)` | Nao | Nao | Nao | -- |
| `IsActive` | `bit` | Nao | Nao | Nao | ((1)) |
| `CreatedAt` | `datetime2` | Nao | Nao | Nao | (sysutcdatetime()) |
| `UpdatedAt` | `datetime2` | Nao | Nao | Nao | -- |

**Chaves estrangeiras:**

- `FK_EmergencyContact_Account`: `AccountId` -> `user.Account.AccountId`; DELETE NO_ACTION; UPDATE NO_ACTION.

## user.Person

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `PersonId` | `int` | Nao | Nao | Nao | -- |
| `AccountId` | `int` | Nao | Nao | Nao | -- |
| `FullName` | `nvarchar(200)` | Nao | Nao | Nao | -- |
| `PreferredName` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `BirthDate` | `date` | Nao | Nao | Nao | -- |
| `Gender` | `nvarchar(30)` | Nao | Nao | Nao | -- |
| `Nationality` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `CreatedAt` | `datetime2` | Nao | Nao | Nao | (sysutcdatetime()) |
| `UpdatedAt` | `datetime2` | Nao | Nao | Nao | -- |

**Chaves estrangeiras:**

- `FK_Person_Account`: `AccountId` -> `user.Account.AccountId`; DELETE NO_ACTION; UPDATE NO_ACTION.

## user.Phone

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `PhoneId` | `int` | Nao | Nao | Nao | -- |
| `PhoneType` | `nvarchar(30)` | Nao | Nao | Nao | -- |
| `CountryCode` | `nvarchar(5)` | Nao | Nao | Nao | -- |
| `AreaCode` | `nvarchar(5)` | Nao | Nao | Nao | -- |
| `PhoneNumber` | `nvarchar(30)` | Nao | Nao | Nao | -- |
| `IsVerified` | `bit` | Nao | Nao | Nao | ((0)) |
| `CreatedAt` | `datetime2` | Nao | Nao | Nao | (sysutcdatetime()) |
| `UpdatedAt` | `datetime2` | Nao | Nao | Nao | -- |

## user.Role

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `RoleId` | `int` | Nao | Nao | Nao | -- |
| `RoleName` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `Description` | `nvarchar(500)` | Nao | Nao | Nao | -- |

## vehicle.Maintenance

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `MaintenanceId` | `int` | Nao | Nao | Nao | -- |
| `VehicleId` | `int` | Nao | Nao | Nao | -- |
| `ServiceCenterId` | `int` | Nao | Nao | Nao | -- |
| `MaintenanceDate` | `date` | Nao | Nao | Nao | -- |
| `OdometerKm` | `decimal(12,1)` | Nao | Nao | Nao | -- |
| `MaintenanceType` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `Description` | `nvarchar(1000)` | Nao | Nao | Nao | -- |
| `LaborCost` | `decimal(12,2)` | Nao | Nao | Nao | ((0)) |
| `OtherCost` | `decimal(12,2)` | Nao | Nao | Nao | ((0)) |
| `Notes` | `nvarchar(1000)` | Nao | Nao | Nao | -- |
| `CreatedAt` | `datetime2` | Nao | Nao | Nao | (sysutcdatetime()) |
| `UpdatedAt` | `datetime2` | Nao | Nao | Nao | -- |

**Chaves estrangeiras:**

- `FK_Maintenance_ServiceCenter`: `ServiceCenterId` -> `vehicle.ServiceCenter.ServiceCenterId`; DELETE NO_ACTION; UPDATE NO_ACTION.
- `FK_Maintenance_Vehicle`: `VehicleId` -> `vehicle.Vehicle.VehicleId`; DELETE NO_ACTION; UPDATE NO_ACTION.

## vehicle.MaintenancePart

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `MaintenancePartId` | `int` | Nao | Nao | Nao | -- |
| `MaintenanceId` | `int` | Nao | Nao | Nao | -- |
| `PartId` | `int` | Nao | Nao | Nao | -- |
| `Quantity` | `decimal(10,2)` | Nao | Nao | Nao | ((1)) |
| `UnitCost` | `decimal(12,2)` | Nao | Nao | Nao | ((0)) |
| `Discount` | `decimal(12,2)` | Nao | Nao | Nao | ((0)) |
| `TotalCost` | `decimal(24,4)` | Nao | Nao | Nao | ([Quantity]*[UnitCost]-[Discount]) |
| `Notes` | `nvarchar(500)` | Nao | Nao | Nao | -- |
| `CreatedAt` | `datetime2` | Nao | Nao | Nao | (sysutcdatetime()) |

**Chaves estrangeiras:**

- `FK_MaintenancePart_Maintenance`: `MaintenanceId` -> `vehicle.Maintenance.MaintenanceId`; DELETE NO_ACTION; UPDATE NO_ACTION.
- `FK_MaintenancePart_Part`: `PartId` -> `vehicle.Part.PartId`; DELETE NO_ACTION; UPDATE NO_ACTION.

## vehicle.MaintenancePhoto

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `PhotoId` | `int` | Nao | Nao | Nao | -- |
| `MaintenanceId` | `int` | Nao | Nao | Nao | -- |
| `PhotoType` | `varchar(10)` | Nao | Nao | Nao | -- |
| `FileName` | `nvarchar(255)` | Nao | Nao | Nao | -- |
| `StorageKey` | `nvarchar(500)` | Nao | Nao | Nao | -- |
| `FileUrl` | `nvarchar(2048)` | Nao | Nao | Nao | -- |
| `ContentType` | `varchar(100)` | Nao | Nao | Nao | -- |
| `FileSizeBytes` | `bigint` | Nao | Nao | Nao | -- |
| `Caption` | `nvarchar(500)` | Nao | Nao | Nao | -- |
| `SortOrder` | `int` | Nao | Nao | Nao | ((0)) |
| `CreatedAt` | `datetime2` | Nao | Nao | Nao | (sysutcdatetime()) |

**Chaves estrangeiras:**

- `FK_MaintenancePhoto_Maintenance`: `MaintenanceId` -> `vehicle.Maintenance.MaintenanceId`; DELETE NO_ACTION; UPDATE NO_ACTION.

## vehicle.Part

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `PartId` | `int` | Nao | Nao | Nao | -- |
| `PartName` | `nvarchar(200)` | Nao | Nao | Nao | -- |
| `Manufacturer` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `PartCode` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `Category` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `CreatedAt` | `datetime2` | Nao | Nao | Nao | (sysutcdatetime()) |
| `UpdatedAt` | `datetime2` | Nao | Nao | Nao | -- |

## vehicle.ServiceCenter

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `ServiceCenterId` | `int` | Nao | Nao | Nao | -- |
| `Name` | `nvarchar(200)` | Nao | Nao | Nao | -- |
| `TaxIdentifier` | `nvarchar(30)` | Nao | Nao | Nao | -- |
| `Phone` | `nvarchar(30)` | Nao | Nao | Nao | -- |
| `Email` | `nvarchar(320)` | Nao | Nao | Nao | -- |
| `Address` | `nvarchar(300)` | Nao | Nao | Nao | -- |
| `City` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `StateProvince` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `Notes` | `nvarchar(500)` | Nao | Nao | Nao | -- |
| `CreatedAt` | `datetime2` | Nao | Nao | Nao | (sysutcdatetime()) |
| `UpdatedAt` | `datetime2` | Nao | Nao | Nao | -- |

## vehicle.Vehicle

| Coluna | Tipo SQL | Nulo | Identidade | Computada | Padrao / Computacao |
|---|---|---:|---:|---:|---|
| `VehicleId` | `int` | Nao | Nao | Nao | -- |
| `AccountId` | `int` | Nao | Nao | Nao | -- |
| `Make` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `Model` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `Version` | `nvarchar(100)` | Nao | Nao | Nao | -- |
| `ManufactureYear` | `smallint` | Nao | Nao | Nao | -- |
| `ModelYear` | `smallint` | Nao | Nao | Nao | -- |
| `Plate` | `nvarchar(10)` | Nao | Nao | Nao | -- |
| `Vin` | `nvarchar(30)` | Nao | Nao | Nao | -- |
| `Color` | `nvarchar(50)` | Nao | Nao | Nao | -- |
| `CurrentMileageKm` | `decimal(12,1)` | Nao | Nao | Nao | ((0)) |
| `IsActive` | `bit` | Nao | Nao | Nao | ((1)) |
| `CreatedAt` | `datetime2` | Nao | Nao | Nao | (sysutcdatetime()) |
| `UpdatedAt` | `datetime2` | Nao | Nao | Nao | -- |

**Chaves estrangeiras:**

- `FK_Vehicle_Account`: `AccountId` -> `user.Account.AccountId`; DELETE NO_ACTION; UPDATE NO_ACTION.

## Chaves primarias e restricoes unique

- `dbo.sysdiagrams`: PK `diagram_id`; UNIQUE (`principal_id`, `name`).
- `user.Account`: PK `AccountId`; UNIQUE `Email` e `UserName`.
- `user.AccountAddress`: PK composta (`AccountId`, `AddressId`).
- `user.AccountPhone`: PK composta (`AccountId`, `PhoneId`).
- `user.AccountRole`: PK composta (`AccountId`, `RoleId`).
- `user.Address`: PK `AddressId`.
- `user.Document`: PK `DocumentId`; UNIQUE (`DocumentType`, `DocumentNumberHash`).
- `user.EmergencyContact`: PK `EmergencyContactId`.
- `user.Person`: PK `PersonId`; UNIQUE `AccountId`.
- `user.Phone`: PK `PhoneId`.
- `user.Role`: PK `RoleId`; UNIQUE `RoleName`.
- `vehicle.Maintenance`: PK `MaintenanceId`.
- `vehicle.MaintenancePart`: PK `MaintenancePartId`.
- `vehicle.MaintenancePhoto`: PK `PhotoId`.
- `vehicle.Part`: PK `PartId`.
- `vehicle.ServiceCenter`: PK `ServiceCenterId`.
- `vehicle.Vehicle`: PK `VehicleId`.

## Relacionamentos

| Origem | Destino | DELETE | UPDATE |
|---|---|---|---|
| `user.AccountAddress.AccountId` | `user.Account.AccountId` | NO_ACTION | NO_ACTION |
| `user.AccountAddress.AddressId` | `user.Address.AddressId` | NO_ACTION | NO_ACTION |
| `user.AccountPhone.AccountId` | `user.Account.AccountId` | NO_ACTION | NO_ACTION |
| `user.AccountPhone.PhoneId` | `user.Phone.PhoneId` | NO_ACTION | NO_ACTION |
| `user.AccountRole.AccountId` | `user.Account.AccountId` | NO_ACTION | NO_ACTION |
| `user.AccountRole.RoleId` | `user.Role.RoleId` | NO_ACTION | NO_ACTION |
| `user.Document.AccountId` | `user.Account.AccountId` | NO_ACTION | NO_ACTION |
| `user.EmergencyContact.AccountId` | `user.Account.AccountId` | NO_ACTION | NO_ACTION |
| `user.Person.AccountId` | `user.Account.AccountId` | NO_ACTION | NO_ACTION |
| `vehicle.Maintenance.ServiceCenterId` | `vehicle.ServiceCenter.ServiceCenterId` | NO_ACTION | NO_ACTION |
| `vehicle.Maintenance.VehicleId` | `vehicle.Vehicle.VehicleId` | NO_ACTION | NO_ACTION |
| `vehicle.MaintenancePart.MaintenanceId` | `vehicle.Maintenance.MaintenanceId` | NO_ACTION | NO_ACTION |
| `vehicle.MaintenancePart.PartId` | `vehicle.Part.PartId` | NO_ACTION | NO_ACTION |
| `vehicle.MaintenancePhoto.MaintenanceId` | `vehicle.Maintenance.MaintenanceId` | NO_ACTION | NO_ACTION |
| `vehicle.Vehicle.AccountId` | `user.Account.AccountId` | NO_ACTION | NO_ACTION |

## Indices

- `vehicle.MaintenancePhoto.IX_MaintenancePhoto_MaintenanceType`: `MaintenanceId, PhotoType, SortOrder`
- `dbo.sysdiagrams.PK__sysdiagr__C2B05B6199D78D3C`: `diagram_id`
- `user.Account.PK_Account`: `AccountId`
- `user.AccountAddress.PK_AccountAddress`: `AccountId, AddressId`
- `user.AccountPhone.PK_AccountPhone`: `AccountId, PhoneId`
- `user.AccountRole.PK_AccountRole`: `AccountId, RoleId`
- `user.Address.PK_Address`: `AddressId`
- `user.Document.PK_Document`: `DocumentId`
- `user.EmergencyContact.PK_EmergencyContact`: `EmergencyContactId`
- `vehicle.Maintenance.PK_Maintenance`: `MaintenanceId`
- `vehicle.MaintenancePart.PK_MaintenancePart`: `MaintenancePartId`
- `vehicle.MaintenancePhoto.PK_MaintenancePhoto`: `PhotoId`
- `vehicle.Part.PK_Part`: `PartId`
- `user.Person.PK_Person`: `PersonId`
- `user.Phone.PK_Phone`: `PhoneId`
- `user.Role.PK_Role`: `RoleId`
- `vehicle.ServiceCenter.PK_ServiceCenter`: `ServiceCenterId`
- `vehicle.Vehicle.PK_Vehicle`: `VehicleId`
- `dbo.sysdiagrams.UK_principal_name`: `principal_id, name`
- `user.Account.UQ_Account_Email`: `Email`
- `user.Account.UQ_Account_UserName`: `UserName`
- `user.Document.UQ_Document_TypeHash`: `DocumentType, DocumentNumberHash`
- `user.Person.UQ_Person_Account`: `AccountId`
- `user.Role.UQ_Role_RoleName`: `RoleName`

## Restricoes CHECK

- `vehicle.Maintenance`.`LaborCost` >= 0
- `vehicle.Maintenance`.`OdometerKm` >= 0
- `vehicle.Maintenance`.`OtherCost` >= 0
- `vehicle.MaintenancePart`.`Discount` >= 0 e <= Quantity * UnitCost
- `vehicle.MaintenancePart`.`Quantity` > 0
- `vehicle.MaintenancePart`.`UnitCost` >= 0
- `vehicle.MaintenancePhoto`.`FileSizeBytes` > 0
- `vehicle.MaintenancePhoto`.`PhotoType` IN (`Before`, `After`)
- `vehicle.MaintenancePhoto`.`SortOrder` >= 0
- `vehicle.Vehicle`.`CurrentMileageKm` >= 0
- `vehicle.Vehicle`.`ManufactureYear` NULL ou entre 1886 e 2200
- `vehicle.Vehicle`.`ModelYear` NULL ou entre 1886 e 2200

## Views

Nenhuma view encontrada.

## Triggers

Nenhum trigger encontrado nas tabelas consultadas.

## Funcoes e procedures

- `dbo.fn_diagramobjects` - funcao escalar.
- dbo.sp_alterdiagram - stored procedure.
- dbo.sp_creatediagram - stored procedure.
- dbo.sp_dropdiagram - stored procedure.
- dbo.sp_helpdiagramdefinition - stored procedure.
- dbo.sp_helpdiagrams - stored procedure.
- dbo.sp_renamediagram - stored procedure.
- dbo.sp_upgraddiagrams - stored procedure.

## Observacoes operacionais

- As contagens usadas no catalogo foram aproximadas por estatisticas de particoes e nao substituem `COUNT(*)`.
- Nao foram encontradas descricoes estendidas `MS_Description` nos objetos consultados.
- A tabela `dbo.sysdiagrams` pertence ao conjunto de objetos do Designer do SQL Server e nao representa o dominio de negocio.

## Comportamento atual das principais operações

- Cadastro de conta cria `user.Account` e `user.Person`.
- Perfil atualiza conta, pessoa e telefone primário.
- Cadastro de veículo grava o proprietário autenticado.
- Desativação de veículo utiliza `IsActive=0`, preservando o histórico.
- Consultas de manutenção retornam apenas veículos ativos.
- Cadastro e edição da manutenção criam ou reutilizam `vehicle.ServiceCenter`.
- Cadastro e edição registram peças individuais em `vehicle.MaintenancePart`.
- Totais de peças são calculados por quantidade × valor unitário.

_Gerado por inspeÃ§Ã£o direta do catÃ¡logo em 2026-12-09._
