---
translationOf: /sql/mysql_basic_operations/
locale: zh-TW
sourceHash: 60eb925599a7cb3b53357e0daa8dbf630b6a08236a88e90f06bbf1f5f196d9b4
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: MySQL 基礎操作
description: MySQL 基礎操作指南，包括 SQL 規範、資料型態、資料表操作等核心知識。
---
## SQL 規範書寫說明
- SQL 關鍵字不區分大小寫，但通常習慣使用大寫書寫關鍵字以提高可讀性，例如 `SELECT`、`FROM`、`WHERE` 等。
- 表名和欄名通常使用小寫字母，並使用底線分隔多個單詞，例如 `user_info`。
- 每條 SQL 語句以分號 `;` 結尾。

為了保持語句的規範性，以下相關 SQL 語句均遵循以下規範書寫：

- **SQL 關鍵字（SELECT, FROM, WHERE 等）一律大寫**；
- **表名、欄位名一律小寫 + 底線；字串值保持自然大小寫。**

## SQL 語言標準分類

- **DML**：資料操作語言，用於新增、刪除、修改資料。
- **DDL**：資料定義語言，用於建立、修改、刪除資料庫物件，如表、索引、檢視等。
- **DCL**：資料控制語言，用於管理資料庫的存取權限與安全。
- **TCL**：交易控制語言，用於管理資料庫交易的邊界與行為。

## 資料庫相關操作

### 建立資料庫

```sql
CREATE DATABASE shu_ju_ku_ming;
```

### 檢視所有資料庫

```sql
SHOW DATABASES;
 ```

### 切換資料庫

```sql
USE shu_ju_ku_ming;
```
切換成功會在控制台提示 `Database changed`

### 刪除資料庫

```sql
DROP DATABASE shu_ju_ku_ming;
``` 
**注意：刪除資料庫會刪除資料庫中所有資料，無法復原，請謹慎操作**

刪除資料庫的時候可以帶上 `IF EXISTS`，這樣如果資料庫不存在時就不會報錯了。

```sql
DROP DATABASE IF EXISTS shu_ju_ku_ming;
```

## 表相關操作

### 查看所有的表

查看目前資料庫的所有表
```sql
SHOW TABLES;
```

可以加上 `FROM 数据库名` 來指定要查看的表
```sql
SHOW TABLES FROM shu_ju_ku_ming;
```

### 建立表

```sql
CREATE TABLE table_name(
    column_name_1 data_type_1,
    column_name_2 data_type_2,
    ...
    column_name_n data_type_n
);
```
實際上建立表時通常會指定主鍵、索引、預設值等約束條件，例如：

```sql
CREATE TABLE IF NOT EXISTS table_name
(
    id         INT PRIMARY KEY AUTO_INCREMENT COMMENT '主鍵ID',
    name       VARCHAR(100) NOT NULL,
    age        INT       DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE = database_engine
  DEFAULT CHARSET = character_set
  COLLATE = string_comparison_collation
  COMMENT = '表註解';
```

建立表時有許多選項可以設定，為了節省篇幅我就不一一列出，文章結尾會放一個比較完整的建立表示例。

### 查看表結構

```sql
desc table_name;
describe table_name;
explain table_name;
show columns from table_name;
show fields from table_name;
```
以上指令均可查看表結構，差異如下：

| 指令                     | 是否等價               | 標準性           | 推薦使用    | 說明           |
|------------------------|--------------------|---------------|---------|--------------|
| `DESC 表名`              | 等價於 `DESCRIBE`     | MySQL 特有      | 日常開發    | 最簡潔          |
| `DESCRIBE 表名`          | 等價於 `DESC`         | MySQL 特有      | 日常開發    | 更正式          |
| `SHOW COLUMNS FROM 表名` | 功能等價               | MySQL 特有      | 腳本中可用   | 支援 `LIKE` 過濾 |
| `SHOW FIELDS FROM 表名`  | 等價於 `SHOW COLUMNS` | MySQL 特有      | **不推薦** | 僅為相容舊習慣      |
| `EXPLAIN 表名`           | 等價於 `DESCRIBE`     | SQL 標準（但用法不同） | **不推薦** | 用於查詢執行計畫     |

> `EXPLAIN 表名` 主要用於分析 **SQL 語句查詢的執行計畫**，能回傳表結構屬於歷史相容寫法，用於查詢表結構屬於非標準、不推薦的行為。

### 修改表

通常來說，建立表之前就要做好充分的設計，盡量增加一些冗餘欄位來應對未來的需求變更。

因為改動表的結構，就意味著對應的 SQL 語句要改、程式的邏輯代碼要改、測試用例要改，很容易出現遺漏，導致程式出現意料之外的 bug。

#### 新增欄位
```sql
ALTER TABLE table_name ADD column_name data_type;
```

新增欄位預設新增在表結構最後，如果希望新增在指定欄位的前面，可以使用以下指令：
```sql
ALTER TABLE table_name ADD column_name data_type AFTER specified_column_name;
```

#### 刪除欄位
```sql
ALTER TABLE table_name DROP column_name;
 ```

#### 修改欄位
```sql
ALTER TABLE table_name MODIFY column_name new_data_type;
 ```
> **注意：** 修改欄位的資料類型時，出現資料類型不相容會報錯。

#### 修改欄位名
```sql
ALTER TABLE table_name CHANGE jiu_lie_ming xin_lie_ming new_data_type;
 ```

#### 修改表名
```sql
ALTER TABLE old_table_name RENAME TO new_table_name;
 ```
> **注意：** 修改表名時，如果新表名已經存在，則會報錯。

## 資料相關操作

### 增刪改查

#### 插入資料

`INSERT INTO` 語句用於向表中插入新記錄。
```sql
# 插入一列
INSERT INTO table_name
VALUES (10, 'root', 'root', 'xxxx@163.com');
# 插入多列
INSERT INTO table_name
VALUES 
  (10, 'root', 'root', 'xxxx@163.com'), 
  (12, 'user1', 'user1', 'xxxx@163.com'), 
  (18, 'user2', 'user2', 'xxxx@163.com');
```

插入資料列的一部分
```sql
INSERT INTO table_name(username, password, email)
VALUES ('admin', 'admin', 'xxxx@163.com');
```

插入查詢出來的資料
```sql
INSERT INTO table_name(username)
SELECT name
FROM account;
```

#### 更新資料

`UPDATE` 語句用於修改表中的現有記錄。
```sql
UPDATE table_name
SET username='robot', password='robot'
WHERE username = 'root';
```

#### 刪除資料

`DELETE` 語句用於從表中刪除現有記錄。

刪除表中的指定資料
```sql
DELETE FROM table_name
WHERE username = 'root';
```

清空表中的所有資料
```sql
TRUNCATE TABLE table_name;
```

#### 查詢資料

`SELECT` 語句用於從表中檢索資料。

查詢單一欄位
```sql
SELECT column_name FROM table_name;
```

查詢多個欄位
```sql
SELECT column_name_1, column_name_2 FROM table_name;
```

查詢所有欄位
```sql
SELECT * FROM table_name;
```

限定查詢結果
```sql
SELECT * FROM table_name LIMIT 10;
```
> 後面可以加入各種條件語句和限制條件，例如 `WHERE`、`ORDER BY`、`GROUP BY`、`HAVING`、`DISTINCT`、`LIMIT` 等。
