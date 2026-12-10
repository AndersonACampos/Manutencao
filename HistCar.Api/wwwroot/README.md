# HistCar - Guia de interface

Esta interface implementa os principais fluxos definidos na documentação do projeto:

- Login seguro.
- Dashboard com veículos, manutenções e gastos.
- Cadastro, edição e desativação de veículos.
- Registro e consulta de manutenções.
- Perfil do usuário.
- Dados persistidos apenas no `localStorage` do navegador.
- Layout responsivo e navegação por teclado.

## Executar

A interface é servida pela API ASP.NET Core.

Na raiz do repositório:

```powershell
dotnet run --project .\HistCar.Api
```

Depois acesse `http://localhost:5147`.

## Cenário de teste

1. Use qualquer e-mail ou usuário.
2. Use uma senha com pelo menos 10 caracteres.
3. Entre no dashboard.
4. Cadastre e edite um veículo.
5. Informe um centro de serviço na manutenção.
6. Cadastre peças em quantidade, descrição e valor unitário.
7. Confirme os totais em reais.
8. Abra os detalhes e altere uma manutenção.
9. Atualize o perfil.
10. Desative um veículo e confirme que ele deixa a lista de manutenções.
11. Navegue pelas telas móveis e desktop.
12. Faça logout e confirme que o sistema exige nova sessão.

## Limitações

- Os dados são persistidos no SQL Server `HistCarDB`.
- O ambiente local não substitui os certificados e controles exigidos em produção.
- O ambiente local não substitui os controles e certificados exigidos em produção.
- Nenhuma credencial real é solicitada ou enviada.
