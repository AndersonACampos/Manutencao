# Mockup funcional - HistCar

Este mockup implementa os principais fluxos definidos na documentação do projeto:

- Login local seguro para demonstração.
- Dashboard com veículos, manutenções e gastos.
- Cadastro, edição e remoção simulada de veículos.
- Registro e consulta de manutenções.
- Perfil do usuário.
- Dados persistidos apenas no `localStorage` do navegador.
- Layout responsivo e navegação por teclado.

## Executar

Não é necessário instalar dependências.

Na raiz do repositório:

```powershell
python -m http.server 8080 --directory frontend
```

Depois acesse `http://localhost:8080`.

Caso o Python não esteja disponível, abra `frontend/index.html` diretamente. Algumas políticas de navegador podem exigir o servidor local para comportamento completo.

## Cenário de teste

1. Use qualquer e-mail ou usuário.
2. Use uma senha com pelo menos 8 caracteres.
3. Entre no dashboard.
4. Cadastre e edite um veículo.
5. Registre uma manutenção.
6. Atualize o perfil.
7. Navegue pelas telas móveis e desktop.
8. Faça logout e confirme que o sistema exige nova sessão.

## Limitações

- Não existe API ou banco de dados real.
- Não existe autenticação criptográfica real.
- Os dados podem ser reiniciados limpando a chave `histcar-mock-state-v1` no `localStorage`.
- O mockup não deve ser publicado como aplicação segura ou usado em produção.
- Nenhuma credencial real é solicitada ou enviada.
