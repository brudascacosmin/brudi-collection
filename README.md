# Brudi Design

Brudi Design is a Laravel 13 and React storefront backed by MySQL. The sample catalog includes T-shirts, blouses, trousers, and hoodies. Stock is tracked by size.

## Local setup

Use PHP 8.4 with PDO MySQL, Composer 2, Node.js 24, and MySQL 8. On this Windows workstation, the default PHP and Composer shims point to older PHP installations. Run the compatible executables explicitly from the project directory.

Create the local schema once if it does not exist:

```sql
CREATE DATABASE IF NOT EXISTS brudi_design CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Copy `.env.example` to `.env` if needed and set the local MySQL password there. The sample configuration uses `localhost:3306`, the `brudi_design` database, and the local MySQL username specified in the example.

```powershell
$brudiPhp = 'C:\php7\php84\php.exe'
& $brudiPhp C:\php7\composer.phar install
& $brudiPhp artisan key:generate
& $brudiPhp artisan migrate --seed
npm.cmd ci
npm.cmd run build
& $brudiPhp artisan serve --host=127.0.0.1 --port=8000
```

Generate the application key only when initializing a new `.env`. Rebuilding frontend files with `npm.cmd run build` makes changes available without a second development server.

## Staff access

Create an administrator with your own email. The command prompts for a password and hashes it before saving it.

```powershell
& 'C:\php7\php84\php.exe' artisan brudi:admin your-email@example.com
```

Use **Login** in the storefront or open `/admin`. Enter a whole-number quantity and select **Save** for the relevant size. A change made after opening the panel is reported as a conflict so an older value does not overwrite new stock.

## Checkout and contact

Guest checkout records an order for payment on delivery and deducts stock when the order is placed. Order records are stored in `orders` and `order_items`. Contact form messages are stored in `contact_messages`. Online payment and email delivery are outside this local setup.

## Tests

```powershell
& 'C:\php7\php84\php.exe' artisan test
```

The feature suite forces a disposable SQLite in-memory database. It covers the store, admin access and inventory, cart and checkout, and contact form.
