---
translationOf: /sql/mysql_basic_operations/
locale: en
sourceHash: 60eb925599a7cb3b53357e0daa8dbf630b6a08236a88e90f06bbf1f5f196d9b4
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: MySQL Basic Operations
description: >-
  A guide to MySQL basic operations, covering core knowledge such as SQL
  conventions, data types, and table operations.
---
## SQL Formatting Guidelines
- SQL keywords are case-insensitive, but it is customary to write keywords in uppercase to improve readability, for example `SELECT`, `FROM`, `WHERE`, etc.
- Table names and column names are usually written in lowercase, with underscores separating multiple words, for example `user_info`.
- Each SQL statement ends with a semicolon `;`.

To keep statements consistent, the following related SQL statements all follow these conventions:

- **SQL keywords (SELECT, FROM, WHERE, etc.) are always uppercase**;
- **Table names and field names are always lowercase + underscores; string values keep their natural case.**

## SQL Language Standard Classification

- **DML**: Data Manipulation Language, used to insert, delete, and modify data.
- **DDL**: Data Definition Language, used to create, modify, and delete database objects such as tables, indexes, and views.
- **DCL**: Data Control Language, used to manage database access permissions and security.
- **TCL**: Transaction Control Language, used to manage the boundaries and behavior of database transactions.

## Database-Related Operations

### Create a Database

```sql
CREATE DATABASE database_name;
```

### View All Databases

```sql
SHOW DATABASES;
 ```

### Switch Databases

```sql
USE database_name;
```
If the switch is successful, the console will display `Database changed`

### Delete a Database

```sql
DROP DATABASE database_name;
``` 
**Note: Deleting a database will delete all data in the database, and it cannot be recovered. Proceed with caution.**

When deleting a database, you can include `IF EXISTS`, so that no error will be reported if the database does not exist.

```sql
DROP DATABASE IF EXISTS database_name;
```

## Table-Related Operations

### View All Tables

View all tables in the current database
```sql
SHOW TABLES;
```

You can add `FROM 数据库名` to specify the tables to view
```sql
SHOW TABLES FROM database_name;
```

### Create a Table

```sql
CREATE TABLE table_name(
    column_name_1 data_type_1,
    column_name_2 data_type_2,
    ...
    column_name_n data_type_n
);
```
In practice, when creating a table, constraints such as primary keys, indexes, and default values are usually specified, for example:

```sql
CREATE TABLE IF NOT EXISTS table_name
(
    id         INT PRIMARY KEY AUTO_INCREMENT COMMENT 'primary key ID',
    name       VARCHAR(100) NOT NULL,
    age        INT       DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE = database_engine
  DEFAULT CHARSET = character_set
  COLLATE = string_comparison_collation
  COMMENT = 'table comment';
```

There are many options that can be configured when creating a table. To save space, I won't list them all here; a fairly comprehensive table creation example will be provided at the end of the article.

### View Table Structure

```sql
desc table_name;
describe table_name;
explain table_name;
show columns from table_name;
show fields from table_name;
```
All of the above commands can be used to view the table structure; the differences are as follows:

| Command                     | Equivalent               | Standard           | Recommended    | Description           |
|------------------------|--------------------|---------------|---------|--------------|
| `DESC 表名`              | Equivalent to `DESCRIBE`     | MySQL-specific      | Daily development    | Most concise          |
| `DESCRIBE 表名`          | Equivalent to `DESC`         | MySQL-specific      | Daily development    | More formal          |
| `SHOW COLUMNS FROM 表名` | Functionally equivalent               | MySQL-specific      | Usable in scripts   | Supports `LIKE` filtering |
| `SHOW FIELDS FROM 表名`  | Equivalent to `SHOW COLUMNS` | MySQL-specific      | **Not recommended** | Only for compatibility with old habits      |
| `EXPLAIN 表名`           | Equivalent to `DESCRIBE`     | SQL standard (but usage differs) | **Not recommended** | Used to query the execution plan     |

> `EXPLAIN 表名` is mainly used to analyze the **execution plan of SQL query statements**. Being able to return the table structure is a legacy compatibility behavior; using it to query the table structure is non-standard and not recommended.

### Modify a Table

Generally speaking, sufficient design should be done before creating a table, and some redundant fields should be added as much as possible to cope with future requirement changes.

Because changing the table structure means the corresponding SQL statements must be changed, the program logic code must be changed, and the test cases must be changed. Omissions are easy to occur, causing unexpected bugs in the program.

#### Add a Field
```sql
ALTER TABLE table_name ADD column_name data_type;
```

By default, an added field is placed at the end of the table structure. If you want to add it before a specified field, you can use the following command:
```sql
ALTER TABLE table_name ADD column_name data_type AFTER specified_column_name;
```

#### Drop a Field
```sql
ALTER TABLE table_name DROP column_name;
 ```

#### Modify a Field
```sql
ALTER TABLE table_name MODIFY column_name new_data_type;
 ```
> **Note:** When modifying a field's data type, an error will be reported if the data types are incompatible.

#### Rename a Field
```sql
ALTER TABLE table_name CHANGE old_column_name new_column_name new_data_type;
 ```

#### Rename a Table
```sql
ALTER TABLE old_table_name RENAME TO new_table_name;
 ```
> **Note:** When renaming a table, if the new table name already exists, an error will be reported.

## Data-Related Operations

### CRUD Operations

#### Inserting Data

The `INSERT INTO` statement is used to insert new records into a table.
```sql
# Insert one row
INSERT INTO table_name
VALUES (10, 'root', 'root', 'xxxx@163.com');
# Insert multiple rows
INSERT INTO table_name
VALUES 
  (10, 'root', 'root', 'xxxx@163.com'), 
  (12, 'user1', 'user1', 'xxxx@163.com'), 
  (18, 'user2', 'user2', 'xxxx@163.com');
```

Insert part of a row
```sql
INSERT INTO table_name(username, password, email)
VALUES ('admin', 'admin', 'xxxx@163.com');
```

Insert queried data
```sql
INSERT INTO table_name(username)
SELECT name
FROM account;
```

#### Updating Data

The `UPDATE` statement is used to modify existing records in a table.
```sql
UPDATE table_name
SET username='robot', password='robot'
WHERE username = 'root';
```

#### Deleting Data

The `DELETE` statement is used to delete existing records from a table.

Delete specified data from a table
```sql
DELETE FROM table_name
WHERE username = 'root';
```

Clear all data in a table
```sql
TRUNCATE TABLE table_name;
```

#### Querying Data

The `SELECT` statement is used to retrieve data from a table.

Query a single column
```sql
SELECT column_name FROM table_name;
```

Query multiple columns
```sql
SELECT column_name_1, column_name_2 FROM table_name;
```

Query all columns
```sql
SELECT * FROM table_name;
```

Restrict query results
```sql
SELECT * FROM table_name LIMIT 10;
```
> Various conditional and limiting clauses can be added afterward, such as `WHERE`, `ORDER BY`, `GROUP BY`, `HAVING`, `DISTINCT`, `LIMIT`, etc.
