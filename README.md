# backend-api

NestJS monorepo แบบ Microservices: TypeORM, PostgreSQL, RabbitMQ, Hexagonal + Clean Architecture

```
HTTP ──> api-gateway ──RabbitMQ (request/reply)──> user-service ──> PostgreSQL
```

## โครงสร้าง

```
apps/
  api-gateway/src/
    common/filters/            HttpErrorFilter
    modules/user/              HTTP endpoint, เรียก user-service ผ่าน queue
  user-service/src/
    database/                  data-source ของ TypeORM CLI และ migrations (JavaScript)
    modules/user/
      domain/                  entity + port (abstract class) ไม่รู้จัก NestJS / TypeORM
      application/             use case
      infrastructure/          adapter: TypeORM entity, repository
      presentation/            adapter: RabbitMQ message handler
      user.module.ts           ผูก port เข้ากับ adapter
libs/
  common/      AppError และทะเบียน error_code (TypeScript ล้วน)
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

เลือกอย่างใดอย่างหนึ่ง ทั้งสองแบบใช้ port 5432 / 5672 / 15672 จึงรันพร้อมกันไม่ได้

- **ใช้ PostgreSQL และ RabbitMQ ที่รันอยู่แล้ว:** สร้าง database แล้วใส่ค่า `DB_*` และ `RABBITMQ_URL` ของคุณใน `.env`
- **ใช้ compose ของ repo นี้:** `docker compose up -d --wait` (credential ตรงกับตัวอย่างด้านล่าง)

```bash
yarn migration:run
yarn start:dev user-service     # terminal 1
yarn start:dev api-gateway      # terminal 2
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
| `PORT` | api-gateway | ไม่ (3000) |
| `LOG_LEVEL` | ทุก app | ไม่ (info) |
| `LOG_PRETTY` | ทุก app | ไม่ (JSON) ตั้ง `true` เฉพาะ local |

- `DB_PASSWORD` ใส่ค่าตรง ๆ ในเครื่องหมายคำพูด ไม่ต้อง encode
- user / password ใน `RABBITMQ_URL` ต้อง URL-encode อักขระพิเศษ เช่น `@` เป็น `%40`, `!` เป็น `%21`

## ลองเรียก API

```bash
curl -X POST http://127.0.0.1:3000/api/v1/users \
  -H 'content-type: application/json' \
  -d '{"email":"ann@example.com","first_name":"Ann","last_name":"Lee","password":"change-me-123"}'

curl 'http://127.0.0.1:3000/api/v1/users?page=1&limit=10'
curl http://127.0.0.1:3000/api/v1/users/<id>
curl -X PATCH http://127.0.0.1:3000/api/v1/users/<id> \
  -H 'content-type: application/json' \
  -d '{"first_name":"Anna"}'
curl -X DELETE http://127.0.0.1:3000/api/v1/users/<id>    # 204
```

- `GET /users` รับ `page` (1), `limit` (10, สูงสุด 100) และ `pagination` (true) ตอบ `{ result, count, page, limit, page_count }` ถ้า `pagination=false` จะคืนทุกแถว
- `password` เก็บเป็น scrypt hash ไม่อยู่ใน response และแก้ผ่าน PATCH ไม่ได้
- `DELETE` เป็น soft delete (`deleted_at`) email ของ user ที่ลบแล้วสมัครใหม่ได้

- ทุก endpoint ขึ้นต้นด้วย `/api/v1` ถ้าต้องการ version อื่นให้ใส่ `@Version('2')` ที่ method หรือ `@Controller({ path, version: '2' })`
- Swagger UI: http://127.0.0.1:3000/api/v1/docs (JSON: `/api/v1/docs-json`)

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
| 01 | Auth (จองไว้) |
| 02 | User |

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
User: `01` email, `02` first_name / last_name, `03` id, `04` password

- เพิ่ม code ใหม่ที่ `libs/common/src/errors.ts` ที่เดียว แล้ว `throw new AppError(Errors.<module>.<name>, 'สาเหตุสำหรับ log')`
- error จาก validation ให้ใส่ `context: { errorCode }` ที่ decorator ของ DTO
- ห้ามใส่ password, token หรือข้อมูลลับใน `detail`

หมายเหตุ: 504 ไม่ได้ยืนยันว่างานไม่ถูกทำ ถ้า service รับ message ไปแล้วแต่ตอบช้า ข้อมูลอาจถูกบันทึกแล้ว

## คำสั่งอื่น

```bash
yarn build              # build ทุก app
yarn start:prod         # รัน api-gateway จาก dist
yarn start:prod:user    # รัน user-service จาก dist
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
- ยังไม่มี authentication, health check และ Dockerfile ของแต่ละ app
