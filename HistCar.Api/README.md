# HistCar API e frontend

Sistema completo de controle de manutenção de veículos baseado nas documentações do repositório.

## Funcionalidades

- Cadastro e login seguro com cookie HTTP-only.
- Senhas protegidas por PBKDF2-SHA256 com salt aleatório.
- Perfil pessoal.
- Cadastro, atualização e desativação de veículos.
- Registro e consulta de manutenções.
- Centros de serviço vinculados às manutenções.
- Grid de peças com quantidade, descrição e valor unitário.
- Máscaras brasileiras para data e valores em reais.
- Edição de manutenções pela tela de detalhes.
- Ocultação de manutenções de veículos inativos.
- Atualização imediata do perfil após salvar.
- Tema visual em tons de azul no estilo Microsoft.
- Histórico protegido por conta.
- Dashboard com contagem de veículos, manutenções e gastos.
- Frontend responsivo servindo na mesma origem da API.
- Headers de segurança e rate limiting para autenticação.
- Integração direta com SQL Server `HistCarDB`.

## Executar

Na raiz do repositório:

```powershell
dotnet run --project .\HistCar.Api
```

Acesse:

```text
http://localhost:5147
```

## Banco

A API usa a configuração:

```text
Server=(local);Database=HistCarDB;Integrated Security=True
```

É necessário executar o processo com um usuário Windows com acesso ao banco `HistCarDB`.

## Segurança

- A API exige autenticação para dados pessoais e operacionais.
- Todas as consultas possuem parâmetros.
- IDs são validados contra a conta autenticada.
- O cookie usa `HttpOnly`, `SameSite=Strict` e política segura.
- Senhas não são retornadas ou registradas.
- O frontend não possui credenciais do banco.
- Alterações sensíveis são protegidas por autorização server-side.

## Endpoints principais

| Método | Rota | Acesso |
|---|---|---|
| POST | `/api/auth/register` | Público |
| POST | `/api/auth/login` | Público |
| POST | `/api/auth/logout` | Autenticado |
| GET | `/api/auth/me` | Autenticado |
| GET/PUT | `/api/profile` | Autenticado |
| GET/POST | `/api/vehicles` | Autenticado |
| PUT/DELETE | `/api/vehicles/{vehicleId}` | Proprietário |
| GET/POST | `/api/maintenance` | Autenticado |
| PUT | `/api/maintenance/{maintenanceId}` | Proprietário |
| GET | `/api/maintenance/{maintenanceId}/parts` | Proprietário |
| DELETE | `/api/maintenance/{maintenanceId}` | Proprietário |
| GET | `/api/dashboard` | Autenticado |
