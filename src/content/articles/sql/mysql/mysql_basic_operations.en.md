---
translationOf: /sql/mysql_basic_operations/
locale: en
sourceHash: 60eb925599a7cb3b53357e0daa8dbf630b6a08236a88e90f06bbf1f5f196d9b4
engine: deepseek-chat
translatedAt: '2026-12-13'
reviewed: false
title: MySQL Basic Operations
description: >-
  A guide to MySQL basic operations, covering core knowledge such as SQL
  conventions, data types, and table operations.
---
## SQL Style Guidelines
- SQL keywords are case-insensitive, but it is common practice to write keywords in uppercase to improve readability, for example `SELECT`, `FROM`, `WHERE`, etc.
- Table names and column names usually use lowercase letters, with underscores separating multiple words, for example `user_info`.
- Each SQL statement ends with a semicolon `;`.

To keep statements consistent, the following related SQL statements all follow these conventions:

- **SQL keywords (SELECT, FROM, WHERE, etc.) are always uppercase**;
- **Table names and field names are always lowercase + underscores; string values keep their natural case.**

## SQL Language Standard Classification

- **DML**: Data Manipulation Language, used to add, delete, and modify data.
- **DDL**: Data Definition Language, used to create, modify, and delete database objects such as tables, indexes, and views.
- **DCL**: Data Control Language, used to manage database access permissions and security.
- **TCL**: Transaction Control Language, used to manage the boundaries and behavior of database transactions.

## Database-Related Operations

### Create a Database

```sql
CREATE DATABASE 数据库名;
```

### View All Databases

```sql
SHOW DATABASES;
 ```

### Switch Databases

```sql
USE 数据库名;
```
On success, the console will display `Database changed`

### Drop a Database

```sql
DROP DATABASE 数据库名;
``` 
**Note: Dropping a database deletes all data in the database and cannot be undone, so proceed with caution**

When dropping a database, you can include `IF EXISTS`, so that no error is raised if the database does not exist.

```sql
DROP DATABASE IF EXISTS 数据库名;
```

## Table-Related Operations

### View All Tables

View all tables in the current database
```sql
SHOW TABLES;
```

You can add `FROM 数据库名` to specify the tables to view
```sql
SHOW TABLES FROM 数据库名;
```

### Create Table

```sql
CREATE TABLE 表名(
    列名1 数据类型1,
    列名2 数据类型2,
    ...
    列名n 数据类型n
);
```
In practice, when creating a table, constraints such as primary keys, indexes, and default values are usually specified, for example:

```sql
CREATE TABLE IF NOT EXISTS 表名
(
    id         INT PRIMARY KEY AUTO_INCREMENT COMMENT '主键ID',
    name       VARCHAR(100) NOT NULL,
    age        INT       DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE = 数据库引擎
  DEFAULT CHARSET = 字符集
  COLLATE = 字符串比较合排序规则
  COMMENT = '表注释';
```

There are many options that can be configured when creating a table. To save space, I will not list them all here; a fairly comprehensive table creation example will be provided at the end of the article.

### View Table Structure

```sql
desc 表名;
describe 表名;
explain 表名;
show columns from 表名;
show fields from 表名;
```
All of the above commands can be used to view the table structure. The differences are as follows:

| Command                     | Equivalent               | Standard           | Recommended    | Description           |
|------------------------|--------------------|---------------|---------|--------------|
| `DESC 表名`              | Equivalent to `DESCRIBE`     | MySQL-specific      | Daily development    | Most concise          |
| `DESCRIBE 表名`          | Equivalent to `DESC`         | MySQL-specific      | Daily development    | More formal          |
| `SHOW COLUMNS FROM 表名` | Functionally equivalent               | MySQL-specific      | Usable in scripts   | Supports `LIKE` filtering |
| `SHOW FIELDS FROM 表名`  | Equivalent to `SHOW COLUMNS` | MySQL-specific      | **Not recommended** | Only for compatibility with old habits      |
| `EXPLAIN 表名`           | Equivalent to `DESCRIBE`     | SQL standard (but different usage) | **Not recommended** | Used to query execution plans     |

> `EXPLAIN 表名` is mainly used to analyze **the execution plan of SQL query statements**. Being able to return the table structure is a legacy compatibility behavior; using it to query table structures is non-standard and not recommended.

### Modify Table

Generally speaking, sufficient design should be done before creating a table, and some redundant fields should be added as much as possible to cope with future requirement changes.

Because changing the table structure means the corresponding SQL statements must be changed, the program logic code must be changed, and the test cases must be changed. Omissions are easy to occur, causing unexpected bugs in the program.

#### Add Field
```sql
ALTER TABLE 表名 ADD 列名 数据类型;
```

By default, an added field is placed at the end of the table structure. If you want to add it before a specified field, you can use the following command:
```sql
ALTER TABLE 表名 ADD 列名 数据类型 AFTER 指定列名;
```

#### Drop Field
```sql
ALTER TABLE 表名 DROP 列名;
 ```

#### Modify Field
```sql
ALTER TABLE 表名 MODIFY 列名 新数据类型;
 ```
> **Note:** When modifying a field's data type, an error will be reported if the data types are incompatible.

#### Rename Field
```sql
ALTER TABLE 表名 CHANGE 旧列名 新列名 新数据类型;
 ```

#### Rename Table
```sql
ALTER TABLE 旧表名 RENAME TO 新表名;
 ```
> **Note:** When renaming a table, if the new table name already exists, an error will be reported.

## Data-Related Operations

### CRUD Operations

#### Inserting Data

The `INSERT INTO` statement is used to insert new records into a table.
```sql
# 插入一行
INSERT INTO 表名
VALUES (10, 'root', 'root', 'xxxx@163.com');
# 插入多行
INSERT INTO 表名
VALUES 
  (10, 'root', 'root', 'xxxx@163.com'), 
  (12, 'user1', 'user1', 'xxxx@163.com'), 
  (18, 'user2', 'user2', 'xxxx@163.com');
```

Insert part of a row
```sql
INSERT INTO 表名(username, password, email)
VALUES ('admin', 'admin', 'xxxx@163.com');
```

Insert queried data
```sql
INSERT INTO 表名(username)
SELECT name
FROM account;
```

#### Updating Data

The `UPDATE` statement is used to modify existing records in a table.
```sql
UPDATE 表名
SET username='robot', password='robot'
WHERE username = 'root';
```

#### Deleting Data

The `DELETE` statement is used to delete existing records from a table.

Delete specified data in a table
```sql
DELETE FROM 表名
WHERE username = 'root';
```

Clear all data in a table
```sql
TRUNCATE TABLE 表名;
```

#### Querying Data

The `SELECT` statement is used to retrieve data from a table.

Query a single column
```sql
SELECT 列名 FROM 表名;
```

Query multiple columns
```sql
SELECT 列名1, 列名2 FROM 表名;
```

Query all columns
```sql
SELECT * FROM 表名;
```

Limit query results
```sql
SELECT * FROM 表名 LIMIT 10;
```
> Various conditional and limiting clauses can be added afterward, such as `WHERE`, `ORDER BY`, `GROUP BY`, `HAVING`, `DISTINCT`, `LIMIT`, etc.
