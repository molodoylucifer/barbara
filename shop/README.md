# Магазин одежды — запуск и деплой

## Локально
1. `npm install`
2. Supabase: создайте проект → SQL Editor → выполните `supabase/schema.sql` (таблицы, RLS, bucket `products`).
3. `cp .env.example .env.local` и заполните (см. ниже).
4. `npm run dev` → http://localhost:3000, админка: /admin.

## Переменные (.env.local)
- Supabase: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (Settings → API)
- ЮKassa: `YOOKASSA_SHOP_ID`, `YOOKASSA_SECRET_KEY`, `YOOKASSA_VAT_CODE`, `YOOKASSA_TAX_SYSTEM_CODE` (должен совпадать с вашей СНО)
- Telegram: `TELEGRAM_BOT_TOKEN` (@BotFather), `TELEGRAM_CHAT_ID` (напишите боту /start, затем откройте https://api.telegram.org/bot<TOKEN>/getUpdates)
- Админка: `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET` (`openssl rand -hex 32`)
- Гео: `GEO_BLOCK_ENABLED`, `GEO_BYPASS_SECRET`, `GEO_COUNTRY_HEADER`
- `NEXT_PUBLIC_SITE_URL` — боевой домен с https (для return_url)

## Деплой (Vercel или любой Node-хостинг)
1. Залейте проект в git, импортируйте в хостинг, добавьте все переменные.
2. ЮKassa → Настройки → HTTP-уведомления: URL `https://<домен>/api/yookassa/webhook`, событие `payment.succeeded`.
3. Геоблокировка: на Vercel страна приходит в `x-vercel-ip-country` (подхватывается автоматически); за Cloudflare — `cf-ipcountry`. Затем `GEO_BLOCK_ENABLED=true`. Сайт открывается для вас по `https://<домен>/?unlock=<GEO_BYPASS_SECRET>` (24 часа).
   Если страна не определена, доступ закрыт (fail closed). Не забудьте: российский хостинг/VPS без CDN заголовка не даёт.
4. Тест оплаты: сначала тестовый магазин ЮKassa (тестовые ключи и карта 5555 5555 5555 4477), потом боевой.

## Проверка перед запуском
- Создать товар в /admin, загрузить фото, отметить «на главную».
- Оформить заказ → оплата → в Telegram пришло сообщение, в /admin/orders заказ «Новый», остаток уменьшился.
- Закрыть вкладку оплаты без оплаты → заказ остаётся pending, в Telegram и админке его нет.

## Оплата через Робокассу
Выбор провайдера: `PAYMENT_PROVIDER=robokassa` (или `yookassa`, по умолчанию). Код ЮKassa не затронут, переключение — сменой переменной и редеплоем.
Переменные Vercel: `ROBOKASSA_LOGIN` (идентификатор магазина), `ROBOKASSA_PASSWORD1`, `ROBOKASSA_PASSWORD2`, `ROBOKASSA_TEST` (`true` — тест, `false` — боевой), `ROBOKASSA_HASH` (`sha256`).
Личный кабинет Робокассы → Магазины → Технические настройки (метод везде POST):
- Result URL: `https://<домен>/api/robokassa/result`
- Success URL: `https://<домен>/robokassa/success`
- Fail URL: `https://<домен>/robokassa/fail`
- Алгоритм расчёта хеша: SHA256
Чек 54-ФЗ уходит в Робокассу вместе с платежом (УСН «доходы», без НДС: `sno=usn_income`, `tax=none`). В кабинете должна быть подключена услуга «Робочеки» / фискализация.
Тест: в тестовом режиме используйте тестовые пароли из ЛК (они отличаются от боевых). Номер заказа = InvId. Миграция БД не нужна.

## Доставка: срок и стоимость
Корзина считает доставку по городу. Если заданы `CDEK_CLIENT_ID` и `CDEK_CLIENT_SECRET` — цена и срок берутся из СДЭК (отправка из `CDEK_FROM_CITY`, вес посылки `DELIVERY_WEIGHT_G`). Иначе — запасной режим: `DELIVERY_COST_CDEK_PVZ`/`DELIVERY_COST_COURIER` и `DELIVERY_DAYS_CDEK`/`DELIVERY_DAYS_COURIER`. `DELIVERY_HANDLING_DAYS` — дни на сборку до отправки. При создании заказа цена пересчитывается на сервере.

### СДЭК
Переменные Vercel: `CDEK_CLIENT_ID` (Account), `CDEK_CLIENT_SECRET` (Secure password), `CDEK_TEST` (`true` — тест `api.edu.cdek.ru`, `false` — боевой), `CDEK_FROM_CITY`, `CDEK_SHIPMENT_POINT` (код вашего пункта отправки), `CDEK_MARKUP`.
Что делает: считает цену и срок, даёт выбрать пункт выдачи (код проверяется на сервере), после оплаты создаёт накладную (тарифы 136 «склад–склад» и 139 «склад–дверь») и пишет в Telegram номер или ошибку.
База: один раз выполнить `supabase/migration-cdek.sql` в Supabase SQL Editor.
