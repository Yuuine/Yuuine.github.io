---
translationOf: /sql/commonly_used_sql_statements/
locale: en
sourceHash: f58b02efbc0d6ccc23e172d391cc01e5c3b30a750175bb7370a99cecf2513d31
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: Common SQL Statements
description: >-
  A collection of common SQL statements, including core syntax such as grouping,
  aggregation, and join queries, suitable for quick reference.
---
## Grouping

**`group by`**:

- The `group by` clause groups records into summary rows.
- `group by` returns one record for each group.
- `group by` usually also involves aggregate functions such as `count`, `max`, `sum`, `avg`, etc.
- `group by` can group by one or more columns.
- After sorting by the grouping fields, `group by` can sort by the summary fields using `order by`.

**Grouping**

```sql
SELECT cust_name, COUNT(cust_address) AS addr_num
FROM Customers GROUP BY cust_name;
```

**Sorting after grouping**

```sql
SELECT cust_name, COUNT(cust_address) AS addr_num
FROM Customers GROUP BY cust_name
ORDER BY cust_name DESC;
```

**`having`**:

- `having` is used to filter the summarized `group by` results.
- `having` is generally used together with `group by`.
- `where` and `having` can be used in the same query.

**Filtering data with WHERE and HAVING**

```sql
SELECT cust_name, COUNT(*) AS NumberOfOrders
FROM Customers
WHERE cust_email IS NOT NULL
GROUP BY cust_name
HAVING COUNT(*) > 1;
```

**`having` vs `where`**:

- `where`: filters the specified rows; aggregate functions (grouping functions) cannot be added after it. `where` comes before `group by`.
- `having`: filters groups; it is generally used together with `group by` and cannot be used alone. `having` comes after `group by`.

## Subqueries

A subquery is a SQL query nested inside a larger query, also called an inner query or inner select; the statement containing the subquery is also called an outer query or outer select. Simply put, a subquery means using the result of one `select` query (the subquery) as the data source or condition for another SQL statement (the main query).

Subqueries can be embedded in `SELECT`, `INSERT`, `UPDATE`, and `DELETE` statements, and can also be used with operators such as `=`, `<`, `>`, `IN`, `BETWEEN`, and `EXISTS`.

Subqueries are commonly used after the `WHERE` clause and the `FROM` clause:

- When used in the `WHERE` clause, depending on the operator, a subquery can return single-row single-column, multi-row single-column, or single-row multi-column data. The subquery is meant to return values that can serve as the query condition of the `WHERE` clause.
- When used in the `FROM` clause, it generally returns multi-row multi-column data, equivalent to returning a temporary table, which conforms to the rule that what follows `FROM` is a table. This approach enables multi-table join queries.

> Note: The MYSQL database only began supporting subqueries starting from version 4.1; earlier versions do not support them.

The basic syntax of a subquery used in the `WHERE` clause is as follows:

```sql
select column_name [, column_name ]
from   table1 [, table2 ]
where  column_name operator
    (select column_name [, column_name ]
    from table1 [, table2 ]
    [where])
```

- The subquery needs to be placed inside parentheses `( )`.
- `operator` represents the operator used in the where clause.

The basic syntax of a subquery used in the `FROM` clause is as follows:

```sql
select column_name [, column_name ]
from (select column_name [, column_name ]
      from table1 [, table2 ]
      [where]) as temp_table_name
where  condition
```

The result returned by a subquery used in `FROM` is equivalent to a temporary table, so the AS keyword is needed to give this temporary table a name.

**Subqueries of subqueries**

```sql
SELECT cust_name, cust_contact
FROM customers
WHERE cust_id IN (SELECT cust_id
                  FROM orders
                  WHERE order_num IN (SELECT order_num
                                      FROM orderitems
                                      WHERE prod_id = 'RGAN01'));
```
The inner query is executed before its parent query so that the result of the inner query can be passed to the outer query.

### WHERE

- The `WHERE` clause is used to filter records, i.e., to narrow the range of data accessed.
- `WHERE` is followed by a condition that returns `true` or `false`.
- `WHERE` can be used together with `SELECT`, `UPDATE`, and `DELETE`.
- Operators that can be used in the `WHERE` clause.

| Operator | Description                                                   |
| ------- | ------------------------------------------------------ |
| =       | Equal to                                                   |
| <>      | Not equal to. Note: In some versions of SQL, this operator can be written as != |
| >       | Greater than                                                   |
| <       | Less than                                                   |
| >=      | Greater than or equal to                                               |
| <=      | Less than or equal to                                               |
| BETWEEN | Within a certain range                                           |
| LIKE    | Search for a certain pattern                                           |
| IN      | Specify multiple possible values for a column                             |

**The `WHERE` clause in the `SELECT` statement**

```ini
SELECT * FROM Customers
WHERE cust_name = 'Kids Place';
```

**The `WHERE` clause in the `UPDATE` statement**

```ini
UPDATE Customers
SET cust_name = 'Jack Jones'
WHERE cust_name = 'Kids Place';
```

**The `WHERE` clause in the `DELETE` statement**

```ini
DELETE FROM Customers
WHERE cust_name = 'Kids Place';
```

### IN and BETWEEN

- The `IN` operator is used in the `WHERE` clause, and its purpose is to choose any one value from several specified values.
- The `BETWEEN` operator is used in the `WHERE` clause, and its purpose is to select values within a certain range.

**IN example**

```sql
SELECT *
FROM products
WHERE vend_id IN ('DLL01', 'BRS01');
```

**BETWEEN example**

```sql
SELECT *
FROM products
WHERE prod_price BETWEEN 3 AND 5;
```

### AND, OR, NOT

- `AND`, `OR`, and `NOT` are instructions used for the logical processing of filter conditions.
- `AND` has higher precedence than `OR`; to make the processing order explicit, `()` can be used.
- The `AND` operator means both the left and right conditions must be satisfied.
- The `OR` operator means either the left or right condition needs to be satisfied.
- The `NOT` operator is used to negate a condition.

**AND example**

```sql
SELECT prod_id, prod_name, prod_price
FROM products
WHERE vend_id = 'DLL01' AND prod_price <= 4;
```

**OR example**

```ini
SELECT prod_id, prod_name, prod_price
FROM products
WHERE vend_id = 'DLL01' OR vend_id = 'BRS01';
```

**NOT example**

```sql
SELECT *
FROM products
WHERE prod_price NOT BETWEEN 3 AND 5;
```

### LIKE

- The `LIKE` operator is used in the `WHERE` clause, and its purpose is to determine whether a string matches a pattern.
- Use `LIKE` only when the field is a text value.
- `LIKE` supports two wildcard matching options: `%` and `_`.
- Do not abuse wildcards; matching is very slow when the wildcard is at the beginning.
- `%` means any character occurring any number of times.
- `_` means any character occurring once.

**% example**

```sql
SELECT prod_id, prod_name, prod_price
FROM products
WHERE prod_name LIKE '%bean bag%';
```

**_ example**

```sql
SELECT prod_id, prod_name, prod_price
FROM products
WHERE prod_name LIKE '__ inch teddy bear';
```

## Joins

JOIN means "join"; as the name suggests, the SQL JOIN clause is used to combine two or more tables for querying.

When joining tables, you need to select a field in each table and compare the values of these fields; two records with the same value will be merged into one. **The essence of a join is to combine records from different tables to form a new table. Of course, this new table is only temporary and exists only during this query**.

The basic syntax for joining two tables using `JOIN` is as follows:

```sql
select table1.column1, table2.column2...
from table1
join table2
on table1.common_column1 = table2.common_column2;
```

`table1.common_column1 = table2.common_column2` is the join condition; only records that satisfy this condition will be merged into one row. You can use multiple operators to join tables, such as =, >, <, <>, <=, >=, !=, `between`, `like`, or `not`, but the most common is =.

When two tables have fields with the same name, to help the database engine distinguish which table a field belongs to, you need to prefix the field name with the table name when writing same-named fields. Of course, if the field name you write is unique across both tables, you can also omit the above format and just write the field name.

In addition, if the associated fields in the two tables have the same name, you can also use the `USING` clause instead of `ON`. For example:

```sql
# join....on
select c.cust_name, o.order_num
from Customers c
inner join Orders o
on c.cust_id = o.cust_id
order by c.cust_name;

# If the join field names of the two tables are the same, you can also use the USING clause: join....using()
select c.cust_name, o.order_num
from Customers c
inner join Orders o
using(cust_id)
order by c.cust_name;
```

**The difference between `ON` and `WHERE`**:

- When joining tables, SQL generates a new temporary table based on the join condition. `ON` is the join condition, which determines the generation of the temporary table.
- `WHERE` filters the data in the temporary table after the temporary table is generated, producing the final result set; at this point, there is no JOIN-ON anymore.

So in summary: **SQL first generates a temporary table based on ON, and then filters the temporary table based on WHERE**.

SQL allows adding some modifying keywords to the left of `JOIN`, thereby forming different types of joins, as shown in the following table:

| Join Type                                 | Description                                                |
|--------------------------------------|---------------------------------------------------|
| INNER JOIN                       | (Default join method) Returns rows only when both tables have records that satisfy the condition.                   |
| LEFT JOIN / LEFT OUTER JOIN   | Returns all rows in the left table, even if there are no rows in the right table that satisfy the condition.                      |
| RIGHT JOIN / RIGHT OUTER JOIN | Returns all rows in the right table, even if there are no rows in the left table that satisfy the condition.                      |
| FULL JOIN / FULL OUTER JOIN   | Returns rows as long as there is a record satisfying the condition in either table. **Note: MySQL does not support this syntax** and requires simulation via `LEFT JOIN UNION RIGHT JOIN`. |
| SELF JOIN                            | Joins a table to itself, as if the table were two tables. To distinguish the two tables, at least one table must be renamed in the SQL statement. |
| CROSS JOIN                           | Cross join, returns the Cartesian product of the record sets from two or more joined tables.                       

If no modifier is added and only `JOIN` is written, then the default is `INNER JOIN`

For `INNER JOIN`, there is also an implicit form called "**implicit inner join**", which means there is no `INNER JOIN` keyword, and the `WHERE` statement is used to implement the functionality of an inner join

```sql
# implicit inner join
select c.cust_name, o.order_num
from Customers c, Orders o
where c.cust_id = o.cust_id
order by c.cust_name;

# explicit inner join
select c.cust_name, o.order_num
from Customers c inner join Orders o
using(cust_id)
order by c.cust_name;
```

## Union

The `UNION` operator combines the results of two or more queries and produces a single result set containing the rows retrieved from the queries participating in `UNION`.

`UNION` Basic rules:

- All queries must have the same number of columns and the same column order.
- The data types of the columns of the tables involved in each query must be the same or compatible.
- The column names returned are usually taken from the first query.

By default, the `UNION` operator selects distinct values. If duplicate values are allowed, use `UNION ALL`.

```sql
SELECT column_name(s) FROM table1
UNION ALL
SELECT column_name(s) FROM table2;
```

The column names in the result set of `UNION` are always equal to the column names in the first `SELECT` statement in `UNION`.

`JOIN` vs `UNION`:

- The columns of the tables joined in `JOIN` may differ, but in `UNION`, all queries must have the same number of columns and the same column order.
- `UNION` places the rows of the queries together (vertically), but `JOIN` places the columns of the queries together (horizontally), i.e., it forms a Cartesian product.

## Functions

Functions differ from one database to another, so they are not portable. This section mainly uses MySQL functions as examples.

### Text Processing

| Function                  | Description          |
|---------------------|-------------|
| `LEFT()`, `RIGHT()`  | Characters on the left or right   |
| `LOWER()`, `UPPER()` | Convert to lowercase or uppercase   |
| `LTRIM()`, `RTRIM()` | Remove spaces on the left or right |
| `LENGTH()`          | Length, in bytes   |
| `SOUNDEX()`         | Convert to a soundex value      |

Among these, **`SOUNDEX()`** can convert a string into an alphanumeric pattern that describes its phonetic representation.

```sql
SELECT *
FROM mytable
WHERE SOUNDEX(col1) = SOUNDEX('apple')
```

### Date and Time Processing

- Date format: `YYYY-MM-DD`
- Time format: `HH:MM:SS`

| Function             | Description             |
|-----------------|-----------------|
| `AddDate()`     | Add a date (days, weeks, etc.)    |
| `AddTime()`     | Add a time (hours, minutes, etc.)    |
| `CurDate()`     | Return the current date          |
| `CurTime()`     | Return the current time          |
| `Date()`        | Return the date part of a datetime     |
| `DateDiff()`    | Calculate the difference between two dates        |
| `Date_Add()`    | A highly flexible date arithmetic function     |
| `Date_Format()` | Return a formatted date or time string  |
| `Day()`         | Return the day part of a date     |
| `DayOfWeek()`   | For a date, return the corresponding day of the week |
| `Hour()`        | Return the hour part of a time     |
| `Minute()`      | Return the minute part of a time     |
| `Month()`       | Return the month part of a date     |
| `Now()`         | Return the current date and time       |
| `Second()`      | Return the second part of a time      |
| `Time()`        | Return the time part of a datetime   |
| `Year()`        | Return the year part of a date     |

### Numeric Processing

| Function     | Description  |
|--------|-----|
| SIN()  | Sine  |
| COS()  | Cosine  |
| TAN()  | Tangent  |
| ABS()  | Absolute value |
| SQRT() | Square root |
| MOD()  | Remainder  |
| EXP()  | Exponential  |
| PI()   | Pi |
| RAND() | Random number |

### Aggregation

| Function       | Description      |
|-----------|----------|
| `AVG()`   | Return the average value of a column |
| `COUNT()` | Return the number of rows in a column  |
| `MAX()`   | Return the maximum value of a column |
| `MIN()`   | Return the minimum value of a column |
| `SUM()`   | Return the sum of the values in a column  |

`AVG()` ignores NULL rows.

Using `DISTINCT` allows aggregate functions to aggregate only distinct values.

```sql
SELECT AVG(DISTINCT col1) AS avg_col
FROM mytable
```

### Constraints

SQL constraints are used to specify rules for the data in a table.

If there is data behavior that violates a constraint, the behavior is terminated by the constraint.

Constraints can be specified when the table is created (via the CREATE TABLE statement), or after the table is created (via the ALTER TABLE statement).

Types of constraints:

- `NOT NULL` - Indicates that a column cannot store NULL values.
- `UNIQUE` - Ensures that each row of a column must have a unique value.
- `PRIMARY KEY` - A combination of NOT NULL and UNIQUE. Ensures that a column (or a combination of two or more columns) has a unique identifier, which helps to find a specific record in a table more easily and quickly.
- `FOREIGN KEY` - Ensures the referential integrity of data in one table matching values in another table.
- `CHECK` - Ensures that the values in a column satisfy specified conditions.
- `DEFAULT` - Specifies the default value when no value is assigned to a column.

Using constraints when creating a table:

```sql
CREATE TABLE Users (
  Id INT(10) UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Auto-increment Id',
  Username VARCHAR(64) NOT NULL UNIQUE DEFAULT 'default' COMMENT 'Username',
  Password VARCHAR(64) NOT NULL DEFAULT 'default' COMMENT 'Password',
  Email VARCHAR(64) NOT NULL DEFAULT 'default' COMMENT 'Email address',
  Enabled TINYINT(4) DEFAULT NULL COMMENT 'Is valid',
  PRIMARY KEY (Id)
) ENGINE=InnoDB 
  AUTO_INCREMENT=2
  DEFAULT
  CHARSET=utf8mb4
  COMMENT='User table';
```

## Transaction Handling

Statements such as `SELECT` cannot be rolled back, and rolling back a `SELECT` statement is meaningless; `CREATE` and `DROP` statements also cannot be rolled back.

**MySQL commits implicitly by default**: each statement executed is treated as a transaction and then committed. When a `START TRANSACTION` statement appears, implicit commit is disabled; after a `COMMIT` or `ROLLBACK` statement executes, the transaction is automatically closed and implicit commit is restored.

`set autocommit=0` can disable autocommit, and changes are not committed until `set autocommit=1`; the `autocommit` flag applies per connection, not per server.

Commands:

- `START TRANSACTION` - Command used to mark the starting point of a transaction.
- `SAVEPOINT` - Command used to create a savepoint.
- `ROLLBACK TO` - Command used to roll back to a specified savepoint; if no savepoint is set, it rolls back to the `START TRANSACTION` statement.
- `COMMIT` - Commits the transaction.

```sql
-- Begin transaction
START TRANSACTION;

-- Insert operation A
INSERT INTO `user`
VALUES (1, 'root1', 'root1', 'xxxx@163.com');

-- Create savepoint updateA
SAVEPOINT updateA;

-- Insert operation B
INSERT INTO `user`
VALUES (2, 'root2', 'root2', 'xxxx@163.com');

-- Roll back to savepoint updateA
ROLLBACK TO updateA;

-- Commit transaction, only operation A takes effect
COMMIT;
```
