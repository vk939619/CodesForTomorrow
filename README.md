# Chat Backend (Postgres + Firestore)

Assignment project for a Node.js backend role.

Users & chats live in **PostgreSQL**. Messages, read receipts, and last-seen pointers live in **Firebase Firestore** (or an in-memory mock for local runs).

## Stack

- Node.js + TypeScript (strict)
- Express
- Prisma + PostgreSQL
- Firebase Admin / Firestore

## What it does

### Required APIs

| Method | Path | Notes |
|--------|------|--------|
| `POST` | `/chat/create` | Create or return existing 1:1 chat (`userAid`, `userBid`) → `{ chatId }` |
| `POST` | `/chat/:chatId/message/send` | Send message (`senderId`, `text`) → stored in Firestore w/ timestamp |
| `GET`  | `/chat/:chatId/messages?limit=50` | Messages ordered by timestamp |
| `POST` | `/chat/:chatId/message/:messageId/read` | Mark read (`userId`) |
| `POST` | `/chat/:chatId/lastseen` | Update last seen (`userId`, `messageId`) |
| `GET`  | `/user/:userId/chats` | List chats + member ids from Postgres |

### Bonus

- Group chats: `POST /chat/group`, `POST /chat/:chatId/members`
- Edit message: `PATCH /chat/:chatId/message/:messageId`
- Soft-delete message: `DELETE /chat/:chatId/message/:messageId`

Also added small helper endpoints so the API is actually usable without hacking the DB:

- `POST /user` / `GET /user` — create & list users
- `GET /chat/:chatId/lastseen/:userId`
- `GET /health`

## Data split

**Postgres**

- `users`
- `chats` (`DIRECT` | `GROUP`)
- `chat_members`

**Firestore**

```
chats/{chatId}/messages/{messageId}
  senderId, text, createdAt, updatedAt, deletedAt, readBy{userId: iso}

chats/{chatId}/lastSeen/{userId}
  messageId, updatedAt
```

## Setup

### 1. Install

```bash
npm install
```

### 2. Postgres

Easiest path — docker:

```bash
docker compose up -d
```

Copy env:

```bash
cp .env.example .env
```

Push schema + seed a couple of users:

```bash
npx prisma db push
npm run db:seed
```

### 3. Firestore

By default `USE_FIRESTORE_MOCK=true` so you can run everything without a Firebase project.

To hit real Firestore:

1. Create a Firebase project + Firestore DB
2. Download a service account JSON → `firebase-service-account.json`
3. In `.env`:
   - `USE_FIRESTORE_MOCK=false`
   - `FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json`

### 4. Run

```bash
npm run dev
```

Server starts on `http://localhost:3000`.

## Quick smoke test

After seeding, grab the printed user ids (or `GET /user`).

```bash
# create / get 1:1 chat
curl -X POST http://localhost:3000/chat/create \
  -H "Content-Type: application/json" \
  -d '{"userAid":"<ALICE_ID>","userBid":"<BOB_ID>"}'

# send a message
curl -X POST http://localhost:3000/chat/<CHAT_ID>/message/send \
  -H "Content-Type: application/json" \
  -d '{"senderId":"<ALICE_ID>","text":"hey bob"}'

# list messages
curl "http://localhost:3000/chat/<CHAT_ID>/messages?limit=50"

# mark read
curl -X POST http://localhost:3000/chat/<CHAT_ID>/message/<MSG_ID>/read \
  -H "Content-Type: application/json" \
  -d '{"userId":"<BOB_ID>"}'

# last seen
curl -X POST http://localhost:3000/chat/<CHAT_ID>/lastseen \
  -H "Content-Type: application/json" \
  -d '{"userId":"<BOB_ID>","messageId":"<MSG_ID>"}'

# chats for a user
curl http://localhost:3000/user/<ALICE_ID>/chats
```

### Group chat (bonus)

```bash
curl -X POST http://localhost:3000/chat/group \
  -H "Content-Type: application/json" \
  -d '{"name":"weekend plans","createdBy":"<ALICE_ID>","memberIds":["<BOB_ID>","<CAROL_ID>"]}'
```

## Design notes

- Creating a 1:1 chat is idempotent — same pair returns the same `chatId`.
- Membership is checked before send / read / last-seen so you can't write into a chat you aren't in.
- Deletes are soft (`deletedAt`) so receipts / last-seen history don't break.
- Only the original sender can edit or delete a message.
- Mock Firestore implements the same interface as the real store, so swapping is a config change.

## Scripts

| Script | What |
|--------|------|
| `npm run dev` | tsx watch |
| `npm run build` | compile to `dist/` |
| `npm start` | run compiled |
| `npm run db:push` | sync Prisma schema |
| `npm run db:seed` | seed Alice / Bob / Carol |

## Project layout

```
src/
  app.ts
  index.ts
  config/
  db/
  firestore/       # real + mock message stores
  middleware/
  routes/
  services/
  types/
  utils/
prisma/
  schema.prisma
  seed.ts
```
