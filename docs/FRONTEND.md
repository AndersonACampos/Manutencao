# Documentação de desenvolvimento do frontend

## 1. Objetivo

Esta documentação define a estrutura funcional e técnica do frontend do sistema de controle de manutenção de veículos. O frontend deve permitir que o usuário crie uma conta, mantenha seus dados pessoais e veículos e registre, consulte e planeje manutenções.

A implementação deve ser feita como uma aplicação web responsiva, de preferência com React e TypeScript. Como o repositório ainda não possui código frontend, esta especificação funciona como modelo inicial de arquitetura e pode ser adaptada ao framework escolhido pela equipe.

## Regra de segurança prioritária

Segurança é um requisito obrigatório, não uma etapa posterior. Toda decisão de interface, integração, persistência temporária, upload, sessão e teste deve ser revisada contra os seguintes princípios:

- Nunca considerar dados enviados pelo usuário confiáveis.
- Nunca esconder uma ação sensível apenas no frontend: o backend deve autorizar toda operação.
- Nunca expor credenciais, segredos, chaves privadas, dados de banco ou tokens no código cliente.
- Nunca registrar senha, documento, VIN completo, placa, token ou dados pessoais em logs, analytics, telemetria ou mensagens de erro.
- Aplicar menor privilégio em sessão, navegação e chamadas da API.
- Separar explicitamente dados públicos, privados e sensíveis.
- Validar dados no frontend para usabilidade e no backend para segurança.
- Falhar de forma segura, sem vazamento de detalhes técnicos.
- Testar autorização, XSS, CSRF, upload, sessão e vazamento de dados em toda entrega.

Qualquer requisito funcional que conflite com segurança deve ser implementado com o modelo seguro definido pela arquitetura e não por bypass do backend.

## Objetivo obrigatório: ausência de invasão e vazamento

Nenhum aspecto funcional pode enfraquecer as exigências de confidencialidade, integridade e disponibilidade. O objetivo oficial do projeto é impedir invasões e vazamentos em todas as interfaces, ambientes e fluxos de dados.

Nenhum sistema conectado pode prometer garantia absoluta contra invasões, falhas humanas, vulnerabilidades zero-day ou comprometimento de infraestrutura. Por isso, o projeto deve adotar defesa em profundidade e operar com a premissa de que qualquer componente pode falhar ou ser comprometido. Nenhum componente é tratado como automaticamente confiável.

Os requisitos abaixo são obrigatórios:

- Nenhum dado privado pode ser exposto a outro usuário, conta ou perfil.
- Nenhum identificador enviado pelo navegador pode conceder acesso por si só.
- Nenhuma ação sensível pode ser realizada sem autorização server-side.
- Nenhum segredo pode existir no bundle, repositório, imagem de build, log ou configuração pública.
- Nenhum dado pessoal pode aparecer em analytics, telemetria, URL, cache público ou mensagem de erro.
- Nenhum arquivo enviado pode ser armazenado ou servido sem validação e controle de acesso.
- Nenhuma biblioteca ou serviço externo pode receber dados além do estritamente necessário.
- Nenhuma vulnerabilidade crítica pode ser liberada sem correção ou risco formalmente aprovado por responsáveis autorizados.
- Nenhuma publicação em produção deve ocorrer sem testes de segurança dos fluxos críticos.
- Nenhuma manutenção em emergência pode ignorar autenticação, auditoria e rastreabilidade.

### 0.1. Modelo de confiança

- Frontend não é perímetro de segurança.
- Navegador não é ambiente confiável.
- A API é responsável por autorização, integridade e validação final.
- Banco de dados não aceita consultas baseadas em valores não parametrizados.
- Dependências podem conter vulnerabilidades e devem ser monitoradas.
- Infraestrutura pode ser comprometida e deve limitar o que um usuário ou processo pode acessar.
- Logs podem ser acessados por terceiros e devem ser considerados dados sensíveis.
- Backups devem ser protegidos com o mesmo rigor dos dados em produção.

### 0.2. Compartimentação

- Separar ambientes de desenvolvimento, teste e produção.
- Usar credenciais diferentes em cada ambiente.
- Bloquear o acesso a dados reais em ambiente de desenvolvimento.
- Utilizar dados fictícios ou mascarados em testes.
- Limitar o acesso administrativo por função e necessidade.
- Separar permissões de aplicação, migração, backup e operação.
- Registrar todas as operações administrativas.
- Impedir que o frontend possua credenciais administrativas ou de banco.

## 2. Público e perfis

### Usuário proprietário

É responsável por:

- Criar e acessar sua conta.
- Manter dados pessoais e informações de contato.
- Cadastrar e gerenciar seus veículos.
- Registrar manutenções e custos.
- Consultar histórico e planejar novas intervenções.
- Visualizar fotos antes e depois dos serviços.

### Administrador

Caso o backend disponibilize esse perfil:

- Gerenciar usuários e perfis.
- Consultar dados operacionais.
- Manter dados mestres necessários ao sistema.

O frontend não deve permitir que o usuário acesse dados de outra conta sem autorização do backend.

## 3. Stack recomendada

- Framework: React com TypeScript.
- Roteamento: React Router ou solução equivalente do framework adotado.
- Estado global: contexto ou biblioteca leve para sessão e dados compartilhados.
- Chamadas HTTP: `fetch` ou cliente HTTP centralizado.
- Validação de formulários: biblioteca de formulários e validação compatível com TypeScript.
- Estilo: CSS Modules, Tailwind ou biblioteca de componentes baseada em design system.
- Testes: Vitest/Jest e Testing Library.
- Testes de ponta a ponta: Playwright ou Cypress.

Não deve haver acesso direto ao SQL Server ou a qualquer segredo do banco no frontend.

## 3.1. Requisitos seguros da arquitetura

- Configurar Content Security Policy compatível com scripts e estilos da aplicação.
- Configurar `frame-ancestors`, `base-uri`, `object-src` e fontes permitidas no provedor de hospedagem.
- Desabilitar recursos do navegador que não sejam necessários.
- Habilitar HTTPS em todos os ambientes.
- Usar headers seguros: HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy` restritiva e proteção de enquadramento.
- Impedir iframe ou uso indevido da aplicação por origem não autorizada.
- Centralizar o tratamento HTTP em um único cliente para aplicar timeout, credenciais, CSRF e renovação segura de sessão.
- Usar allowlists para APIs, origens, tipos de arquivo, campos aceitos e formatos de dado.
- Impedir que dados ou parâmetros não validados sejam usados em URLs, comandos, SQL ou templates.
- Tratar todas as respostas externas como não confiáveis, inclusive nomes, URLs e conteúdos retornados pela API.
- Garantir que cada requisição contenha apenas os dados necessários.

## 4. Arquitetura da aplicação

Estrutura sugerida:

```text
src/
  app/
    routes/
    providers/
  assets/
  components/
    common/
    layout/
    forms/
  features/
    auth/
    profile/
    vehicles/
    maintenance/
    photos/
  services/
  models/
  validators/
  hooks/
  utils/
  styles/
```

### Responsabilidades

- `app/routes`: definição das páginas e proteção de rotas.
- `features`: regras e componentes específicos de cada área do sistema.
- `components/common`: componentes reutilizáveis sem dependência de domínio.
- `services`: integração HTTP com o backend.
- `models`: tipos e interfaces da API.
- `validators`: validações de campos e regras de formulário.
- `hooks`: estado reutilizável e integrações.
- `utils`: formatadores e funções puras.

## 5. Navegação e páginas

### Área pública

| Página | Rota sugerida | Funcionalidades |
|---|---|---|
| Login | `/login` | Autenticar por usuário ou e-mail e senha |
| Cadastro | `/register` | Criar conta |
| Recuperação de senha | `/forgot-password` | Solicitar recuperação |
| Redefinição de senha | `/reset-password` | Definir nova senha |

### Área autenticada

| Página | Rota sugerida | Funcionalidades |
|---|---|---|
| Dashboard | `/` | Resumo de veículos, próximas ações e gastos |
| Perfil | `/profile` | Dados pessoais e atualização de cadastro |
| Endereços | `/profile/addresses` | Cadastrar, editar e remover endereços |
| Telefones | `/profile/phones` | Cadastrar, editar e verificar telefones |
| Documentos | `/profile/documents` | Cadastrar e atualizar documentos |
| Contatos de emergência | `/profile/emergency-contacts` | Cadastrar e gerenciar contatos |
| Veículos | `/vehicles` | Listar veículos |
| Novo veículo | `/vehicles/new` | Cadastrar veículo |
| Detalhes do veículo | `/vehicles/:vehicleId` | Visualizar dados e resumo |
| Editar veículo | `/vehicles/:vehicleId/edit` | Atualizar cadastro |
| Manutenções | `/vehicles/:vehicleId/maintenance` | Listar histórico |
| Nova manutenção | `/vehicles/:vehicleId/maintenance/new` | Registrar manutenção |
| Detalhes da manutenção | `/maintenance/:maintenanceId` | Visualizar custos, peças e fotos |
| Editar manutenção | `/maintenance/:maintenanceId` | Alterar manutenção diretamente na tela de detalhes |

As rotas podem ser ajustadas conforme o roteador adotado.

## 6. Telas principais

### 6.1 Login

Campos:

- E-mail ou nome de usuário.
- Senha.

Comportamentos:

- Exibir erros do backend em estado controlado.
- Impedir envio duplo.
- Informar sucesso ou falha de autenticação.
- Redirecionar para o dashboard após login.
- Disponibilizar recuperação de senha.

### 6.2 Cadastro

Campos mínimos sugeridos:

- Nome de usuário.
- E-mail.
- Senha.
- Confirmação de senha.

Requisitos:

- Validar formato de e-mail.
- Validar igualdade das senhas.
- Aplicar política de senha definida pelo backend.
- Não armazenar senha em estado persistente.

### 6.3 Perfil pessoal

Campos:

- Nome completo.
- Nome preferido.
- E-mail.
- Telefone celular.
- Data de nascimento.
- Gênero.
- Nacionalidade.

Regras:

- Validar e formatar telefone como `(DDD) 9XXXX-XXXX`.
- Validar a data no formato `dd/MM/aaaa` antes do envio.
- Converter a data brasileira para ISO no backend.
- Persistir telefone em `user.Phone` e `user.AccountPhone`.
- Preservar dados não modificados ao salvar.
- Recarregar perfil após salvar para refletir nome, e-mail, telefone e data.

### 6.4 Cadastro de veículo

Campos:

- Marca.
- Modelo.
- Versão.
- Ano de fabricação.
- Ano do modelo.
- Placa.
- VIN.
- Cor.
- Quilometragem atual.
- Estado ativo.

Regras:

- Mostrar versão como opcional conforme o produto.
- Anos entre 1886 e 2200.
- Quilometragem maior ou igual a zero.
- Normalizar placa e VIN conforme regras de negócio.
- Confirmar antes de desativar ou excluir.

### 6.5 Cadastro de manutenção

Campos principais:

- Veículo.
- Centro de serviço.
- Data.
- Quilometragem.
- Tipo.
- Descrição.
- Custo de mão de obra.
- Outros custos.
- Observações.

Peças da manutenção:

- Quantidade.
- Nome ou descrição da peça.
- Valor unitário em reais.
- Total calculado por quantidade × valor unitário.
- Ações para adicionar e excluir linhas.

Regras visuais e funcionais:

- Usar máscara brasileira `R$` nos campos de mão de obra, outros custos e valor unitário das peças.
- Permitir expressões de soma em mão de obra e outros custos, por exemplo `100+15,50`.
- Ao pressionar Enter, converter a expressão em seu total e aplicar a máscara monetária.
- Exibir o total de cada peça e o total geral na própria grade.
- O campo de data usa o formato `dd/MM/aaaa`.
- O centro de serviço digitado é criado ou reutilizado no cadastro e na edição.
- A tela de detalhes permite alterar veículo, data, centro, quilometragem, tipo, descrição e custos.
- Ao salvar, a tela recarrega os dados atualizados e retorna ao contexto correto.
- Veículos inativos não são exibidos no cadastro de manutenção, na lista e nos detalhes.

## Correções do perfil

A tela de perfil deve:

- Aplicar máscara `(DDD) 9XXXX-XXXX` ao telefone celular.
- Exibir data de nascimento no formato `dd/MM/aaaa`.
- Validar uma data real antes de enviar ao backend.
- Persistir telefone em `user.Phone` e `user.AccountPhone`.
- Atualizar nome, nome preferido, e-mail, telefone e data imediatamente após salvar.
- Recarregar os dados persistidos pelo backend após a operação.

Fotos:

- Tipo: antes ou depois.
- Arquivo.
- Nome.
- URL de armazenamento.
- Tipo de conteúdo.
- Tamanho.
- Legenda.
- Ordem de exibição.

Regras:

- Quilometragem não negativa.
- Custos não negativos.
- Quantidade maior que zero.
- Desconto não pode exceder quantidade vezes custo unitário.
- Custo total: quantidade × custo unitário - desconto.
- Aceitar apenas tipos de foto permitidos pelo backend.
- Validar tamanho máximo e extensão antes do upload.

## 7. Dashboard

O dashboard deve responder às principais decisões do usuário:

- Quantos veículos estão cadastrados.
- Qual veículo possui maior quilometragem.
- Quanto foi gasto em um período.
- Quanto foi gasto por veículo.
- Quanto foi gasto em peças e mão de obra.
- Quais manutenções foram realizadas recentemente.
- Qual é a próxima manutenção prevista.
- Quantos veículos estão ativos.

Os indicadores devem usar dados agregados fornecidos pelo backend. Quando necessário, o frontend pode calcular apenas totais simples já presentes na resposta da API.

## 8. Contratos sugeridos da API

A seguir são exemplos de recursos REST. Os nomes finais devem seguir o contrato definido pelo backend.

| Operação | Método | Recurso |
|---|---|---|
| Cadastrar conta | `POST` | `/auth/register` |
| Login | `POST` | `/auth/login` |
| Dados da sessão | `GET` | `/auth/me` |
| Obter perfil | `GET` | `/profile` |
| Atualizar perfil | `PUT` | `/profile` |
| Listar veículos | `GET` | `/vehicles` |
| Criar veículo | `POST` | `/vehicles` |
| Detalhes do veículo | `GET` | `/vehicles/{vehicleId}` |
| Atualizar veículo | `PUT` | `/vehicles/{vehicleId}` |
| Desativar veículo | `PATCH` | `/vehicles/{vehicleId}/active` |
| Listar manutenções | `GET` | `/vehicles/{vehicleId}/maintenance` |
| Criar manutenção | `POST` | `/vehicles/{vehicleId}/maintenance` |
| Detalhes da manutenção | `GET` | `/maintenance/{maintenanceId}` |
| Atualizar manutenção | `PUT` | `/maintenance/{maintenanceId}` |
| Consultar peças da manutenção | `GET` | `/maintenance/{maintenanceId}/parts` |
| Remover manutenção | `DELETE` | `/maintenance/{maintenanceId}` |
| Upload de foto | `POST` | `/maintenance/{maintenanceId}/photos` |

### Resposta padrão de erro

```json
{
  "message": "Descrição legível do erro",
  "code": "VALIDATION_ERROR",
  "errors": {
    "fieldName": ["Mensagem de validação"]
  }
}
```

O frontend deve mapear `errors` para os campos correspondentes e mostrar mensagens gerais apenas quando não houver erro por campo.

## 9. Modelos TypeScript sugeridos

```typescript
interface Account {
  accountId: number;
  userName: string;
  email: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Vehicle {
  vehicleId: number;
  accountId: number;
  make: string;
  model: string;
  version?: string;
  manufactureYear?: number;
  modelYear?: number;
  plate: string;
  vin: string;
  color?: string;
  currentMileageKm: number;
  isActive: boolean;
}

interface Maintenance {
  maintenanceId: number;
  vehicleId: number;
  serviceCenterId: number;
  maintenanceDate: string;
  odometerKm: number;
  maintenanceType: string;
  description: string;
  laborCost: number;
  otherCost: number;
  notes?: string;
}

interface MaintenancePart {
  maintenancePartId: number;
  maintenanceId: number;
  partId: number;
  quantity: number;
  unitCost: number;
  discount: number;
  totalCost: number;
  notes?: string;
}

interface MaintenancePhoto {
  photoId: number;
  maintenanceId: number;
  photoType: "Before" | "After";
  fileName: string;
  storageKey: string;
  fileUrl: string;
  contentType: string;
  fileSizeBytes: number;
  caption?: string;
  sortOrder: number;
}
```

## 10. Estado da interface

Todas as operações assíncronas devem contemplar:

- Estado inicial.
- Estado de carregamento.
- Estado vazio.
- Estado de sucesso.
- Estado de erro.
- Estado de ausência de autorização.
- Estado offline, quando aplicável.

### Padrões

- Bloquear o botão do formulário durante o envio.
- Preservar dados digitados após uma falha.
- Exibir mensagens claras e acionáveis.
- Permitir tentar novamente após erro temporário.
- Não exibir dados sensíveis em URLs ou logs.

## 11. Estados vazios

Exemplos:

- Nenhum veículo: orientar o usuário a cadastrar o primeiro veículo.
- Nenhuma manutenção: orientar o cadastro da primeira manutenção.
- Nenhuma peça: indicar que peças são opcionais.
- Nenhuma foto: mostrar área vazia sem erro.
- Nenhum gasto no período: exibir zero e explicar o período selecionado.

## 12. Segurança no frontend

### 12.1. Modelo de ameaça mínimo

O frontend deve ser desenvolvido assumindo as seguintes ameaças:

- Roubo ou reutilização de sessão.
- Manipulação de identificadores de veículos, manutenções e contas.
- XSS por dados vindos da API ou de campos exibidos na interface.
- CSRF em aplicações que utilizam cookies.
- Upload de arquivos maliciosos ou inadequados.
- Vazamento de documentos, endereços, telefones, placas, VIN e histórico.
- Exposição excessiva em logs, analytics, cache ou URLs.
- Engenharia por meio de mensagens de erro detalhadas.
- Dependências vulneráveis ou scripts fornecidos por terceiros.
- Uso indevido de funcionalidades por usuários com perfil insuficiente.
- Perda de dados por concorrência ou envio duplicado.

Para cada funcionalidade, a implementação deve identificar quais ameaças se aplicam e quais controles são utilizados.

### 12.2. Autenticação e sessão

- Preferir sessão baseada em cookie seguro, `HttpOnly`, `Secure` e `SameSite` apropriado.
- Se tokens forem usados, seguir a orientação de segurança do backend e evitar `localStorage` quando houver opção mais segura.
- Nunca colocar senha, token ou identificador de sessão em URL, log ou analytics.
- Implementar expiração, renovação controlada e encerramento imediato da sessão após logout.
- Detectar sessão expirada e redirecionar sem preservar dados privados no estado ou cache.
- Desabilitar operações sensíveis durante a renovação da sessão.
- Exibir erros genéricos de login, evitando confirmar se o e-mail ou usuário existe.
- Aplicar proteção contra ataques de força bruta no backend.
- Não criar um segundo controle de autorização no frontend como substituto da autorização do servidor.
- Revogar ou atualizar a interface ao perder privilégios.
- Limpar dados específicos do usuário ao trocar de conta.

### 12.3. Autorização e controle de acesso

- Esconder ações não permitidas somente como melhoria da interface.
- Validar cada recurso por conta no backend.
- Nunca aceitar `AccountId`, `VehicleId` ou `MaintenanceId` como prova de posse pelo frontend.
- Confirmar propriedade antes de mostrar dados, baixar documentos ou remover fotos.
- Usar identificadores opacos quando houver risco de enumeração.
- Mapear erros `401` e `403` em estados separados.
- Redirecionar `403` sem revelar se o recurso existe.
- Desabilitar ou remover controles de administração caso o usuário não possua o perfil requerido.

### 12.4. Proteção contra XSS

- Preferir renderização segura por meio de JSX ou do mecanismo automático de escape do framework.
- Nunca usar HTML não confiável por meio de `dangerouslySetInnerHTML`, `v-html` ou APIs equivalentes sem sanitização rigorosa.
- Sanitizar e validar qualquer conteúdo marcado como rich text.
- Não construir URLs ou atributos HTML com dados não confiados.
- Não utilizar `eval`, `new Function`, `document.write` ou execução dinâmica de código.
- Validar o protocolo de links externos e bloquear `javascript:`, `data:` e protocolos desconhecidos.
- Validar URLs de fotos recebidas pela API antes da renderização.
- Configurar CSP em produção para impedir scripts inline e origens não autorizadas.

### 12.5. Proteção contra CSRF

- Usar cookies `SameSite` seguros e token CSRF quando exigido pelo backend.
- Não compartilhar token CSRF em atributos públicos ou URLs.
- Revalidar a sessão para operações sensíveis.
- Aplicar controle de origem e referências permitidas no backend.
- Não utilizar `GET` para alterar dados.

### 12.6. Dados pessoais e dados sensíveis

- Minimizar os dados armazenados localmente.
- Não persistir senha, número de documento completo, telefone completo ou detalhes de endereço em cache do navegador.
- Mascarar dados sensíveis na interface quando o valor completo não for necessário.
- Não incluir dados pessoais em URLs, filtros persistentes, títulos ou analytics.
- Evitar copiar dados sensíveis para áreas de transferência sem necessidade.
- Permitir download ou visualização apenas após autorização.
- Limitar tempo de retenção de dados privados em memória e cache.
- Anunciar apenas a quantidade necessária em dashboard e notificações.

### 12.7. Validação e integridade

- Validar formato, comprimento, obrigatório, intervalo e enumeração.
- Aplicar limites consistentes com os campos do banco.
- Validar anos entre 1886 e 2200.
- Validar quilometragem, custos e estoque como valores não negativos quando aplicável.
- Impedir valores com precisão incompatível ou tipos inesperados.
- Normalizar entradas apenas depois da validação.
- Não confiar em IDs, totais ou custos calculados pelo cliente.
- Sempre recalcular o total das peças e indicadores no backend.
- Impedir envio duplicado com estados de carregamento e idempotência quando disponível.

### 12.8. Upload seguro

- Validar tamanho máximo, extensão e MIME antes do envio.
- Confirmar o tipo real no backend.
- Restringir fotos a formatos aprovados.
- Não permitir HTML, SVG ativo, executáveis ou arquivos compactados em upload público.
- Não usar o nome original como caminho final ou identificador permanente.
- Usar URLs assinadas ou entrega controlada para arquivos privados.
- Não executar ou visualizar arquivos usando o contexto da aplicação.
- Usar URL separada ou CDN seguro para conteúdo enviado pelo usuário.
- Limitar quantidade e tamanho por manutenção.
- Remover referências e arquivos de acordo com a política de retenção.
- Validar dimensão e capacidade de processamento de imagens no backend.

### 12.9. Erros, logs e observabilidade

- Mostrar mensagens de usuário sem stack trace, SQL, servidor ou caminho interno.
- Registrar somente metadados necessários com correlation ID.
- Redigir ou omitir dados pessoais dos logs.
- Nunca registrar payload completo de formulários.
- Não enviar tokens, cookies ou cabeçalhos de autorização ao monitoramento.
- Considerar todos os analytics como repositórios potencialmente públicos.
- Registrar eventos de segurança sem criar registros excessivos de dados pessoais.

### 12.10. Dependências e cadeia de fornecimento

- Usar versões fixadas ou lockfile.
- Executar auditoria automática de dependências.
- Bloquear merges com vulnerabilidades críticas não justificadas.
- Evitar dependências abandonadas ou sem manutenção.
- Limitar permissões de scripts de build e geração de pacotes.
- Verificar integridade e procedência de pacotes.
- Atualizar framework, bibliotecas de autenticação e componentes de formulário com prioridade.
- Remover dependências não utilizadas.

## 12.11. Comprometimento e vazamento

O projeto deve impedir que falhas isoladas se transformem em comprometimento global:

- Segregação de serviços e contas por menor privilégio.
- Segredos separados por ambiente e capacidade.
- Rotação automática ou programada de credenciais.
- Revogação imediata de sessões e chaves suspeitas.
- Bloqueio rápido de recursos de upload ou acesso comprometidos.
- Limitação de taxa em login, criação de conta, recuperação de senha e APIs sensíveis.
- Detecção de padrões anormais de leitura ou exportação.
- Alertas para volume incomum de dados, falhas repetidas de autorização e acessos fora do padrão.
- Desabilitamento seguro de funcionalidades quando houver incidente ativo.
- Preservação mínima de evidências para investigação.
- Nenhuma cópia de dados privados em tickets, capturas de tela ou canais não autorizados.
- Plano testado de revogação, contenção, recuperação e comunicação.

### 12.11.1. Proteção contra vazamento por terceiras partes

- Fazer inventário de todas as integrações que recebem dados do usuário.
- Impedir integrações não aprovadas.
- Permitir somente os campos indispensáveis.
- Impedir que analytics ou suporte receba conteúdo pessoal bruto.
- Revisar contratos e retenção dos fornecedores.
- Remover integrações que não possam demonstrar controles adequados.
- Proibir envio de documentos, senha, VIN ou histórico completo a provedores não autorizados.
- Garantir que provedores externos não tenham acesso direto ao banco.

## 12.13. Segurança por funcionalidade

Cada tela deve cumprir os controles abaixo:

| Funcionalidade | Controles obrigatórios |
|---|---|
| Login e cadastro | Mensagens genéricas, validação forte, ausência de token em URL, proteção contra força bruta no backend e rate limiting |
| Perfil | Autorização por conta, mascaramento de dados sensíveis, validação de dados pessoais e prevenção de alteração indevida |
| Endereços e telefones | Autorização por conta, exclusão segura, mascaramento e retenção mínima |
| Documentos | Nunca usar em URL ou log, mascaramento, download autorizado e criptografia pelo backend |
| Contatos de emergência | Limite de dados expostos, validação de contato e autorização por conta |
| Veículos | Validação de VIN e placa, autorização por proprietário, identificadores opacos e proteção contra enumeração |
| Manutenções | Validação de quilometragem e custos, controle de concorrência e autorização por veículo |
| Peças | Recálculo no backend, limites numéricos e validação de desconto |
| Fotos | MIME real, limite de tamanho, nomes seguros, entrega autorizada e remoção segura |
| Dashboard | Apenas dados agregados autorizados, sem identificadores desnecessários e cache curto |
| Administração | Menor privilégio, confirmação reforçada e auditoria de ações sensíveis |

## 12.14. Cabeçalhos e configuração de produção

O ambiente de produção deve adotar uma política semelhante a:

```text
Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; img-src 'self' https://origem-imagens-aprovada
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), geolocation=(), microphone=()
```

Os valores devem ser ajustados ao domínio de imagens, analytics e provedores realmente utilizados. O CSP não deve ser enfraquecido com `unsafe-eval` ou `unsafe-inline` sem justificativa formal e risco documentado.

## 13. Responsividade

### Breakpoints sugeridos

- Mobile: até 640 px.
- Tablet: 641 px a 1024 px.
- Desktop: acima de 1024 px.

### Requisitos

- Navegação lateral ou menu colapsado em telas menores.
- Tabelas convertidas em cartões ou rolagem horizontal controlada.
- Formulários em uma coluna no mobile.
- Fotos com proporção consistente e carregamento otimizado.
- Botões principais com área de toque adequada.

## 14. Acessibilidade

- Usar elementos semânticos HTML.
- Associar rótulos a todos os campos.
- Informar campos obrigatórios.
- Não usar somente cor para indicar estado ou erro.
- Manter ordem de foco coerente.
- Fechar modais com Escape e retornar o foco.
- Informar estados de carregamento a tecnologias assistivas.
- Garantir contraste adequado.
- Não remover o contorno de foco sem substituto.
- Testar navegação por teclado.

## 15. Internacionalização e formato

O frontend pode iniciar em português do Brasil. Deve separar textos da implementação para permitir tradução futura.

Regras sugeridas:

- Moeda: padrão configurável, inicialmente `BRL`.
- Distância: quilômetros.
- Datas: `dd/MM/yyyy`.
- Data e hora: hora local acompanhada da zona adequada.
- Separadores numéricos conforme localização.

## 16. Performance

- Lazy loading de rotas.
- Paginação no histórico de manutenções.
- Paginação ou carregamento incremental de listas grandes.
- Evitar requisições duplicadas.
- Cachear apenas dados que possam ser atualizados.
- Invalidar cache após criação, edição ou exclusão.
- Comprimir imagens antes do upload quando permitido.
- Usar miniaturas ou variantes de tamanho para galerias.
- Cancelar requisições obsoletas ao mudar de página ou filtros.

## 17. Gerenciamento de sessão

O frontend deve centralizar:

- Conta autenticada.
- Token ou sessão do backend.
- Permissões disponíveis.
- Estado de carregamento da sessão.

Após logout:

- Limpar dados privados da sessão.
- Remover cache de dados do usuário.
- Redirecionar para login.
- Encerrar timers e listeners que dependem do usuário.

## 18. Testes

### Testes unitários

- Formatação de moeda.
- Formatação de datas.
- Cálculo do custo total das peças.
- Validação de anos e quilometragem.
- Regras de perfil e veículo.
- Estados de componentes.
- Sanitização e validação de URLs.
- Redação de dados sensíveis em mensagens e logs.
- Proteção contra dados não seguros em templates e links.
- Máscara e validação de telefone celular.
- Conversão de `dd/MM/aaaa` para data ISO.
- Máscaras `R$` em mão de obra, peças e outros custos.
- Soma de expressões monetárias e cálculo por quantidade.
- Ocultação de manutenções de veículos inativos.

### Testes de integração

- Login e logout.
- Cadastro e atualização de perfil.
- CRUD de veículos.
- CRUD de manutenções.
- Atualização dos dados do perfil imediatamente após salvar.
- Persistência e consulta das peças de uma manutenção.
- Atualização da manutenção pela tela de detalhes.
- Persistência e reutilização do centro de serviço.
- Ocultação de manutenções pertencentes a veículos inativos.
- Bloqueio de nova manutenção para veículo inativo.
- Upload e remoção de fotos.
- Mapeamento de erros da API.
- Proteção de rotas.
- Troca de sessão entre contas.
- Expiração e renovação segura da sessão.
- Bloqueio de acesso a recurso de outro usuário.
- Resposta segura para `401`, `403` e erro de validação.
- Cancelamento e tratamento seguro de requisições concorrentes.
- Comportamento seguro diante de CSP, cookies bloqueados e ausência de conexão.

### Testes de segurança

- Teste de XSS com entradas maliciosas em nomes, descrições, notas e legendas.
- Teste de navegação protegida sem sessão e com perfil insuficiente.
- Teste de controle de propriedade em veículos e manutenções.
- Teste de CSRF em operações que alteram dados.
- Teste de upload com extensão falsa, arquivo grande, MIME incorreto e conteúdo executável.
- Teste de vazamento de dados em logs, DOM, cache, URL e analytics.
- Teste de token exposto em storage, URL ou página de erro.
- Revisão automatizada de dependências e licenças.
- Análise estática para detectar HTML inseguro e uso de APIs inseguras.

### Testes de ponta a ponta

Fluxos mínimos:

1. Cadastrar conta.
2. Fazer login.
3. Completar dados pessoais.
4. Cadastrar veículo.
5. Registrar manutenção.
6. Adicionar peças.
7. Adicionar fotos.
8. Consultar total de gastos.
9. Atualizar a quilometragem do veículo.
10. Fazer logout.

## 19. Qualidade e observabilidade

- Linter e formatador configurados no projeto.
- Compilação sem erros ou avisos críticos.
- Logging controlado de exceções.
- Não enviar senha, token ou documento aos logs.
- Redigir dados pessoais em toda mensagem de telemetria.
- Nenhum identificador sensível em `Referrer`, analytics ou URLs compartilháveis.
- Monitoramento opcional de erros em produção.
- Variáveis de ambiente apenas com valores públicos no cliente.
- Os eventos de segurança devem incluir apenas metadados necessários e correlation ID.
- Páginas com dados privados devem desabilitar cache ou permitir apenas armazenamento controlado.

## 19.1. Critérios de aceite de segurança

Uma entrega não é concluída enquanto houver qualquer uma destas condições:

- Qualquer operação sensível depende apenas da UI para autorização.
- Qualquer segredo, token ou dado de banco aparece no bundle cliente.
- Qualquer dado pessoal é registrado em log ou analytics.
- Qualquer upload não possui validação real no backend.
- Qualquer estado de sessão permite acesso após logout ou troca de conta.
- Qualquer erro revela SQL, stack trace, servidor ou detalhes internos.
- Qualquer vulnerabilidade crítica conhecida permanece sem mitigação ou exceção formal.
- Os testes de segurança dos fluxos críticos não passam.

## 19.2. Resposta a incidentes

Cada incidente deve seguir um plano obrigatório:

1. Isolar o componente comprometido.
2. Revogar sessões, tokens e credenciais suspeitas.
3. Bloquear endpoints, uploads ou integrações comprometidos.
4. Preservar evidências mínimas necessárias à investigação.
5. Avaliar quais dados e usuários podem ter sido afetados.
6. Corrigir a causa raiz antes de reativar o componente.
7. Rotacionar todas as credenciais potencialmente expostas.
8. Informar responsáveis e pessoas afetadas conforme obrigação legal.
9. Executar nova revisão de segurança antes da restauração.
10. Registrar lições aprendidas e bloquear regressão por teste automatizado.

O frontend não deve ocultar automaticamente um incidente, continuar enviando dados para uma origem suspeita ou manter sessão ativa após perda de integridade da API.

## 20. Configuração de ambiente

Exemplo de variáveis públicas:

```text
VITE_API_BASE_URL=https://api.example.local
VITE_APP_NAME=Histórico de Manutenção
VITE_DEFAULT_LOCALE=pt-BR
```

O nome das variáveis depende do framework. Nenhuma credencial do banco ou segredo privado deve ser configurado no frontend.

## 21. Entregáveis sugeridos

Fase 1:

- Estrutura inicial do projeto.
- Layout principal.
- Autenticação.
- Página de perfil.
- CRUD de veículos.
- Gate obrigatório de segurança: autenticação, autorização, XSS, CSP e proteção de dados.

Fase 2:

- CRUD de manutenções.
- Cadastro de peças.
- Dashboard.
- Upload de fotos.
- Gate obrigatório de segurança: uploads, ownership, concorrência e retenção.

Fase 3:

- Planejamento de próximas manutenções.
- Indicadores e gráficos.
- Filtros por período e veículo.
- Melhorias de acessibilidade.
- Testes de ponta a ponta.
- Gate obrigatório de segurança: auditoria, dependências, headers, observabilidade e revisão de ameaças.

## 22. Relação com o banco de dados

O frontend deve refletir os principais módulos físicos do banco:

- `user.Account`, `user.Person`, `user.Document`, `user.Address`, `user.Phone` e `user.EmergencyContact`: identidade e dados da pessoa.
- `user.Role` e `user.AccountRole`: perfis e autorização.
- `vehicle.Vehicle`: veículos do usuário.
- `vehicle.Maintenance`: histórico e custos de manutenção.
- `vehicle.MaintenancePart`: peças associadas.
- `vehicle.MaintenancePhoto`: fotos antes e depois.
- `vehicle.Part`: catálogo de peças.
- `vehicle.ServiceCenter`: oficinas e centros de serviço.

O detalhamento das tabelas e relações está disponível em [DATABASE.md](./DATABASE.md).

## 23. Estado atual da implementação

O sistema implementado atualmente entrega:

- Frontend integrado à API ASP.NET Core em `http://localhost:5147`.
- Persistência no SQL Server `HistCarDB`.
- Cadastro, login, logout e perfil.
- Máscara de telefone celular e data de nascimento em `dd/MM/aaaa`.
- Atualização imediata do perfil após salvar.
- Cadastro, edição e desativação de veículos.
- Ocultação de veículos inativos na manutenção.
- Cadastro e edição de manutenções.
- Centro de serviço persistido em `vehicle.ServiceCenter`.
- Grid de peças com quantidade, descrição e valor unitário.
- Totais por peça e total geral em reais.
- Máscara `R$` em mão de obra, peças e outros custos.
- Tema visual em azul no estilo Microsoft.
