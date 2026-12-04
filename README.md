# Brudi Design

Brudi Design is a Laravel 13 and React storefront backed by MySQL. The sample catalog includes T-shirts, blouses, trousers, and hoodies. Stock is tracked by size.

## Server installation

Install PHP 8.4 with PDO MySQL and Laravel's required extensions, Composer 2, Node.js 24 with npm, and MySQL 8. Make `php`, `composer`, and `npm` available on your `PATH`. [Laravel server requirements](https://laravel.com/docs/13.x/deployment#server-requirements)

Get a copy of the repository and run the commands below from the project directory on Windows, Linux, or macOS.

### Configure the database and application

Create the database on your MySQL server. Give a dedicated application account access to this database, including permission to run migrations.

```sql
CREATE DATABASE IF NOT EXISTS brudi_design CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

On a fresh installation, copy `.env.example` to `.env`. Set `APP_ENV=production`, `APP_DEBUG=false`, and `APP_URL` to the site's public HTTPS URL. Keep `DB_CONNECTION=mysql` and set `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD` for your MySQL server. Set `SESSION_SECURE_COOKIE=true` for the HTTPS site.

### Install dependencies and build assets

```text
composer install --no-dev --optimize-autoloader --no-interaction
npm ci --include=dev
npm run build
```

Generate the application key once, when initializing a new `.env`. Keep the existing key for future deployments.

```text
php artisan key:generate --force
```

Apply the database migrations to the configured database.

```text
php artisan migrate --force
```

To load the sample catalog on a fresh installation, run `php artisan db:seed --force` after migrating.

### Configure the web server

Set the web server's document root to the application's `public/` directory. Serve static files directly and route application requests through `public/index.php`. Enable HTTPS and grant the PHP process write access to `storage/` and `bootstrap/cache/`. [Laravel web server configuration](https://laravel.com/docs/13.x/deployment#server-configuration)

Cache the application configuration, routes, and views after setting the production environment.

```text
php artisan optimize
```

Open `/up` to check that Laravel boots, then open `/` to check that the storefront loads.

## Staff access

Create an administrator with your own email. The command prompts for a password and hashes it before saving it.

```text
php artisan brudi:admin your-email@example.com
```

Use **Login** in the storefront or open `/admin`. Enter a whole-number quantity and select **Save** for the relevant size. A change made after opening the panel is reported as a conflict so an older value does not overwrite new stock.

## Checkout and contact

Guest checkout records an order for payment on delivery and deducts stock when the order is placed. Order records are stored in `orders` and `order_items`. Contact form messages are stored in `contact_messages`.

## Tests

Run the suite in a development or CI checkout with Composer development dependencies and the `pdo_sqlite` PHP extension installed.

```text
composer test
```

The feature suite forces a disposable SQLite in-memory database. It covers the store, admin access and inventory, cart and checkout, and contact form.
