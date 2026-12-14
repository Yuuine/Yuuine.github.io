---
translationOf: /sql/commonly_used_sql_statements/
locale: zh-TW
sourceHash: f58b02efbc0d6ccc23e172d391cc01e5c3b30a750175bb7370a99cecf2513d31
engine: deepseek-chat
translatedAt: '2026-12-14'
reviewed: false
codeMode: all
title: SQL 常用語句
description: 整理 SQL 常用語句，包括分組、聚合、連接查詢等核心語法，適合快速查閱。
---
## 分組

**`group by`**：

- `group by` 子句將記錄分組到彙總列中。
- `group by` 為每個組返回一個記錄。
- `group by` 通常還涉及聚合`count`，`max`，`sum`，`avg` 等。
- `group by` 可以按一欄或多欄進行分組。
- `group by` 按分組欄位進行排序後，`order by` 可以以彙總欄位來進行排序。

**分組**

```sql
SELECT cust_name, COUNT(cust_address) AS addr_num
FROM Customers GROUP BY cust_name;
```

**分組後排序**

```sql
SELECT cust_name, COUNT(cust_address) AS addr_num
FROM Customers GROUP BY cust_name
ORDER BY cust_name DESC;
```

**`having`**：

- `having` 用於對彙總的 `group by` 結果進行過濾。
- `having` 一般都是和 `group by` 連用。
- `where` 和 `having` 可以在相同的查詢中。

**使用 WHERE 和 HAVING 過濾資料**

```sql
SELECT cust_name, COUNT(*) AS NumberOfOrders
FROM Customers
WHERE cust_email IS NOT NULL
GROUP BY cust_name
HAVING COUNT(*) > 1;
```

**`having` vs `where`**：

- `where`：過濾指定的列，後面不能加聚合函數（分組函數）。`where` 在`group by` 前。
- `having`：過濾分組，一般都是和 `group by` 連用，不能單獨使用。`having` 在 `group by` 之後。

## 子查詢

子查詢是嵌套在較大查詢中的 SQL 查詢，也稱內部查詢或內部選擇，包含子查詢的語句也稱為外部查詢或外部選擇。簡單來說，子查詢就是指將一個 `select` 查詢（子查詢）的結果作為另一個 SQL 語句（主查詢）的資料來源或者判斷條件。

子查詢可以嵌入 `SELECT`、`INSERT`、`UPDATE` 和 `DELETE` 語句中，也可以和 `=`、`<`、`>`、`IN`、`BETWEEN`、`EXISTS` 等運算子一起使用。

子查詢常用在 `WHERE` 子句和 `FROM` 子句後邊：

- 當用於 `WHERE` 子句時，根據不同的運算子，子查詢可以傳回單列單行、單列多行、多列單行資料。子查詢就是要傳回能夠作為 `WHERE` 子句查詢條件的值。
- 當用於 `FROM` 子句時，一般傳回多列多行資料，相當於傳回一張臨時表，這樣才符合 `FROM` 後面是表的規則。這種做法能夠實現多表聯合查詢。

> 注意：MYSQL 資料庫從 4.1 版本才開始支援子查詢，早期版本是不支援的。

用於 `WHERE` 子句的子查詢的基本語法如下：

```sql
select column_name [, column_name ]
from   table1 [, table2 ]
where  column_name operator
    (select column_name [, column_name ]
    from table1 [, table2 ]
    [where])
```

- 子查詢需要放在括號`( )`內。
- `operator` 表示用於 where 子句的運算子。

用於 `FROM` 子句的子查詢的基本語法如下：

```sql
select column_name [, column_name ]
from (select column_name [, column_name ]
      from table1 [, table2 ]
      [where]) as temp_table_name
where  condition
```

用於 `FROM` 的子查詢傳回的結果相當於一張臨時表，所以需要使用 AS 關鍵字為該臨時表起一個名字。

**子查詢的子查詢**

```sql
SELECT cust_name, cust_contact
FROM customers
WHERE cust_id IN (SELECT cust_id
                  FROM orders
                  WHERE order_num IN (SELECT order_num
                                      FROM orderitems
                                      WHERE prod_id = 'RGAN01'));
```
內部查詢首先在其父查詢之前執行，以便可以將內部查詢的結果傳遞給外部查詢。

### WHERE

- `WHERE` 子句用於過濾記錄，即縮小存取資料的範圍。
- `WHERE` 後跟一個傳回 `true` 或 `false` 的條件。
- `WHERE` 可以與 `SELECT`，`UPDATE` 和 `DELETE` 一起使用。
- 可以在 `WHERE` 子句中使用的運算子。

| 運算子  | 描述                                                   |
| ------- | ------------------------------------------------------ |
| =       | 等於                                                   |
| <>      | 不等於。註釋：在 SQL 的一些版本中，該運算子可被寫成 != |
| >       | 大於                                                   |
| <       | 小於                                                   |
| >=      | 大於等於                                               |
| <=      | 小於等於                                               |
| BETWEEN | 在某個範圍內                                           |
| LIKE    | 搜尋某種模式                                           |
| IN      | 指定針對某個列的多個可能值                             |

**`SELECT` 語句中的 `WHERE` 子句**

```ini
SELECT * FROM Customers
WHERE cust_name = 'Kids Place';
```

**`UPDATE` 語句中的 `WHERE` 子句**

```ini
UPDATE Customers
SET cust_name = 'Jack Jones'
WHERE cust_name = 'Kids Place';
```

**`DELETE` 語句中的 `WHERE` 子句**

```ini
DELETE FROM Customers
WHERE cust_name = 'Kids Place';
```

### IN 和 BETWEEN

- `IN` 運算子在 `WHERE` 子句中使用，作用是在指定的幾個特定值中任選一個值。
- `BETWEEN` 運算子在 `WHERE` 子句中使用，作用是選取介於某個範圍內的值。

**IN 範例**

```sql
SELECT *
FROM products
WHERE vend_id IN ('DLL01', 'BRS01');
```

**BETWEEN 範例**

```sql
SELECT *
FROM products
WHERE prod_price BETWEEN 3 AND 5;
```

### AND、OR、NOT

- `AND`、`OR`、`NOT` 是用於對過濾條件的邏輯處理指令。
- `AND` 優先級高於 `OR`，為了明確處理順序，可以使用 `()`。
- `AND` 運算子表示左右條件都要滿足。
- `OR` 運算子表示左右條件滿足任意一個即可。
- `NOT` 運算子用於否定一個條件。

**AND 範例**

```sql
SELECT prod_id, prod_name, prod_price
FROM products
WHERE vend_id = 'DLL01' AND prod_price <= 4;
```

**OR 範例**

```ini
SELECT prod_id, prod_name, prod_price
FROM products
WHERE vend_id = 'DLL01' OR vend_id = 'BRS01';
```

**NOT 範例**

```sql
SELECT *
FROM products
WHERE prod_price NOT BETWEEN 3 AND 5;
```

### LIKE

- `LIKE` 運算子在 `WHERE` 子句中使用，作用是確定字串是否匹配模式。
- 只有欄位是文字值時才使用 `LIKE`。
- `LIKE` 支援兩個萬用字元匹配選項：`%` 和 `_`。
- 不要濫用萬用字元，萬用字元位於開頭處匹配會非常慢。
- `%` 表示任何字元出現任意次數。
- `_` 表示任何字元出現一次。

**% 範例**

```sql
SELECT prod_id, prod_name, prod_price
FROM products
WHERE prod_name LIKE '%bean bag%';
```

**_ 範例**

```sql
SELECT prod_id, prod_name, prod_price
FROM products
WHERE prod_name LIKE '__ inch teddy bear';
```

## 連接

JOIN 是「連接」的意思，顧名思義，SQL JOIN 子句用於將兩個或多個表聯合起來進行查詢。

連接表時需要在每個表中選擇一個欄位，並對這些欄位的值進行比較，值相同的兩條記錄將合併為一條。**連接表的本質就是將不同表的記錄合併起來，形成一張新表。當然，這張新表只是臨時的，它僅存在於本次查詢期間**。

使用 `JOIN` 連接兩個表的基本語法如下：

```sql
select table1.column1, table2.column2...
from table1
join table2
on table1.common_column1 = table2.common_column2;
```

`table1.common_column1 = table2.common_column2` 是連接條件，只有滿足此條件的記錄才會合併為一行。您可以使用多個運算子來連接表，例如 =、>、<、<>、<=、>=、!=、`between`、`like` 或者 `not`，但是最常見的是使用 =。

當兩個表中有同名的欄位時，為了幫助資料庫引擎區分是哪個表的欄位，在書寫同名字段名時需要加上表名。當然，如果書寫的欄位名在兩個表中是唯一的，也可以不使用以上格式，只寫欄位名即可。

另外，如果兩張表的關聯欄位名相同，也可以使用 `USING` 子句來代替 `ON`，舉個例子：

```sql
# join....on
select c.cust_name, o.order_num
from Customers c
inner join Orders o
on c.cust_id = o.cust_id
order by c.cust_name;

# 如果兩張表的關聯欄位名稱相同，也可以使用USING子句：join....using()
select c.cust_name, o.order_num
from Customers c
inner join Orders o
using(cust_id)
order by c.cust_name;
```

**`ON` 和 `WHERE` 的區別**：

- 連接表時，SQL 會根據連接條件生成一張新的臨時表。`ON` 就是連接條件，它決定臨時表的生成。
- `WHERE` 是在臨時表生成以後，再對臨時表中的資料進行過濾，生成最終的結果集，這個時候已經沒有 JOIN-ON 了。

所以總結來說就是：**SQL 先根據 ON 生成一張臨時表，然後再根據 WHERE 對臨時表進行篩選**。

SQL 允許在 `JOIN` 左邊加上一些修飾性的關鍵詞，從而形成不同類型的連接，如下表所示：

| 連接類型                                 | 說明                                                |
|--------------------------------------|---------------------------------------------------|
| INNER JOIN 內連接                       | （預設連接方式）只有當兩個表都存在滿足條件的記錄時才會返回行。                   |
| LEFT JOIN / LEFT OUTER JOIN 左(外)連接   | 返回左表中的所有行，即使右表中沒有滿足條件的行也是如此。                      |
| RIGHT JOIN / RIGHT OUTER JOIN 右(外)連接 | 返回右表中的所有行，即使左表中沒有滿足條件的行也是如此。                      |
| FULL JOIN / FULL OUTER JOIN 全(外)連接   | 只要其中有一個表存在滿足條件的記錄，就返回行。**注意：MySQL 不支援此語法**，需透過 `LEFT JOIN UNION RIGHT JOIN` 模擬實現。 |
| SELF JOIN                            | 將一個表連接到自身，就像該表是兩個表一樣。為了區分兩個表，在 SQL 語句中需要至少重新命名一個表。 |
| CROSS JOIN                           | 交叉連接，從兩個或多個連接表中返回記錄集的笛卡爾積。                       

如果不加任何修飾詞，只寫 `JOIN`，那麼預設為 `INNER JOIN`

對於 `INNER JOIN` 來說，還有一種隱式的寫法，稱為「**隱式內連接**」，也就是沒有 `INNER JOIN` 關鍵字，使用 `WHERE` 語句實現內連接的功能

```sql
# 隱式內連接
select c.cust_name, o.order_num
from Customers c, Orders o
where c.cust_id = o.cust_id
order by c.cust_name;

# 顯式內連接
select c.cust_name, o.order_num
from Customers c inner join Orders o
using(cust_id)
order by c.cust_name;
```

## 組合

`UNION` 運算子將兩個或更多查詢的結果組合起來，並產生一個結果集，其中包含來自 `UNION` 中參與查詢的提取行。

`UNION` 基本規則：

- 所有查詢的欄數和欄順序必須相同。
- 每個查詢中涉及表的欄的資料類型必須相同或相容。
- 通常傳回的欄名取自第一個查詢。

預設地，`UNION` 運算子選取不同的值。如果允許重複的值，請使用 `UNION ALL`。

```sql
SELECT column_name(s) FROM table1
UNION ALL
SELECT column_name(s) FROM table2;
```

`UNION` 結果集中的欄名總是等於 `UNION` 中第一個 `SELECT` 語句中的欄名。

`JOIN` vs `UNION`：

- `JOIN` 中連接表的欄可能不同，但在 `UNION` 中，所有查詢的欄數和欄順序必須相同。
- `UNION` 將查詢之後的列放在一起（垂直放置），但 `JOIN` 將查詢之後的欄放在一起（水平放置），即它構成一個笛卡爾積。

## 函數

不同資料庫的函數往往各不相同，因此不可移植。本節主要以 MySQL 的函數為例。

### 文字處理

| 函數                  | 說明          |
|---------------------|-------------|
| `LEFT()`、`RIGHT()`  | 左邊或者右邊的字元   |
| `LOWER()`、`UPPER()` | 轉換為小寫或者大寫   |
| `LTRIM()`、`RTRIM()` | 去除左邊或者右邊的空格 |
| `LENGTH()`          | 長度，以位元組為單位   |
| `SOUNDEX()`         | 轉換為語音值      |

其中， **`SOUNDEX()`** 可以將一個字串轉換為描述其語音表示的字母數字模式。

```sql
SELECT *
FROM mytable
WHERE SOUNDEX(col1) = SOUNDEX('apple')
```

### 日期和時間處理

- 日期格式：`YYYY-MM-DD`
- 時間格式：`HH:MM:SS`

| 函 數             | 說 明             |
|-----------------|-----------------|
| `AddDate()`     | 增加一個日期（天、週等）    |
| `AddTime()`     | 增加一個時間（時、分等）    |
| `CurDate()`     | 傳回目前日期          |
| `CurTime()`     | 傳回目前時間          |
| `Date()`        | 傳回日期時間的日期部分     |
| `DateDiff()`    | 計算兩個日期之差        |
| `Date_Add()`    | 高度靈活的日期運算函數     |
| `Date_Format()` | 傳回一個格式化的日期或時間字串  |
| `Day()`         | 傳回一個日期的天數部分     |
| `DayOfWeek()`   | 對於一個日期，傳回對應的星期幾 |
| `Hour()`        | 傳回一個時間的小時部分     |
| `Minute()`      | 傳回一個時間的分鐘部分     |
| `Month()`       | 傳回一個日期的月份部分     |
| `Now()`         | 傳回目前日期和時間       |
| `Second()`      | 傳回一個時間的秒部分      |
| `Time()`        | 傳回一個日期時間的時間部分   |
| `Year()`        | 傳回一個日期的年份部分     |

### 數值處理

| 函數     | 說明  |
|--------|-----|
| SIN()  | 正弦  |
| COS()  | 餘弦  |
| TAN()  | 正切  |
| ABS()  | 絕對值 |
| SQRT() | 平方根 |
| MOD()  | 餘數  |
| EXP()  | 指數  |
| PI()   | 圓周率 |
| RAND() | 隨機數 |

### 彙總

| 函 數       | 說 明      |
|-----------|----------|
| `AVG()`   | 傳回某欄的平均值 |
| `COUNT()` | 傳回某欄的列數  |
| `MAX()`   | 傳回某欄的最大值 |
| `MIN()`   | 傳回某欄的最小值 |
| `SUM()`   | 傳回某欄值之和  |

`AVG()` 會忽略 NULL 列。

使用 `DISTINCT` 可以讓彙總函數值彙總不同的值。

```sql
SELECT AVG(DISTINCT col1) AS avg_col
FROM mytable
```

### 約束

SQL 約束用於規定表中的資料規則。

如果存在違反約束的資料行為，行為會被約束終止。

約束可以在建立表時規定（透過 CREATE TABLE 語句），或者在表建立之後規定（透過 ALTER TABLE 語句）。

約束類型：

- `NOT NULL` - 指示某欄不能儲存 NULL 值。
- `UNIQUE` - 保證某欄的每列必須有唯一的值。
- `PRIMARY KEY` - NOT NULL 和 UNIQUE 的結合。確保某欄（或兩個欄多個欄的結合）有唯一標識，有助於更容易更快速地找到表中的一個特定的記錄。
- `FOREIGN KEY` - 保證一個表中的資料符合另一個表中的值的參照完整性。
- `CHECK` - 保證欄中的值符合指定的條件。
- `DEFAULT` - 規定沒有給欄賦值時的預設值。

建立表時使用約束條件：

```sql
CREATE TABLE Users (
  Id INT(10) UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '自增Id',
  Username VARCHAR(64) NOT NULL UNIQUE DEFAULT 'default' COMMENT '使用者名稱',
  Password VARCHAR(64) NOT NULL DEFAULT 'default' COMMENT '密碼',
  Email VARCHAR(64) NOT NULL DEFAULT 'default' COMMENT '電子郵件地址',
  Enabled TINYINT(4) DEFAULT NULL COMMENT '是否有效',
  PRIMARY KEY (Id)
) ENGINE=InnoDB 
  AUTO_INCREMENT=2
  DEFAULT
  CHARSET=utf8mb4
  COMMENT='使用者表';
```

## 事務處理

不能回退 `SELECT` 語句，回退 `SELECT` 語句也沒意義；也不能回退 `CREATE` 和 `DROP` 語句。

**MySQL 預設是隱式提交**，每執行一條語句就把這條語句當成一個事務然後進行提交。當出現 `START TRANSACTION` 語句時，會關閉隱式提交；當 `COMMIT` 或 `ROLLBACK` 語句執行後，事務會自動關閉，重新恢復隱式提交。

透過 `set autocommit=0` 可以取消自動提交，直到 `set autocommit=1` 才會提交；`autocommit` 標記是針對每個連線而不是針對伺服器的。

指令：

- `START TRANSACTION` - 指令用於標記事務的起始點。
- `SAVEPOINT` - 指令用於建立保留點。
- `ROLLBACK TO` - 指令用於回滾到指定的保留點；如果沒有設定保留點，則回退到 `START TRANSACTION` 語句處。
- `COMMIT` - 提交事務。

```sql
-- 開始交易
START TRANSACTION;

-- 插入操作 A
INSERT INTO `user`
VALUES (1, 'root1', 'root1', 'xxxx@163.com');

-- 建立保留點 updateA
SAVEPOINT updateA;

-- 插入操作 B
INSERT INTO `user`
VALUES (2, 'root2', 'root2', 'xxxx@163.com');

-- 回復到保留點 updateA
ROLLBACK TO updateA;

-- 提交交易，只有操作 A 生效
COMMIT;
```
