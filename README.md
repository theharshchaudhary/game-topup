# Game Top Up Store

A storefront and admin panel for selling game top ups. React frontend, Laravel 12 API, MySQL.

- `frontend/`: React, TypeScript, Tailwind (Vite)
- `backend/`: Laravel API. It also serves the built frontend, sitemap and robots.txt

## Set up

You need PHP 8.2+, Composer, Node 20.19+ and MySQL 8 or MariaDB 10.4+ (XAMPP works).

1. Start MySQL and create a database named `topup`.
2. Set up the backend:

   ```bash
   cd backend
   composer install
   cp .env.example .env        # then set the DB_ values
   php artisan key:generate
   php artisan migrate --seed
   ```

3. Build the frontend. It is written to `backend/public/spa`:

   ```bash
   cd frontend
   npm install
   npm run build
   ```

4. Start it with `php artisan serve` in `backend/` and open http://localhost:8000.

The admin panel is at `/admin`. Local installs start with `admin@topup.store` / `admin123`. **Change this password in Admin > Account before going live.**

For frontend work, keep `php artisan serve` running and use `npm run dev` in `frontend/`.

## What you manage in the admin panel

| Where | What |
| --- | --- |
| Games | Games, packages, prices, images, player ID and server fields, per-game SEO |
| Orders | Search, filter, change status |
| Promo Codes, Payments | Campaigns, fees, payment instructions, QR images |
| Pages | Terms, policies and other content |
| Settings | Name, logo, colours, currency, homepage, menus, checkout, SEO, SMTP, email templates |

Settings fields are declared in `backend/config/store.php`. Adding one there adds it to the admin form.

## Payments

There is no payment gateway connected. Customers see the instructions you write for each payment method, and you mark orders as paid and completed in Admin > Orders.

## Going live

1. Point the web server at `backend/public`.
2. In `backend/.env` set `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL` and your database. Set `ADMIN_PASSWORD` before the first `php artisan migrate --seed --force`; if you leave it empty, a random one is printed.
3. Run `composer install --no-dev --optimize-autoloader` and `php artisan optimize`.
4. Make `storage/`, `bootstrap/cache/` and `public/uploads/` writable.
5. Add the scheduler, which expires unpaid orders and old sign-ins: `* * * * * php /path/to/backend/artisan schedule:run`
6. In Admin > Settings > SEO set your public URL, then submit `/sitemap.xml` in Google Search Console and Bing Webmaster Tools.
7. In Admin > Settings > Email enter your SMTP server and send a test.

Keep a backup of `APP_KEY`: the saved SMTP password cannot be read without it.

Lost the admin password? Run `php artisan admin:set you@example.com`.

To host the frontend on another domain, set `VITE_API_BASE_URL` before building. Search engine metadata is only added to the HTML when Laravel serves the pages, so hosting both together is better for SEO.

## Tests

```bash
cd backend && php artisan test
cd frontend && npm run typecheck && npm run lint
```
