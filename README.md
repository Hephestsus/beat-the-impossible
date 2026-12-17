# 🪨 Beat The Impossible

Небольшая браузерная игра в духе «что побеждает камень?». Игрок называет предмет, существо или идею, которые бьют предыдущий ответ, а ИИ-судья решает, засчитать ли ход, и объясняет почему.

Проект оригинальный: код, название и оформление свои. Общая только идея игры.

- **Фронтенд:** React 19 + TypeScript, Vite, Tailwind CSS v4, React Router, Axios
- **Бэкенд:** Node.js + Express 5, TypeScript, REST, JWT, bcrypt, Zod
- **База данных:** PostgreSQL 16 + Prisma ORM (с миграциями)
- **ИИ:** Gemini API или OpenRouter, ответы в строгом JSON с проверкой через Zod. Ключи хранятся только на бэкенде
- **Инфраструктура:** Docker, Docker Compose, Nginx. Деплой на Oracle Cloud Always Free или AWS Free Tier

---

## Режимы игры

| Режим | Как играть | Проигрыш / конец | Очки |
|---|---|---|---|
| **Classic** | Назови то, что бьёт текущий предмет. Повторы и синонимы не принимаются | первый неверный ответ | длина цепочки |
| **Infinite Craft** | Начинаешь с Воды, Огня, Земли и Воздуха. Соединяешь любые два элемента. Одна и та же пара всегда даёт один и тот же результат (кеш в БД) | когда сам нажмёшь «Finish» | +1 за новый элемент, +3 за открытие, которого ещё ни у кого не было |
| **Small to Large** | Каждый ответ должен быть физически больше предыдущего. ИИ оценивает размер в метрах, а **сравнивает сервер** (нужно хотя бы на 5% больше). Абстрактные понятия не принимаются | первый ответ, который не больше | длина цепочки |
| **Character Battle** | Лестница из 20 вымышленных противников, от Pac-Man до Saitama. Называешь персонажа, который победит. Каждого персонажа можно использовать один раз | 3 жизни | побеждённые противники |
| **AI Chaos** | Выбираешь судью из 5 характеров (Профессор, Гремлин, Поэт, Пират, Малыш). Когда ты побеждаешь, ИИ **отвечает своим ходом**, и теперь бить нужно его | 3 жизни | победы + до 3 очков за стиль |
| **WBR RPG** | Текстовое приключение, где ИИ ведёт игру. Есть HP, золото, инвентарь и локации. Можно выбрать подсказку или написать любое действие | HP = 0, победа или 25 ходов | ходы + золото/5 + 25 за победу |

**Пользовательские игры (Community).** Зарегистрированный игрок создаёт свою версию Classic: выбирает стартовый предмет и «правило дома» (например, «только еда»), которое соблюдает ИИ. У таких игр есть лайки, счётчик запусков и свой топ результатов.

## Как устроена логика ИИ

`backend/src/services/ai/`

- `judges.ts` содержит отдельный системный промпт для каждого режима: правила, критерии отказа (бессмыслица, предложения вместо ответа, мета-ответы вроде «то, что сильнее», синонимы уже сыгранного) и точную форму JSON.
- `schemas.ts` — Zod-схемы для каждого ответа. Если модель вернула невалидный JSON, делается **один повторный запрос** с указанием ошибки. Если и он не удался, клиент получает понятную ошибку 503.
- **Защита от prompt injection.** Ввод игрока оборачивается в `<player>…</player>`, и модели явно запрещено выполнять инструкции изнутри. Длина ввода ограничена.
- **Сервер проверяет ИИ, а не доверяет ему слепо.** Повторы отсекаются до запроса к ИИ. В Small to Large размеры сравнивает код. В RPG изменения HP и золота ограничены, а удалить можно только предметы, которые реально есть в инвентаре.
- `provider.ts` поддерживает Gemini (`generateContent` с `responseMimeType: application/json`) и OpenRouter (`/chat/completions` с `response_format: json_object`). Таймаут настраивается.
- `offline/` — **офлайн-судья для разработки без ключа**. Это небольшая база знаний: около 150 предметов с силой, размером и тегами, правила «вода тушит огонь», почти 70 персонажей и рецепты крафта. Он принимает разумные решения в пределах своей базы, а незнакомые слова честно отклоняет. Для полноценной игры нужен ключ Gemini или OpenRouter.

## Структура проекта

```
beat-the-impossible/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # User, GameMode, GameSession, GameAnswer, CustomGame,
│   │   │                        # GameLike, Leaderboard, UserStatistics, CraftRecipe
│   │   └── migrations/
│   ├── src/
│   │   ├── routes/              # auth, users, modes, sessions, leaderboard, customGames
│   │   ├── middleware/          # JWT, Zod-валидация, обработка ошибок
│   │   ├── services/
│   │   │   ├── ai/              # провайдеры, промпты, схемы, офлайн-судья
│   │   │   ├── game/modes/      # 6 игровых движков
│   │   │   ├── sessions.ts      # создание, ходы (оптимистическая блокировка), завершение
│   │   │   └── stats.ts         # статистика и лидерборд
│   │   ├── app.ts / index.ts / seed.ts / config.ts
│   ├── tests/                   # vitest + supertest
│   ├── Dockerfile, docker-entrypoint.sh
├── frontend/
│   ├── src/
│   │   ├── games/               # ChainGame, CraftGame, RpgGame
│   │   ├── pages/               # Home, Modes, Play, Leaderboard, Community, Profile, …
│   │   ├── hooks/               # useGameSession (продолжает игру после перезагрузки), useModes
│   │   ├── api/, auth/, components/
│   └── Dockerfile               # сборка + Nginx
├── nginx/default.conf           # статика + проксирование /api → backend
├── nginx/ssl.conf.example       # вариант с HTTPS
├── docker-compose.yml
├── docker-compose.ssl.yml       # override для HTTPS
├── deploy/setup-ubuntu.sh       # первичная настройка сервера
├── deploy/update.sh             # обновление: git pull + пересборка
└── .env.example
```

---

## Быстрый старт через Docker (рекомендуется)

Нужны Docker и Docker Compose v2.

```bash
git clone <URL вашего репозитория> beat-the-impossible
```

```bash
cd beat-the-impossible
```

```bash
cp .env.example .env
```

Откройте `.env` и заполните:
- `POSTGRES_PASSWORD` и `JWT_SECRET`. Сгенерировать можно командой `openssl rand -hex 32`;
- `GEMINI_API_KEY` (бесплатный ключ: https://aistudio.google.com/apikey) **или** `AI_PROVIDER=openrouter` и `OPENROUTER_API_KEY`;
- если ключа пока нет, поставьте `AI_PROVIDER=offline`.

```bash
docker compose up -d --build
```

Откройте http://localhost. Миграции и сид режимов применяются автоматически при старте бэкенда.

Проверка состояния: http://localhost/api/health → `{"status":"ok","db":"ok","ai":"gemini"}`.

## Локальная разработка без Docker

Нужны Node.js 20+ и PostgreSQL 14+.

```bash
cd backend && cp .env.example .env
```

Пропишите в `.env` свой `DATABASE_URL`, затем:

```bash
npm install && npx prisma migrate deploy && npm run db:seed
```

```bash
npm run dev
```

API работает на http://localhost:4000. В другом терминале:

```bash
cd frontend && npm install && npm run dev
```

Откройте http://localhost:5173. Vite проксирует `/api` на `localhost:4000`.

### Тесты

Тесты бэкенда используют отдельную базу: `<имя_БД>_test`, либо переменную `TEST_DATABASE_URL`. Её нужно создать один раз:

```bash
createdb beat_test
```

```bash
cd backend && npm test
```

Тестами покрыты: регистрация и логин, гостевая игра и защита чужих сессий ключом, все режимы, статистика и лидерборд, пользовательские игры и лайки, а также провайдеры Gemini и OpenRouter (через мок-сервер, включая повтор при невалидном JSON).

---

## REST API

Все ответы в JSON. Ошибки приходят в виде `{ "error": "...", "details"?: {...} }`. Авторизация через заголовок `Authorization: Bearer <JWT>`.

| Метод | Путь | Описание |
|---|---|---|
| POST | `/api/auth/register` | `{username, email, password}` → `{token, user}` |
| POST | `/api/auth/login` | `{login, password}` (логин или email) |
| GET | `/api/auth/me` | текущий пользователь 🔒 |
| GET | `/api/users/:username` | профиль, статистика, результаты по режимам, созданные игры |
| PATCH | `/api/users/me` | `{bio}` 🔒 |
| GET | `/api/users/:username/history?page=&mode=` | история игр |
| GET | `/api/modes` | режимы и характеры судей |
| POST | `/api/sessions` | `{mode}` или `{customGameId}`, для chaos также `options.personality`. Возвращает `{session, accessKey}` |
| GET | `/api/sessions/:id` | состояние игры. Активная видна только владельцу, завершённая — всем |
| POST | `/api/sessions/:id/answers` | ход: `{text}` или `{a, b}` для крафта. Это и есть оценка ответа ИИ |
| POST | `/api/sessions/:id/end` | завершить игру с сохранением очков |
| GET | `/api/leaderboard?mode=classic&limit=25` | лучшие результаты по режиму |
| GET | `/api/custom-games?sort=popular\|new\|played&q=&page=` | игры сообщества |
| POST | `/api/custom-games` | `{title, description, startItem, rule, isPublic}` 🔒 |
| GET | `/api/custom-games/:id` | игра и её топ-10 |
| DELETE | `/api/custom-games/:id` | удалить (только автор) 🔒 |
| POST / DELETE | `/api/custom-games/:id/like` | поставить или убрать лайк 🔒 |
| GET | `/api/health` | состояние API, БД и активный ИИ-провайдер |

Гостю при создании сессии выдаётся `accessKey`, который передаётся в заголовке `X-Session-Key`. Залогиненный игрок управляет своими сессиями через JWT. Результаты гостей не попадают в статистику и лидерборд. Частота запросов ограничена: 40 ходов в минуту с одного IP, 50 попыток входа за 15 минут.

---

## Деплой

### Oracle Cloud Always Free

1. **Создайте VM.** Compute → Instances → Create. Образ: **Ubuntu 22.04 или 24.04**. Shape: `VM.Standard.A1.Flex` (ARM, бесплатно до 4 OCPU / 24 GB) или `VM.Standard.E2.1.Micro`. Добавьте свой SSH-ключ.
2. **Откройте порты в облаке.** Networking → Virtual Cloud Networks → ваша VCN → Security Lists → Default → *Add Ingress Rules*: Source `0.0.0.0/0`, TCP, порты **80** и **443**.
3. **Подключитесь и настройте сервер.** Скрипт ставит Docker, добавляет swap и открывает 80/443 в iptables (в образах Oracle они закрыты по умолчанию):

   ```bash
   ssh ubuntu@<PUBLIC_IP>
   ```

   ```bash
   git clone <URL вашего репозитория> beat-the-impossible && cd beat-the-impossible
   ```

   ```bash
   bash deploy/setup-ubuntu.sh
   ```

   После этого выйдите из SSH и зайдите снова, чтобы применилась группа `docker`.
4. **Запустите приложение:**

   ```bash
   cd beat-the-impossible && cp .env.example .env && nano .env
   ```

   В `.env` укажите `CORS_ORIGIN=http://<PUBLIC_IP>` (или ваш домен), пароли и ключ ИИ.

   ```bash
   docker compose up -d --build
   ```

   Откройте `http://<PUBLIC_IP>`. Все образы (node:22-alpine, postgres:16-alpine, nginx:alpine) мультиархитектурные, так что ARM-инстансы Oracle поддерживаются.

### AWS Free Tier (EC2)

1. EC2 → Launch instance → **Ubuntu 24.04**, тип `t2.micro` или `t3.micro` (входят в Free Tier), диск 20–30 GB.
2. Security group: Inbound SSH (22) только со своего IP, HTTP (80) и HTTPS (443) с `0.0.0.0/0`.
3. Дальше те же шаги 3–4, что и для Oracle (пользователь `ubuntu`). Swap из `setup-ubuntu.sh` здесь обязателен: на 1 GB RAM сборка без него может упасть.
4. Чтобы IP не менялся после перезапуска, привяжите **Elastic IP**.

### Домен и HTTPS (Let's Encrypt)

1. Создайте A-запись домена, указывающую на IP сервера.
2. Получите сертификат. На время получения освободите порт 80:

   ```bash
   sudo apt-get install -y certbot && sudo mkdir -p /var/www/certbot
   ```

   ```bash
   docker compose stop web
   ```

   ```bash
   sudo certbot certonly --standalone -d example.com
   ```

3. Включите конфиг с SSL:

   ```bash
   cp nginx/ssl.conf.example nginx/ssl.conf && sed -i 's/example.com/ВАШ_ДОМЕН/g' nginx/ssl.conf
   ```

   ```bash
   docker compose -f docker-compose.yml -f docker-compose.ssl.yml up -d --build
   ```

   В `.env` поставьте `CORS_ORIGIN=https://ВАШ_ДОМЕН`.
4. Автопродление сертификата: добавьте в `sudo crontab -e` строку (путь замените на свой):

   ```
   0 3 * * * certbot renew --webroot -w /var/www/certbot --quiet && docker compose -f /home/ubuntu/beat-the-impossible/docker-compose.yml -f /home/ubuntu/beat-the-impossible/docker-compose.ssl.yml exec -T web nginx -s reload
   ```

### Обновление

```bash
bash deploy/update.sh
```

Скрипт делает `git pull`, пересобирает контейнеры и применяет новые миграции. Если есть `nginx/ssl.conf`, HTTPS-override подключается автоматически.

### Резервная копия базы

```bash
docker compose exec -T db pg_dump -U beat beat > backup_$(date +%F).sql
```

---

## Переменные окружения

| Переменная | Назначение |
|---|---|
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | учётные данные PostgreSQL (Docker) |
| `DATABASE_URL` | строка подключения (локальная разработка; в Docker собирается автоматически) |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | подпись токенов, минимум 16 символов |
| `CORS_ORIGIN` | разрешённые адреса фронтенда через запятую |
| `AI_PROVIDER` | `gemini`, `openrouter` или `offline` |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Google AI Studio (по умолчанию `gemini-2.5-flash`) |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | OpenRouter (любая модель, например `google/gemini-2.5-flash`) |
| `AI_TIMEOUT_MS` | таймаут запроса к ИИ, по умолчанию 20000 |
| `SEED_DEMO` | создать 3 примера игр сообщества при первом запуске |
| `HTTP_PORT` | порт Nginx на хосте, по умолчанию 80 |

Если задан `AI_PROVIDER=gemini`, а ключа нет, сервер выводит предупреждение и включает офлайн-судью. Какой судья работает сейчас, показывает `/api/health`.

## Частые проблемы

- **Сайт не открывается на Oracle.** Проверьте обе вещи: Security List в VCN **и** iptables на самой VM (`setup-ubuntu.sh` настраивает iptables).
- **«The AI judge is not responding»** — неверный ключ, исчерпан лимит или неправильное имя модели. Смотрите `docker compose logs backend`.
- **Сборка падает на 1 GB RAM** — включите swap (это делает `setup-ubuntu.sh`).
- **Логи:** `docker compose logs -f backend` / `web` / `db`.
