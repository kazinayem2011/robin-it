# Robins Computer

E-commerce storefront and admin platform for **Robins Computer** ([robinscomputer.com](https://www.robinscomputer.com)), built with Laravel 13, Inertia.js, React 18, and Vite.

## Stack

- **Backend:** PHP 8.4+, Laravel 13, Inertia.js (`inertiajs/inertia-laravel`), Laravel Sanctum, MySQL / SQLite
- **Frontend:** React 18, Vite 8, Zustand, Formik + Yup, Leaflet, Vanilla CSS custom design system (light & dark themes)
- **Testing & Quality:** PHPUnit 12, Vitest, Laravel Pint, ESLint, Prettier

## Local Setup

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
npm install
```

Start the development servers:

```bash
php artisan serve
npm run dev
```

Or run them together:

```bash
composer run dev
```

## Checks & Tests

CI runs all of the following on SQLite and MySQL:

```bash
php artisan test
./vendor/bin/pint --test
npm test
npm run lint
npm run lint:radius
npm run lint:theme
npx prettier --check "resources/js/**/*.{js,jsx,css}"
```

## Deployment

Full deployment documentation and service configs live in the [`/deploy`](deploy/) folder:

- **[deploy/README.md](deploy/README.md)** — Queue worker setup (Supervisor / systemd), Laravel scheduler cron, health checks (`php artisan queue:health`), and failure handling.
- **[deploy/namecheap.md](deploy/namecheap.md)** — Production deployment guide for **Namecheap Stellar shared hosting** (`robinscomputer.com`), including PHP 8.4, cron cadence, SSH/rsync, and server quirks.
- **[deploy/shared-hosting.md](deploy/shared-hosting.md)** — General shared-hosting deployment guide (running queues via scheduler cron with `QUEUE_RUN_VIA_SCHEDULER=true`).
- **[.github/workflows/deploy.yml](.github/workflows/deploy.yml)** — Automated production release workflow (`Actions → Deploy → Run workflow` on `dev` after CI passes).
