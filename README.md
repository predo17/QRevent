# QRevent

Foram criadas 3 tabelas principais no banco PostgreSQL:

- `User`
- `Event`
- `CheckIn`

Essas tabelas são responsáveis por armazenar:
- usuários da plataforma
- eventos cadastrados
- registros de check-in dos participantes

---

# Schema Prisma

```prisma
enum Role {
  ADMIN
  USER
}

model User {
  id        String    @id @default(uuid())
  name      String
  email     String    @unique
  password  String
  role      Role      @default(USER)
  createdAt DateTime  @default(now())
  checkIns  CheckIn[]
}

model Event {
  id          String    @id @default(uuid())
  title       String
  description String?
  date        DateTime
  location    String?
  qrToken     String    @unique
  createdAt   DateTime  @default(now())
  checkIns    CheckIn[]
}

model CheckIn {
  id        String   @id @default(uuid())
  userId    String
  eventId   String
  checkedAt DateTime @default(now())

  event Event @relation(fields: [eventId], references: [id])
  user  User  @relation(fields: [userId], references: [id])

  @@unique([userId, eventId])
}
```

---

# Explicação das Tabelas

## User

Tabela responsável por armazenar os usuários da aplicação.

### Campos:
- `id` → Identificador único do usuário
- `name` → Nome do usuário
- `email` → Email único
- `password` → Senha criptografada
- `role` → Permissão do usuário (`ADMIN` ou `USER`)
- `createdAt` → Data de criação do usuário

### Relações:
Um usuário pode possuir vários check-ins:

```txt
User 1:N CheckIn
```

---

## Event

Tabela responsável por armazenar os eventos cadastrados.

### Campos:
- `id` → Identificador único do evento
- `title` → Nome do evento
- `description` → Descrição do evento
- `date` → Data do evento
- `location` → Localização do evento
- `qrToken` → Token único utilizado para geração do QR Code
- `createdAt` → Data de criação do evento

### Relações:
Um evento pode possuir vários check-ins:

```txt
Event 1:N CheckIn
```

---

## CheckIn

Tabela intermediária responsável por registrar a presença dos usuários nos eventos.

### Campos:
- `id` → Identificador do check-in
- `userId` → ID do usuário
- `eventId` → ID do evento
- `checkedAt` → Data e hora do check-in

### Relações:
Cada check-in pertence:
- a um usuário
- e a um evento

```txt
User 1:N CheckIn
Event 1:N CheckIn
```

---

# Regra Importante

```prisma
@@unique([userId, eventId])
```

Essa regra impede que um mesmo usuário realize mais de um check-in no mesmo evento.

---

# Relacionamentos do Banco

```txt
User ------< CheckIn >------ Event
```

Ou seja:
- um usuário pode participar de vários eventos
- um evento pode possuir vários participantes
- a tabela `CheckIn` faz a ligação entre ambos

---

# Comando utilizado para gerar as tabelas

```bash
npx prisma migrate dev --name init
```

Esse comando:
- cria a migration
- gera as tabelas no PostgreSQL
- atualiza o Prisma Client

```