# Mini Shop API on Ubuntu

The current learning environment uses Node.js 24 and PostgreSQL 18.

## Database Configuration

- `devuser` is the application's login role. It does not require superuser or CREATEDB privileges.
- `mini_shop` is the API database and contains the `products(id, name, price)` table.
- `mini_shop_relations_lab` is the separate database for the relationships and transactions lab.

On a fresh installation, start PostgreSQL and open psql as an administrator:

```bash
sudo pg_ctlcluster 18 main start
sudo -u postgres psql -X -d postgres
```

In psql, run the file that creates the role and databases. Adjust the path to match your checkout:

```sql
\i '/home/ngocnguyen/Documents/2026.1/BE-NodeJS/JavaScript/mini-shop-api/db/00-create-databases.sql'
\password devuser
\q
```

The `\password` command prompts for the password twice and keeps it out of SQL command history.
The database setup script preserves existing roles, databases, and data.

In `JavaScript/mini-shop-api`, copy `.env.example` to `.env` if the file does
not already exist, then enter the password you set for `devuser`. The npm
commands load `.env` via Node.js's `--env-file` option. Git ignores `.env` and
its `.env.*` backups. The tracked `.env.example` contains sample settings.

```bash
npm ci
npm run db:setup
npm run db:check
npm run db:lab:setup
npm start
```

The `db:setup` command creates the table if needed and adds two sample
products only if it is empty. The lab setup preserves existing data and
refuses to overwrite a different or partially initialized schema. Run
`npm run db:lab:read` again to check the lab row counts and order totals.

## Connect with psql

```bash
psql -h 127.0.0.1 -p 5432 -U devuser -d mini_shop -W
```

Enter the password from `.env` at the psql prompt. Use
`\c mini_shop_relations_lab` to switch to the lab database in the same session.
The `devuser` PostgreSQL role is separate from a Linux user account.

## Test the API

```bash
curl http://localhost:3000/health
curl http://localhost:3000/products
```

With the API running, open another terminal in the project directory and run the existing tests:

```bash
node --test practice/product-create.unit.test.mjs practice/api.test.mjs
```

This setup creates fresh sample data. Restoring data from Windows requires a
PostgreSQL backup (`.sql`, `.dump`, or `.backup`) or access to the original
drive that still contains the data.
