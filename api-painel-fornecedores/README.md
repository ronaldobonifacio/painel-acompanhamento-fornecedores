# api-painel-fornecedores

API simples para expor relatórios de integrações de fornecedores.

## Tecnologias

- Node.js
- Express
- Microsoft SQL Server (mssql)
- helmet, cors, express-rate-limit

## Como rodar

1. Copie o arquivo `.env.example` (ou crie um `.env`) com as variáveis descritas abaixo.
1. Instale dependências:

```powershell
npm install
```

1. Rodar em desenvolvimento:

```powershell
npm run dev
```

1. Ou iniciar em produção:

```powershell
npm start
```

## Variáveis de ambiente (principais)

- PORT - porta do servidor (padrão 4000)
- NODE_ENV - `development` | `production`
- CORS_ORIGIN - orígens permitidos (separados por vírgula)

- DB_USER
- DB_PASSWORD
- DB_SERVER
- DB_NAME
- DB_ENCRYPT (true/false)
- DB_TRUST_SERVER_CERTIFICATE (true/false)
- DB_CONNECTION_TIMEOUT (ms)
- DB_REQUEST_TIMEOUT (ms)
- DB_POOL_MAX
- DB_POOL_MIN
- DB_POOL_IDLE_TIMEOUT
- DB_RETRY_ATTEMPTS
- DB_RETRY_DELAY (ms)

## Endpoints principais

- GET /api/health - checa saúde do serviço e conexão com banco
- GET /api/relatorio/:ano/:mes - retorna relatório agregado por fornecedor para o mês
- GET /api/users - exemplo estático de usuários

## Observações

- A rota de relatório consulta `comunicador.dbo.INTEGRACAO_FORNECEDORES` e retorna o último registro por dia por fornecedor.
- A consulta foi parametrizada para evitar injeção de SQL.

Contribuições e issues são bem-vindas.

