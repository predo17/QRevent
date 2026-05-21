# QRevent 
---

# 🚀 Arquitetura do Backend

## Por que Hono em vez de Express?

- **TypeScript nativo** — tipagem precisa de rotas, middlewares e handlers sem configuração extra
- **Performance** — ~2–3× mais rápido que Express em benchmarks HTTP
- **Portabilidade** — roda em Node.js, Cloudflare Workers e Deno sem alterações
- **Middleware moderno** — integração limpa com Zod para validação de schemas
---

## Estrutura de Pastas

```
backend/
├── src/
│   ├── index.ts              # Aplicação principal (define rotas)
│   ├── types.ts              # Tipos TypeScript globais
│   ├── handlers/             # Lógica das rotas
│   │   ├── auth.ts           # Registro e login
│   │   ├── events.ts         # Criar e listar eventos
│   │   └── checkins.ts       # Check-in e listar presenças
│   ├── middleware/           # Middlewares compartilhados
│   │   └── auth.ts           # Validação JWT
│   ├── lib/                  # Utilitários
│   │   └── prisma.ts         # Cliente Prisma configurado
│   └── types/                # (descontinuado, usar types.ts)
├── prisma/
│   ├── schema.prisma         # Definição do banco
│   └── migrations/           # Histórico de alterações
└── package.json              # Dependências
```

### Por que essa estrutura?

- **`handlers/`** → Separar a lógica de negócio das rotas
- **`middleware/`** → Reutilizar validações e autenticação
- **`lib/`** → Ferramentas e configurações compartilhadas
- **Fácil manutenção** → Cada arquivo tem uma responsabilidade clara

---
## Autenticação
 
O sistema usa **JWT (JSON Web Token)** stateless — sem sessões armazenadas no servidor.
 
```
POST /users          →  Senha hasheada com bcryptjs (10 rounds)
                              ↓
POST /auth/login     →  Senha comparada com hash → JWT gerado (7 dias)
                              ↓
Rotas protegidas     →  Header: Authorization: Bearer {token}
                              ↓
authMiddleware       →  Token verificado → userId e role extraídos
                              ↓
Handler              →  Requisição processada com contexto do usuário
```
 
**Payload do token:**
 
```json
{
  "userId": "uuid-do-usuario",
  "role": "ADMIN | USER",
  "iat": 1716307200,
  "exp": 1716912000
}
```
 
---
 
## Rotas da API
 
### Públicas
 
| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/users` | Registrar novo usuário |
| `POST` | `/auth/login` | Autenticar e obter token JWT |
 
### Protegidas (requer `Authorization: Bearer {token}`)
 
| Método | Rota | Role exigida | Descrição |
|---|---|---|---|
| `GET` | `/events` | USER / ADMIN | Listar todos os eventos |
| `GET` | `/events/:id` | USER / ADMIN | Obter evento por ID |
| `POST` | `/events` | **ADMIN** | Criar evento e gerar QR Code |
| `POST` | `/events/:id/checkin` | USER / ADMIN | Registrar presença via QR Code |
| `GET` | `/events/:id/checkins` | **ADMIN** | Listar presenças de um evento |
 
---
 
## Referência da API
 
### `POST /users` — Registrar usuário
 
```bash
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"name":"João Silva","email":"joao@email.com","password":"senha123"}'
```
 
**Resposta `201`:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "João Silva",
  "email": "joao@email.com",
  "role": "USER",
  "createdAt": "2026-05-21T18:00:00.000Z"
}
```
 
---
 
### `POST /auth/login` — Autenticar
 
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"joao@email.com","password":"senha123"}'
```
 
**Resposta `200`:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "João Silva",
    "email": "joao@email.com",
    "role": "USER"
  }
}
```
 
---
 
### `POST /events` — Criar evento `[ADMIN]`
 
```bash
curl -X POST http://localhost:3000/events \
  -H "Authorization: Bearer {TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Conferência Tech 2026",
    "description": "Grande conferência anual",
    "date": "2026-06-15T10:00:00Z",
    "location": "São Paulo, SP"
  }'
```
 
**Resposta `201`:**
```json
{
  "id": "660f8400-e29b-41d4-a716-446655440111",
  "title": "Conferência Tech 2026",
  "qrToken": "770g9500-f30c-52e5-b827-557766551222",
  "createdAt": "2026-05-21T18:00:00.000Z"
}
```
 
> O campo `qrToken` é o UUID único que deve ser codificado no QR Code do evento.
 
---
 
### `POST /events/:id/checkin` — Registrar presença
 
```bash
curl -X POST http://localhost:3000/events/{EVENT_ID}/checkin \
  -H "Authorization: Bearer {TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"qrToken":"770g9500-f30c-52e5-b827-557766551222"}'
```
 
**Resposta `201`:**
```json
{
  "id": "880h0600-g41d-63f6-c938-668877662333",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "eventId": "660f8400-e29b-41d4-a716-446655440111",
  "checkedAt": "2026-05-21T18:30:00.000Z"
}
```
 
**Erros possíveis:**
 
| Código | Motivo |
|---|---|
| `401` | Token JWT ausente ou inválido |
| `401` | QR Code incorreto para este evento |
| `400` | Usuário já realizou check-in neste evento |
| `404` | Evento não encontrado |
 
---
 
### `GET /events/:id/checkins` — Listar presenças `[ADMIN]`
 
```bash
curl http://localhost:3000/events/{EVENT_ID}/checkins \
  -H "Authorization: Bearer {TOKEN}"
```
 
**Resposta `200`:**
```json
{
  "eventId": "660f8400-e29b-41d4-a716-446655440111",
  "totalCheckIns": 1,
  "checkIns": [
    {
      "id": "880h0600-g41d-63f6-c938-668877662333",
      "checkedAt": "2026-05-21T18:30:00.000Z",
      "user": {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "name": "João Silva",
        "email": "joao@email.com",
        "role": "USER"
      }
    }
  ]
}
```
 
---
 
## Segurança
 
| Mecanismo | Implementação | Finalidade |
|---|---|---|
| Hash de senha | bcryptjs — 10 rounds de salt | Armazenar senhas com segurança |
| Token de acesso | JWT assinado com `JWT_SECRET` | Autenticação stateless |
| Expiração de token | 7 dias | Limitar janela de comprometimento |
| Controle de acesso | Verificação de `role` por rota | Separar permissões ADMIN / USER |
| Check-in único | `@@unique([userId, eventId])` | Impedir presença duplicada no banco |
 
---

## 🔒 Middleware de Autenticação

Implementado em `src/middleware/auth.ts`:

```typescript
export const authMiddleware = async (c: any, next: any) => {
  // 1. Extrai o token do header Authorization
  const authHeader = c.req.header('Authorization')
  
  // 2. Valida o formato (deve ser "Bearer {token}")
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized' }, 401)
  }

  // 3. Remove "Bearer " e pega o token
  const token = authHeader.substring(7)
  
  // 4. Verifica se o token é válido
  const payload = verifyToken(token)
  if (!payload) {
    return c.json({ error: 'Invalid token' }, 401)
  }

  // 5. Armazena o usuário no contexto da requisição
  c.set('user', payload)
  
  // 6. Permite que a requisição continue
  await next()
}
```

**Como é usado:**
```typescript
// Rotas protegidas recebem o middleware como parâmetro
app.post('/events', authMiddleware, createEvent)
app.get('/events/:eventId/checkins', authMiddleware, getEventCheckIns)
```

---

## 🔐 Segurança Implementada

### 1. **bcryptjs - Hash de Senha**
- Criptografia de mão única
- Impossível recuperar a senha original
- 10 rounds de salt (aleatoriedade adicionada)
- Padrão de mercado

```typescript
// Registrar
const hashedPassword = await bcrypt.hash(password, 10)

// Login
const isValid = await bcrypt.compare(password, hashedPassword)
```

### 2. **JWT - Token Seguro**
- Assinado com chave secreta (`JWS_SCRET`)
- Expira em 7 dias (reduz risco se comprometido)
- Impossível falsificar sem a chave
- Sem estado no servidor (escalável)

### 3. **Validação de Permissões**
- Apenas ADMIN pode criar eventos
- Apenas ADMIN pode listar check-ins
- Usuário comum só pode fazer check-in

### 4. **Regra Única no Banco**
- Cada usuário só pode fazer 1 check-in por evento
- Impedido pela constraint `@@unique([userId, eventId])`
- Garante integridade dos dados

---

## 📦 Dependências Utilizadas

| Pacote | Versão | Por quê |
|--------|--------|--------|
| `hono` | ^4.12.21 | Framework HTTP moderno |
| `@hono/node-server` | ^1.19.14 | Servidor Node.js para Hono |
| `jsonwebtoken` | ^9.0.0 | Geração e validação de JWT |
| `bcryptjs` | ^2.4.3 | Hash seguro de senhas |
| `zod` | ^3.22.0 | Validação de schemas (futura) |
| `@prisma/client` | ^7.8.0 | ORM para banco de dados |
| `typescript` | ^5.8.3 | Tipagem estática |

---

## 🚀 Como Iniciar o Servidor

```bash
# Instalar dependências
npm -w backend install

# Iniciar em desenvolvimento (com hot reload)
npm -w backend run dev

# Build para produção
npm -w backend run build

# Iniciar em produção
npm -w backend run start
```

O servidor estará disponível em: `http://localhost:3000`

---