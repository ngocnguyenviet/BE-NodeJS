# Database Lab: Relational Data

This lab uses a six-table shop model to practice relationships and
transactions. It uses a dedicated database. The product API uses
`mini_shop` and the schema in `db/01-schema.sql`.

The local Ubuntu setup was verified on 2026-10-16 using `devuser`. The
schema, sample data, and read queries all worked. Running setup again
preserved the existing row counts.

## Dedicated Environment

- Use a local PostgreSQL server for this lab.
- Create a UTF-8 database named exactly `mini_shop_relations_lab`.
- Connect as `devuser`. This role must own the database or have permission to create tables.
- The API continues to use `mini_shop`. The lab commands select `mini_shop_relations_lab` automatically.
- The setup command initializes an empty database, preserves existing data,
  and stops if it finds a partially initialized schema. It is unsuitable
  for overwriting or resetting the database.
- Keep passwords out of SQL, lab files, and chat.

In your SQL client, connect to the `postgres` administration database on the
local server. Confirm that the host and port belong to the lab server, then
run this statement on its own:

```sql
CREATE DATABASE mini_shop_relations_lab
    OWNER devuser TEMPLATE template0 ENCODING 'UTF8';
```

The role executing CREATE DATABASE requires CREATEDB privileges or
superuser access. Run CREATE DATABASE outside a BEGIN/COMMIT transaction.
Then open a new connection to `mini_shop_relations_lab`.

## Setup Order

On Ubuntu or Linux, open a terminal in `JavaScript/mini-shop-api`. Once the
role and database exist, run:

```bash
npm run db:lab:setup
npm run db:lab:read
```

The setup command uses the local connection settings from `.env` and
selects the lab database. It preserves any existing schema and data.
Inspect any partially initialized schema before continuing. The script
stops to let you resolve it. You can rerun both commands. The read command
only queries data for verification.

Use the following `psql` steps for the first manual setup of an empty
database. If you already ran `npm run db:lab:setup`, use
`npm run db:lab:read` to inspect the data and skip the schema and seed files.

1. Verify that `SELECT current_database();` returns `mini_shop_relations_lab`.
2. Run the entire `01-schema.sql` file to create the six tables and their constraints.
3. Run the entire `02-seed.sql` file to insert fictional data.
4. Run the entire `03-read.sql` file to inspect row counts, order details, and totals.

In pgAdmin, select the new database, open Query Tool, and run each complete
SQL file in order. Confirm the selected database each time you open Query
Tool. If a file produces an error, stop. If the session still has a failed
transaction, run ROLLBACK before making corrections.

With `psql` on Ubuntu or Linux, run these commands from the API directory.
Enter the password at the `psql` prompt:

```bash
psql -X -h 127.0.0.1 -U devuser -W -d mini_shop_relations_lab -v ON_ERROR_STOP=1 -c 'SELECT current_database();'
psql -X -h 127.0.0.1 -U devuser -W -d mini_shop_relations_lab -v ON_ERROR_STOP=1 -f practice/relations-lab/01-schema.sql
psql -X -h 127.0.0.1 -U devuser -W -d mini_shop_relations_lab -v ON_ERROR_STOP=1 -f practice/relations-lab/02-seed.sql
psql -X -h 127.0.0.1 -U devuser -W -d mini_shop_relations_lab -v ON_ERROR_STOP=1 -f practice/relations-lab/03-read.sql
```

Run the `-f` command for `02-seed.sql` only after the schema command succeeds,
then run `03-read.sql`. If the database does not yet exist, create it through
your administration tool or connect with psql using `-d postgres` and run
the CREATE DATABASE statement above. Leave `-1` unset because the files already
contain their own BEGIN/COMMIT blocks. The `-X` flag skips startup scripts,
and `ON_ERROR_STOP=1` stops processing on the first error.

## What to Look for in the Schema

Continue with the [step-by-step transaction workshop](transaction-workshop.md).
Run the `transaction-demo.mjs` example using:

```bash
npm run db:lab:transaction -- commit
npm run db:lab:transaction -- rollback
```

Each COMMIT run saves a new order with two line items. The ROLLBACK run
intentionally triggers a quantity=0 error on the second line item and rolls
back both the new order and its first line item.

- IDENTITY generates IDs. PRIMARY KEY makes them unique and non-NULL.
- NOT NULL prevents NULL values. CHECK validates allowed values.
- A FOREIGN KEY keeps references valid. ON DELETE RESTRICT prevents the deletion of rows still referenced.
- UNIQUE (order_id, product_id) limits each product to one line item per order.
- Prices use INTEGER values in whole Vietnamese đồng (VND), consistent with
  the API schema in `db/01-schema.sql`.
- A customer's email may be NULL and has no uniqueness requirement by
  default. The lab models customers. Login accounts are outside its scope.
- The btrim check rejects empty strings and strings made up only of spaces.
  It does not handle every whitespace character or normalize email addresses
  and category names.

The `orders` table stores delivery details at purchase time. The
`order_items` table stores product names and prices at purchase time.
When selecting a delivery address, the application must check that the
address belongs to the customer who placed the order. A foreign key does
not require an order to contain at least one item. The order creation flow
will enforce that rule.

## Verify the Results

After the initial seed, expect 2 customers, 2 customer_addresses, 2
categories, 2 products, 2 orders, and 3 order_items.

Sample customer A: 3 shirts at 100000 plus 1 hat at 50000, totaling 350000 VND.
Sample customer B: 2 shirts at 100000, totaling 200000 VND.
The shirt's current sale price is 120000, while its purchase price was 100000.
Use the IDs in the SELECT output instead of assuming they are 1, 2, or 101.

Run the setup files only on a fresh database. The schema intentionally
omits IF NOT EXISTS, and the seed script stops if data already exists.
Each file checks the database name within its transaction and fails before
changing tables or data if you connect to the wrong database. Run each file
in full to retain this check.

## PostgreSQL References

- [CREATE DATABASE](https://www.postgresql.org/docs/18/sql-createdatabase.html)
- [Identity columns](https://www.postgresql.org/docs/18/ddl-identity-columns.html)
- [Constraints](https://www.postgresql.org/docs/18/ddl-constraints.html)
- [psql](https://www.postgresql.org/docs/18/app-psql.html)
- [Aggregate functions](https://www.postgresql.org/docs/18/functions-aggregate.html)
