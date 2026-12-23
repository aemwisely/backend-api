# backend-api

NestJS monorepo แบบ Microservices: TypeORM, PostgreSQL, RabbitMQ, Hexagonal + Clean Architecture

```
HTTP ──> api-gateway ──RabbitMQ (request/reply)──> user-service ──> PostgreSQL
HTTP ──> api-gateway ──RabbitMQ──> auth-service ──RabbitMQ──> user-service   (login)
```

## โครงสร้าง

```
apps/
  api-gateway/src/
    common/filters/            HttpErrorFilter
    common/access/             AccessGuard, @RequirePermission()
    modules/user/              HTTP endpoint, เรียก user-service ผ่าน queue
    modules/role/              จัดการ role / permission (SYSTEM เท่านั้น)
    modules/auth/              login และ JWKS (public key)
  auth-service/src/
    modules/auth/              ออก access token (ที่เดียวที่ถือ private key) ไม่มี database
  user-service/src/
    database/                  data-source ของ TypeORM CLI และ migrations (JavaScript)
    modules/user/
      domain/                  entity + port (abstract class) ไม่รู้จัก NestJS / TypeORM
      application/             use case
      infrastructure/          adapter: TypeORM entity, repository
      presentation/            adapter: RabbitMQ message handler
      user.module.ts           ผูก port เข้ากับ adapter
    modules/role/              role, permission และสิทธิ์ของ user (โครงเดียวกับ modules/user)
libs/
  auth/        JwtAuthModule, @Public(), ตัวเลือก sign / verify ของ JWT
  common/      AppError, ทะเบียน error_code, ชื่อ role / permission (TypeScript ล้วน)
  contracts/   ชื่อ queue, message pattern, DTO ที่ใช้ร่วมกันระหว่าง app
  database/    DatabaseModule.forRoot(), databaseOptions() (อ่าน DB_*)
  logging/     LoggingModule.forRoot() (nestjs-pino)
  messaging/   MessagingModule, RpcClient, Microservice.start(), RpcExceptionFilter
  validation/  AppValidationPipe
```

ทิศทาง dependency: `presentation` / `infrastructure` → `application` → `domain`

## กติกาที่ lint บังคับ

- ห้าม `export function` ให้ใช้ class method หรือ async arrow `const`
- `domain/` ห้าม import `@nestjs/*`, `typeorm` และ layer ชั้นนอก

## เริ่มใช้งาน

ต้องมี Node 24, Yarn 1 และ PostgreSQL + RabbitMQ (หรือ Docker)

```bash
yarn install
cp .env.example .env    # แล้วแก้ credential ให้ตรงกับเครื่องของคุณ
```

สร้างคู่ key สำหรับ JWT ครั้งเดียว คำสั่งนี้ต่อท้ายไฟล์ `.env` ให้

```bash
KEY=$(openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048)
{
  echo
  echo "JWT_PRIVATE_KEY=$(echo "$KEY" | base64 | tr -d '\n')"
  echo "JWT_PUBLIC_KEY=$(echo "$KEY" | openssl pkey -pubout | base64 | tr -d '\n')"
} >> .env
unset KEY
```

เลือกอย่างใดอย่างหนึ่ง ทั้งสองแบบใช้ port 5432 / 5672 / 15672 จึงรันพร้อมกันไม่ได้

- **ใช้ PostgreSQL และ RabbitMQ ที่รันอยู่แล้ว:** สร้าง database แล้วใส่ค่า `DB_*` และ `RABBITMQ_URL` ของคุณใน `.env`
- **ใช้ compose ของ repo นี้:** `docker compose up -d --wait` (credential ตรงกับตัวอย่างด้านล่าง)

```bash
yarn migration:run
yarn start:dev user-service     # terminal 1
yarn start:dev auth-service     # terminal 2
yarn start:dev api-gateway      # terminal 3
```

ถ้าเครื่อง Apple Silicon ตั้ง `DOCKER_DEFAULT_PLATFORM=linux/amd64` ไว้ RabbitMQ จาก compose จะ start ไม่ขึ้น ให้ `unset DOCKER_DEFAULT_PLATFORM` ก่อน

## Environment variables

app และคำสั่ง migration อ่านไฟล์ `.env` ที่ root ตัวแปรที่ export ใน shell มีความสำคัญกว่า

```dotenv
# PostgreSQL (user-service, migration)
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=app
DB_PASSWORD="app"
DB_DATABASE=idea

# RabbitMQ: amqp://<user>:<password>@<host>:<port>/<vhost>
RABBITMQ_URL=amqp://app:app@127.0.0.1:5672/app

# JWT: RSA PEM ที่ encode เป็น base64 บรรทัดเดียว (วิธีสร้างอยู่ในหัวข้อ "เริ่มใช้งาน")
JWT_PRIVATE_KEY=
JWT_PUBLIC_KEY=

# api-gateway
PORT=3000

# Logging
LOG_LEVEL=info
LOG_PRETTY=true
```

| ตัวแปร | ใช้ที่ | จำเป็น |
|---|---|---|
| `DB_HOST` | user-service, migration | ใช่ |
| `DB_PORT` | user-service, migration | ใช่ |
| `DB_USERNAME` | user-service, migration | ใช่ |
| `DB_PASSWORD` | user-service, migration | ใช่ |
| `DB_DATABASE` | user-service, migration | ใช่ |
| `RABBITMQ_URL` | ทุก app | ใช่ |
| `JWT_PRIVATE_KEY` | auth-service เท่านั้น | ใช่ |
| `JWT_PUBLIC_KEY` | api-gateway และทุก app ที่ตรวจ token | ใช่ |
| `PORT` | api-gateway | ไม่ (3000) |
| `LOG_LEVEL` | ทุก app | ไม่ (info) |
| `LOG_PRETTY` | ทุก app | ไม่ (JSON) ตั้ง `true` เฉพาะ local |

- `DB_PASSWORD` ใส่ค่าตรง ๆ ในเครื่องหมายคำพูด ไม่ต้อง encode
- ตอน deploy ห้ามใส่ `JWT_PRIVATE_KEY` ให้ app อื่นนอกจาก auth-service ใครถือ key นี้ออก token แทน user คนไหนก็ได้
- user / password ใน `RABBITMQ_URL` ต้อง URL-encode อักขระพิเศษ เช่น `@` เป็น `%40`, `!` เป็น `%21`

## ลองเรียก API

```bash
curl -X POST http://127.0.0.1:3000/api/v1/users \
  -H 'content-type: application/json' \
  -d '{"email":"ann@example.com","first_name":"Ann","last_name":"Lee","password":"change-me-123"}'

curl -X POST http://127.0.0.1:3000/api/v1/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"ann@example.com","password":"change-me-123"}'
# { "access_token": "...", "token_type": "Bearer", "expires_in": 3600 }

AUTH='authorization: Bearer <access_token>'
curl -H "$AUTH" 'http://127.0.0.1:3000/api/v1/users?page=1&limit=10'
curl -H "$AUTH" http://127.0.0.1:3000/api/v1/users/me      # เจ้าของ token
curl -H "$AUTH" http://127.0.0.1:3000/api/v1/users/<id>
curl -X PATCH -H "$AUTH" http://127.0.0.1:3000/api/v1/users/<id> \
  -H 'content-type: application/json' \
  -d '{"first_name":"Anna"}'
curl -X PATCH -H "$AUTH" http://127.0.0.1:3000/api/v1/users/<id> \
  -H 'content-type: application/json' \
  -d '{"is_active":false}'                                        # ปิดใช้งานตัวเอง
curl -X DELETE -H "$AUTH" http://127.0.0.1:3000/api/v1/users/<id>    # 204, ต้องเป็น ADMIN หรือ SYSTEM
```

- `GET /users` รับ `page` (1), `limit` (10, สูงสุด 100) และ `pagination` (true) ตอบ `{ result, count, page, limit, page_count }` ถ้า `pagination=false` จะคืนทุกแถว
- `password` เก็บเป็น scrypt hash ไม่อยู่ใน response และแก้ผ่าน PATCH ไม่ได้
- `DELETE` เป็น soft delete (`deleted_at`) email ของ user ที่ลบแล้วสมัครใหม่ได้

- ทุก endpoint ขึ้นต้นด้วย `/api/v1` ถ้าต้องการ version อื่นให้ใส่ `@Version('2')` ที่ method หรือ `@Controller({ path, version: '2' })`
- Swagger UI: http://127.0.0.1:3000/api/v1/docs (JSON: `/api/v1/docs-json`)

## Authentication

`POST /auth/login` คืน access token เป็น JWT (RS256) อายุ 1 ชั่วโมง ผู้ตรวจใช้แค่ public key จึงตรวจได้เองโดยไม่ต้องเรียก auth-service

ทุก endpoint ของ api-gateway ต้องมี token ยกเว้นที่ใส่ `@Public()` (ตอนนี้คือ `POST /users`, login และ JWKS) endpoint ใหม่จึงถูกป้องกันเสมอ

ค่าที่ผู้ตรวจต้องเช็ก: `alg` = `RS256`, `iss` = `auth-service`, `aud` = `idea` และ `exp` ส่วน `sub` คือ user id

## Authorization (RBAC)

| ทำอะไร | USER | ADMIN | SYSTEM |
|---|---|---|---|
| ดู / แก้ / ปิดใช้งานตัวเอง | ได้ | ได้ | ได้ |
| ดูรายการและข้อมูลคนอื่น (`user:read`) | - | ได้ | ได้ |
| ลบคนอื่น (`user:delete`) | - | ได้ | ได้ |
| แก้ / ปิด / เปิดใช้งานคนอื่น (`user:update`) | - | - | ได้ |
| จัดการ role และมอบ role | - | - | ได้ |

- user ใหม่ได้ role `USER` เสมอ user หนึ่งคนมีได้หลาย role สิทธิ์นับรวมกัน
- `SYSTEM` ผ่านทุกการตรวจสิทธิ์ user ที่เป็น SYSTEM ไม่แสดงให้คนอื่นเห็น: ไม่อยู่ในรายการและ `count` และตอบ 404 เมื่อดูหรือลบ
- ไม่มีใครลบตัวเองได้ ให้ปิดใช้งานแทน ผู้ที่ปิดแล้ว login ไม่ได้ SYSTEM เปิดคืนได้ด้วย `PATCH {"is_active":true}`
- gateway ถามสิทธิ์จาก user-service ทุก request การลบ, ปิดใช้งาน หรือเปลี่ยน role จึงมีผลทันที app หรือ repo อื่นที่ตรวจแค่ JWT จะไม่รู้จนกว่า token หมดอายุ

ตั้ง SYSTEM คนแรก (สมัครผ่าน API ก่อน แล้วเปลี่ยน email ในคำสั่ง):

```bash
yarn typeorm query "INSERT INTO user_roles (user_id, role) SELECT id, 'SYSTEM' FROM users WHERE email = 'ann@example.com' AND deleted_at IS NULL RETURNING user_id"
```

จากนั้น SYSTEM จัดการ role ผ่าน API:

| Endpoint | Body |
|---|---|
| `GET /permissions` | |
| `GET /roles` | |
| `POST /roles` | `{ "name": "SUPPORT", "permissions": ["user:read"] }` |
| `PUT /roles/:name/permissions` | `{ "permissions": [] }` แทนที่ทั้งชุด |
| `DELETE /roles/:name` | ลบไม่ได้ถ้ายังมีคนใช้ หรือเป็น role เริ่มต้น |
| `GET /users/:id/roles` | |
| `PUT /users/:id/roles` | `{ "roles": ["USER", "ADMIN"] }` แทนที่ทั้งชุด |

เพิ่ม permission ใหม่: เพิ่มใน `libs/common/src/access.ts`, เพิ่มแถวในตาราง `permissions` ด้วย migration แล้วใส่ `@RequirePermission()` ที่ endpoint ถ้า endpoint ไม่ใส่ ใครที่ login แล้วก็เรียกได้

## ใช้ token ที่อื่น

### ใช้ token ใน app อื่นของ monorepo นี้ (HTTP)

ตั้ง `JWT_PUBLIC_KEY` แล้ว import `JwtAuthModule` จาก `@app/auth` ใน `AppModule` ครั้งเดียว อ่าน user id จาก `request.user.sub` (type `AuthenticatedRequest`)

### ใช้ token ใน repo อื่น

ชี้ library JWT ไปที่ JWKS: `GET /api/v1/auth/.well-known/jwks.json` ตัวอย่าง Node.js ที่ใช้ `jose`

```ts
import { createRemoteJWKSet, jwtVerify } from 'jose';

const keys = createRemoteJWKSet(
  new URL('http://127.0.0.1:3000/api/v1/auth/.well-known/jwks.json'),
);
const { payload } = await jwtVerify(token, keys, {
  algorithms: ['RS256'],
  issuer: 'auth-service',
  audience: 'idea',
});
payload.sub; // user id
```

## Error response

ทุก error จาก HTTP มีรูปแบบเดียว

```json
{ "error_code": "024901", "error_message": "Conflict, please try again" }
```

`error_message` ตั้งใจให้กว้าง สาเหตุจริง (`detail`) อยู่ใน log เท่านั้น ค้น log ด้วย `error_code`

`error_code` = `MM` `TT` `DD`

| `MM` | module |
|---|---|
| 00 | System (กลาง) |
| 01 | Auth |
| 02 | User |
| 03 | Role |

| `TT` | HTTP status |
|---|---|
| 40 | 400 |
| 41 | 401 |
| 43 | 403 |
| 44 | 404 |
| 49 | 409 |
| 50 | 500 |
| 53 | 503 |
| 54 | 504 |

`DD` คือชนิดข้อมูล กำหนดแยกในแต่ละ module โดย `00` = ไม่เจาะจง
Auth: `01` email / password, `02` access token, `03` permission
User: `01` email, `02` first_name / last_name, `03` id, `04` password
Role: `01` ชื่อ role, `02` permission, `03` user ที่ใช้ role

- เพิ่ม code ใหม่ที่ `libs/common/src/errors.ts` ที่เดียว แล้ว `throw new AppError(Errors.<module>.<name>, 'สาเหตุสำหรับ log')`
- error จาก validation ให้ใส่ `context: { errorCode }` ที่ decorator ของ DTO
- ห้ามใส่ password, token หรือข้อมูลลับใน `detail`

หมายเหตุ: 504 ไม่ได้ยืนยันว่างานไม่ถูกทำ ถ้า service รับ message ไปแล้วแต่ตอบช้า ข้อมูลอาจถูกบันทึกแล้ว

## คำสั่งอื่น

```bash
yarn build              # build ทุก app
yarn start:prod         # รัน api-gateway จาก dist
yarn start:prod:user    # รัน user-service จาก dist
yarn start:prod:auth    # รัน auth-service จาก dist
yarn lint
yarn test
yarn migration:revert
yarn migration:generate apps/user-service/src/database/migrations/<Name>
```

migration ไม่รันอัตโนมัติตอน app start ต้องรัน `yarn migration:run` ก่อน deploy
ไฟล์ migration เป็น JavaScript (CommonJS) ไฟล์ `.js` ใน `apps/user-service/src/database/migrations/` ถูกโหลดอัตโนมัติ ไม่ต้องลงทะเบียน

## เพิ่ม service ใหม่

1. `yarn nest g app <name>` แล้วจัดโฟลเดอร์ตาม `user-service` จากนั้นแก้สิ่งที่ generator ทำไม่ครบ:
   - คัดลอก `apps/user-service/tsconfig.app.json` ไปทับของ app ใหม่ แล้วเปลี่ยน `outDir` (ถ้าไม่ทำ import `@app/*` จะ build ไม่ผ่าน)
   - ลบ `baseUrl` ที่ generator ใส่กลับใน `tsconfig.json`
   - เพิ่ม app ใน script `build`
2. เพิ่ม queue, pattern, DTO ใน `libs/contracts`
3. ใน `AppModule` import `LoggingModule.forRoot('<name>')`
4. ใน `main.ts` เรียก `Microservice.start(AppModule, QUEUE)`
5. ฝั่ง gateway import `MessagingModule.register(QUEUE)` แล้วใช้ `RpcClient`
6. แต่ละ service ใช้ database ของตัวเอง ไม่อ่านตารางของ service อื่น

## ข้อจำกัดปัจจุบัน

- RabbitMQ ใช้ auto-ack เหมาะกับ request/reply เท่านั้น ถ้าเพิ่ม event ต้องใช้ manual ack และ dead-letter queue
- ยังไม่มี refresh token / logout
- login ยังไม่จำกัดจำนวนครั้งที่ลอง
- ยังไม่มี health check และ Dockerfile ของแต่ละ app
