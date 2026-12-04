# Desa Harmonis 2 · рекламный дашборд (новый вид)

Сайт: https://igoradakhovskiy-cyber.github.io/desa-dashboard-v2/

Отдельная копия дашборда `desa-dashboard` в новом оформлении: разделы на вкладках
(обзор, воронка продаж, география, кампании, плейсменты, креативы), сворачивающаяся
шапка, нижняя панель разделов на телефоне. Цифры и логика те же, что в старом
дашборде: пайплайн данных скопирован без изменений.

## Как обновляются данные

GitHub Actions (`.github/workflows/deploy.yml`) раз в 3 часа, при каждом пуше в `main`
и по кнопке «Run workflow»:

1. `scripts/fetch-meta.mjs` забирает статистику кабинета и постеры креативов из Meta API;
2. `scripts/fetch-crm.mjs` подтягивает выгрузку CRM из Google-таблицы;
3. `scripts/encrypt-data.mjs` шифрует данные паролем дашборда (AES-256-GCM);
4. Vite собирает страницу, она уезжает на GitHub Pages.

На сайте лежит только зашифрованный файл: без пароля цифры не прочитать.

Секреты и переменные репозитория:

| имя | тип | что это |
|---|---|---|
| `DASHBOARD_PASSWORD` | secret | пароль для входа на дашборд |
| `META_ACCESS_TOKEN` | secret | системный токен Meta |
| `META_ACCOUNT_ID` | variable | рекламный кабинет |
| `SHEET_ID` | variable | Google-таблица с выгрузкой CRM |

Сменить пароль: `gh secret set DASHBOARD_PASSWORD --repo igoradakhovskiy-cyber/desa-dashboard-v2`,
затем `gh workflow run deploy.yml --repo igoradakhovskiy-cyber/desa-dashboard-v2`.

## Локально

```bash
npm ci
npm run fetch && npm run crm   # данные в .data/latest.json (не коммитятся)
npm run dev                    # http://localhost:5173/desa-dashboard-v2/?local — без пароля
```

`?local` работает только в режиме разработки: в сборку для сайта он не попадает.

Как развернуть такой же дашборд на другой проект: `docs/REPLICATE.md`.
