import type { BankQuestion } from '../types'
export const bankQuestions: BankQuestion[] = [
  {
    "id": "q001",
    "number": 1,
    "title": "Find the second highest salary from the Employee table.",
    "prompt": "Find the second highest salary from the Employee table.",
    "explanation": "The inner query finds the top salary. The outer query then takes the largest salary that is below it, which is the second highest distinct value. This also works when several people share the top salary.",
    "solutionSql": "SELECT MAX(salary) AS second_highest\nFROM employees\nWHERE salary < (SELECT MAX(salary) FROM employees);",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "Aggregation",
    "tags": [
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q002",
    "number": 2,
    "title": "Retrieve duplicate records in a table based on a specific column.",
    "prompt": "Retrieve duplicate records in a table based on a specific column.",
    "explanation": "GROUP BY collapses rows that share the same email, and HAVING keeps only the groups that appear more than once. Swap email for any column you want to check.",
    "solutionSql": "SELECT email, COUNT(*) AS occurrences\nFROM employees\nGROUP BY email\nHAVING COUNT(*) > 1;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "strings"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q003",
    "number": 3,
    "title": "Find all employees who earn more than their direct manager.",
    "prompt": "Find all employees who earn more than their direct manager.",
    "explanation": "This is a self join. The same table plays two roles: e is the employee and m is that employee's manager, linked by manager_id = emp_id. The WHERE clause then compares the two salaries.",
    "solutionSql": "SELECT e.name, e.salary, m.name AS manager, m.salary AS manager_salary\nFROM employees e\nJOIN employees m ON e.manager_id = m.emp_id\nWHERE e.salary > m.salary;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Joins",
    "tags": [
      "joins"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q004",
    "number": 4,
    "title": "Count the number of employees in each department having more than 5 employees.",
    "prompt": "Count the number of employees in each department having more than 5 employees.",
    "explanation": "Rows are grouped by department and counted. HAVING filters on the count after grouping, which WHERE cannot do because WHERE runs before grouping.",
    "solutionSql": "SELECT dept_id, COUNT(*) AS emp_count\nFROM employees\nGROUP BY dept_id\nHAVING COUNT(*) > 5;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "Aggregation",
    "tags": [
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q005",
    "number": 5,
    "title": "Find employees who joined the company in the last 6 months.",
    "prompt": "Find employees who joined the company in the last 6 months.",
    "explanation": "CURRENT_DATE minus a 6 month interval gives the cutoff date. Anyone hired on or after it joined in the last six months. In MySQL use DATE_SUB(CURDATE(), INTERVAL 6 MONTH).",
    "solutionSql": "SELECT *\nFROM employees\nWHERE hire_date >= CURRENT_DATE - INTERVAL '6 months';",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Dates",
    "tags": [
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q006",
    "number": 6,
    "title": "Retrieve all departments that currently have no assigned employees.",
    "prompt": "Retrieve all departments that currently have no assigned employees.",
    "explanation": "A LEFT JOIN keeps every department. Departments with no matching employee get NULL in the employee columns, and the WHERE clause keeps exactly those rows (an anti join). NOT EXISTS works equally well.",
    "solutionSql": "SELECT d.*\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.dept_id\nWHERE e.emp_id IS NULL;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Joins",
    "tags": [
      "joins"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q007",
    "number": 7,
    "title": "Write a query to calculate the median salary of all employees.",
    "prompt": "Write a query to calculate the median salary of all employees.",
    "explanation": "PERCENTILE_CONT(0.5) returns the middle value of the sorted salaries and averages the two middle values when the count is even. MySQL has no median function, so use ROW_NUMBER with a COUNT instead.",
    "solutionSql": "SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary) AS median_salary\nFROM employees;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q008",
    "number": 8,
    "title": "Calculate the running total of salaries partitioned by department.",
    "prompt": "Calculate the running total of salaries partitioned by department.",
    "explanation": "The window function restarts for each department (PARTITION BY) and adds salaries in hire order. Adding emp_id to the ORDER BY makes the order stable when two people share a hire date.",
    "solutionSql": "SELECT emp_id, dept_id, salary,\n       SUM(salary) OVER (PARTITION BY dept_id\n                         ORDER BY hire_date, emp_id) AS running_total\nFROM employees;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window",
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q009",
    "number": 9,
    "title": "Find the longest consecutive streak of daily logins for each user.",
    "prompt": "Find the longest consecutive streak of daily logins for each user.",
    "explanation": "This is the classic gaps-and-islands trick. For consecutive dates, the date minus its row number is the same constant, so each streak gets its own group value. Count the rows per group to get streak lengths, then take the maximum per user.",
    "solutionSql": "WITH d AS (\n  SELECT DISTINCT user_id, login_date FROM logins\n),\ng AS (\n  SELECT user_id, login_date,\n         login_date - (ROW_NUMBER() OVER (PARTITION BY user_id\n                                          ORDER BY login_date))::int AS grp\n  FROM d\n),\ns AS (\n  SELECT user_id, COUNT(*) AS streak\n  FROM g\n  GROUP BY user_id, grp\n)\nSELECT user_id, MAX(streak) AS longest_streak\nFROM s\nGROUP BY user_id;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window",
      "cte",
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q010",
    "number": 10,
    "title": "Write a recursive query to find the full reporting chain (hierarchy) for a given employee.",
    "prompt": "Write a recursive query to find the full reporting chain (hierarchy) for a given employee.",
    "explanation": "The first SELECT is the anchor row (the employee). The second SELECT repeatedly joins to the manager of the previous row until a row has no manager. level counts how far up the chain you are.",
    "solutionSql": "WITH RECURSIVE chain AS (\n  SELECT emp_id, name, manager_id, 1 AS level\n  FROM employees\n  WHERE emp_id = 101                -- the employee you start from\n  UNION ALL\n  SELECT e.emp_id, e.name, e.manager_id, c.level + 1\n  FROM employees e\n  JOIN chain c ON e.emp_id = c.manager_id\n)\nSELECT * FROM chain ORDER BY level;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Recursive Cte",
    "tags": [
      "recursive-cte",
      "cte",
      "joins"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q011",
    "number": 11,
    "title": "Retrieve the top 3 highest paid employees in every department.",
    "prompt": "Retrieve the top 3 highest paid employees in every department.",
    "explanation": "DENSE_RANK numbers salaries inside each department from highest to lowest without gaps, so people with equal pay share a rank. The outer query keeps ranks 1 to 3. Use ROW_NUMBER if you want exactly three rows per department.",
    "solutionSql": "SELECT *\nFROM (\n  SELECT e.*,\n         DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk\n  FROM employees e\n) t\nWHERE rnk <= 3;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q012",
    "number": 12,
    "title": "Find all users who made a purchase on their sign-up date.",
    "prompt": "Find all users who made a purchase on their sign-up date.",
    "explanation": "The join condition compares the date part of the order with the sign-up date, so only orders made on the sign-up day match. DISTINCT avoids repeating a customer who placed several orders that day.",
    "solutionSql": "SELECT DISTINCT c.customer_id, c.name\nFROM customers c\nJOIN orders o\n  ON o.customer_id = c.customer_id\n AND o.order_date::date = c.signup_date;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Joins",
    "tags": [
      "joins",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q013",
    "number": 13,
    "title": "List the names of employees whose names start with the letter 'A' and end with 'n'.",
    "prompt": "List the names of employees whose names start with the letter 'A' and end with 'n'.",
    "explanation": "In LIKE, % stands for any run of characters. 'A%n' therefore means starts with A, ends with n. LIKE is case sensitive in PostgreSQL; use ILIKE to ignore case.",
    "solutionSql": "SELECT name\nFROM employees\nWHERE name LIKE 'A%n';",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "Strings",
    "tags": [
      "strings"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q014",
    "number": 14,
    "title": "Find the total number of orders placed on weekends (Saturday and Sunday).",
    "prompt": "Find the total number of orders placed on weekends (Saturday and Sunday).",
    "explanation": "EXTRACT(DOW ...) returns the day number, where Sunday is 0 and Saturday is 6 in PostgreSQL. The query counts rows that fall on those two days. MySQL uses DAYOFWEEK, where Sunday is 1 and Saturday is 7.",
    "solutionSql": "SELECT COUNT(*) AS weekend_orders\nFROM orders\nWHERE EXTRACT(DOW FROM order_date) IN (0, 6);   -- 0 = Sunday, 6 = Saturday",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q015",
    "number": 15,
    "title": "Identify customers who have purchased every single product in the 'Electronics' category.",
    "prompt": "Identify customers who have purchased every single product in the 'Electronics' category.",
    "explanation": "This is a relational division. Count how many different Electronics products each customer bought and compare it with the total number of Electronics products. Customers whose count matches bought all of them.",
    "solutionSql": "SELECT o.customer_id\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN products p     ON p.product_id = oi.product_id\nWHERE p.category = 'Electronics'\nGROUP BY o customer id\nGROUP BY o.customer_id\nHAVING COUNT(DISTINCT p.product_id) =\n       (SELECT COUNT(*) FROM products WHERE category = 'Electronics');",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Joins",
    "tags": [
      "joins",
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q016",
    "number": 16,
    "title": "Write a query to perform a full outer join without using the FULL OUTER JOIN keyword.",
    "prompt": "Write a query to perform a full outer join without using the FULL OUTER JOIN keyword.",
    "explanation": "A full outer join is every row from the left table plus the right rows that found no match. The first query is the left join. The second adds only the right rows with no partner (a.id IS NULL), so nothing is counted twice.",
    "solutionSql": "SELECT a.id, a.val AS a_val, b.val AS b_val\nFROM table_a a\nLEFT JOIN table_b b ON a.id = b.id\nUNION ALL\nSELECT b.id, NULL, b.val\nFROM table_b b\nLEFT JOIN table_a a ON a.id = b.id\nWHERE a.id IS NULL;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Joins",
    "tags": [
      "joins"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q017",
    "number": 17,
    "title": "Find all employee-manager pairs who work in the same physical office location.",
    "prompt": "Find all employee-manager pairs who work in the same physical office location.",
    "explanation": "Another self join on manager_id. The extra condition keeps only pairs where the employee and the manager have the same office location.",
    "solutionSql": "SELECT e.name AS employee, m.name AS manager, e.office_location\nFROM employees e\nJOIN employees m ON e.manager_id = m.emp_id\nWHERE e.office_location = m.office_location;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Joins",
    "tags": [
      "joins"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q018",
    "number": 18,
    "title": "Retrieve the list of products that have never been sold.",
    "prompt": "Retrieve the list of products that have never been sold.",
    "explanation": "NOT EXISTS returns a product only when no order line refers to it. It is safe with NULLs and usually fast, because the database can stop at the first match.",
    "solutionSql": "SELECT p.*\nFROM products p\nWHERE NOT EXISTS (\n  SELECT 1 FROM order_items oi WHERE oi.product_id = p.product_id\n);",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Subquery",
    "tags": [
      "subquery"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q019",
    "number": 19,
    "title": "Write a query to find the common records between two tables without using INTERSECT.",
    "prompt": "Write a query to find the common records between two tables without using INTERSECT.",
    "explanation": "INTERSECT returns rows that are identical in both tables. An inner join on every column does the same job, and DISTINCT removes repeats. Add IS NOT DISTINCT FROM if the columns can hold NULL.",
    "solutionSql": "SELECT DISTINCT a.id, a.name\nFROM table_a a\nJOIN table_b b\n  ON a.id = b.id\n AND a.name = b.name;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Joins",
    "tags": [
      "joins"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q020",
    "number": 20,
    "title": "Find customers who bought 'Product A' but did not buy 'Product B'.",
    "prompt": "Find customers who bought 'Product A' but did not buy 'Product B'.",
    "explanation": "The CTE lists every customer and product they bought. The query picks customers who bought Product A and removes anyone found in the Product B list.",
    "solutionSql": "WITH bought AS (\n  SELECT o.customer_id, p.product_name\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  JOIN products p     ON p.product_id = oi.product_id\n)\nSELECT DISTINCT customer_id\nFROM bought\nWHERE product_name = 'Product A'\n  AND customer_id NOT IN (\n        SELECT customer_id FROM bought WHERE product_name = 'Product B');",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Cte",
    "tags": [
      "cte",
      "joins",
      "subquery"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q021",
    "number": 21,
    "title": "Write a query to cross join two tables and explain a scenario where this is practically useful.",
    "prompt": "Write a query to cross join two tables and explain a scenario where this is practically useful.",
    "explanation": "A cross join pairs every row of one table with every row of the other. Practical use: a clothing store has 4 sizes and 5 colours, and a cross join creates all 20 product variants (SKUs) in one query. It is also used to build a calendar grid of every store and every date before filling in sales.",
    "solutionSql": "SELECT s.size, c.color\nFROM sizes s\nCROSS JOIN colors c;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Joins",
    "tags": [
      "joins"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q022",
    "number": 22,
    "title": "Find all pairs of employees who share the same hire date.",
    "prompt": "Find all pairs of employees who share the same hire date.",
    "explanation": "Joining the table to itself on hire_date finds matching people. The condition a.emp_id < b.emp_id removes pairs of a person with themselves and stops each pair appearing twice in reverse order.",
    "solutionSql": "SELECT a.name AS emp_1, b.name AS emp_2, a.hire_date\nFROM employees a\nJOIN employees b\n  ON a.hire_date = b.hire_date\n AND a.emp_id < b.emp_id;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Joins",
    "tags": [
      "joins",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q023",
    "number": 23,
    "title": "Retrieve the department name and the total salary spend, including departments with 0 spend.",
    "prompt": "Retrieve the department name and the total salary spend, including departments with 0 spend.",
    "explanation": "LEFT JOIN keeps departments that have no employees. Their SUM is NULL, and COALESCE turns it into 0.",
    "solutionSql": "SELECT d.dept_name, COALESCE(SUM(e.salary), 0) AS total_salary\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.dept_id\nGROUP BY d.dept_name;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Joins",
    "tags": [
      "joins",
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q024",
    "number": 24,
    "title": "List the top 5 most frequently bought product pairs (items bought together in the same order).",
    "prompt": "List the top 5 most frequently bought product pairs (items bought together in the same order).",
    "explanation": "Joining order_items to itself on order_id lists every two products in the same order. The condition product_1 < product_2 keeps each pair once. Group, count and sort to get the five most common.",
    "solutionSql": "SELECT a.product_id AS product_1, b.product_id AS product_2, COUNT(*) AS times_to\nFROM order_items a\nJOIN order_items b\n  ON a.order_id = b.order_id\n AND a.product_id < b.product_id\nGROUP BY a.product_id, b.product_id\nORDER BY times_together DESC\nLIMIT 5;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Joins",
    "tags": [
      "joins",
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q025",
    "number": 25,
    "title": "Find the supplier who supplies the maximum number of distinct products.",
    "prompt": "Find the supplier who supplies the maximum number of distinct products.",
    "explanation": "Count the distinct products per supplier, sort from high to low and take the first row. If ties matter, use RANK() instead of LIMIT 1.",
    "solutionSql": "SELECT supplier_id, COUNT(DISTINCT product_id) AS product_count\nFROM products\nGROUP BY supplier_id\nORDER BY product_count DESC\nLIMIT 1;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "Aggregation",
    "tags": [
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q026",
    "number": 26,
    "title": "Find the average salary of employees, excluding the highest and lowest salaries.",
    "prompt": "Find the average salary of employees, excluding the highest and lowest salaries.",
    "explanation": "The subqueries find the highest and lowest salary. The outer query averages only the salaries strictly between them, so every row equal to the highest or lowest value is excluded.",
    "solutionSql": "SELECT AVG(salary) AS avg_salary_trimmed\nFROM employees\nWHERE salary < (SELECT MAX(salary) FROM employees)\n  AND salary > (SELECT MIN(salary) FROM employees);",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q027",
    "number": 27,
    "title": "Write a query to find the department with the highest average salary.",
    "prompt": "Write a query to find the department with the highest average salary.",
    "explanation": "Average the salary for each department, sort descending and keep the first row.",
    "solutionSql": "SELECT dept_id, AVG(salary) AS avg_salary\nFROM employees\nGROUP BY dept_id\nORDER BY avg_salary DESC\nLIMIT 1;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q028",
    "number": 28,
    "title": "Calculate the percentage of total company revenue contributed by each region.",
    "prompt": "Calculate the percentage of total company revenue contributed by each region.",
    "explanation": "SUM(amount) is each region's revenue. SUM(SUM(amount)) OVER () is a window function over the grouped result that returns the company total, so the division gives each region's share.",
    "solutionSql": "SELECT region,\n       SUM(amount) AS revenue,\n       ROUND(100.0 * SUM(amount) / SUM(SUM(amount)) OVER (), 2) AS pct_of_total\nFROM orders\nGROUP BY region;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window",
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q029",
    "number": 29,
    "title": "Find the day of the week that has the highest average order volume.",
    "prompt": "Find the day of the week that has the highest average order volume.",
    "explanation": "First count orders per calendar day. Then average those daily counts for each weekday name and pick the weekday with the highest average.",
    "solutionSql": "WITH daily AS (\n  SELECT order_date::date AS d, COUNT(*) AS n\n  FROM orders\n  GROUP BY 1\n)\nSELECT TRIM(TO_CHAR(d, 'Day')) AS weekday, AVG(n) AS avg_orders\nFROM daily\nGROUP BY 1\nORDER BY avg_orders DESC\nLIMIT 1;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Cte",
    "tags": [
      "cte",
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q030",
    "number": 30,
    "title": "Write a query to pivot rows into columns (e.g., monthly sales data into 12 month columns).",
    "prompt": "Write a query to pivot rows into columns (e.g., monthly sales data into 12 month columns).",
    "explanation": "Each CASE expression sends revenue into one month column and leaves the others empty, and SUM adds them up per product. This portable conditional aggregation works in every database.",
    "solutionSql": "SELECT product_id,\n  SUM(CASE WHEN EXTRACT(MONTH FROM sale_date) = 1  THEN revenue END) AS jan,\n  SUM(CASE WHEN EXTRACT(MONTH FROM sale_date) = 2  THEN revenue END) AS feb,\n  SUM(CASE WHEN EXTRACT(MONTH FROM sale_date) = 3  THEN revenue END) AS mar,\n  SUM(CASE WHEN EXTRACT(MONTH FROM sale_date) = 4  THEN revenue END) AS apr,\n  SUM(CASE WHEN EXTRACT(MONTH FROM sale_date) = 5  THEN revenue END) AS may,\n  SUM(CASE WHEN EXTRACT(MONTH FROM sale_date) = 6  THEN revenue END) AS jun,\n  SUM(CASE WHEN EXTRACT(MONTH FROM sale_date) = 7  THEN revenue END) AS jul,\n  SUM(CASE WHEN EXTRACT(MONTH FROM sale_date) = 8  THEN revenue END) AS aug,\n  SUM(CASE WHEN EXTRACT(MONTH FROM sale_date) = 9  THEN revenue END) AS sep,\n  SUM(CASE WHEN EXTRACT(MONTH FROM sale_date) = 10 THEN revenue END) AS oct,\n  SUM(CASE WHEN EXTRACT(MONTH FROM sale_date) = 11 THEN revenue END) AS nov,\n  SUM(CASE WHEN EXTRACT(MONTH FROM sale_date) = 12 THEN revenue END) AS dec\nFROM sales\nGROUP BY product_id;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "dates",
      "advanced"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q031",
    "number": 31,
    "title": "Find the mode (most frequent value) of the 'rating' column in the reviews table.",
    "prompt": "Find the mode (most frequent value) of the 'rating' column in the reviews table.",
    "explanation": "MODE() is the most frequent value. The portable version counts each rating and takes the one with the highest count.",
    "solutionSql": "SELECT MODE() WITHIN GROUP (ORDER BY rating) AS rating_mode\nFROM reviews;\n-- portable version\nSELECT rating\nFROM reviews\nGROUP BY rating\nORDER BY COUNT(*) DESC\nLIMIT 1;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "Aggregation",
    "tags": [
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q032",
    "number": 32,
    "title": "Calculate the year-over-year (YoY) growth rate in sales revenue.",
    "prompt": "Calculate the year-over-year (YoY) growth rate in sales revenue.",
    "explanation": "Revenue is totalled per year. LAG() fetches the previous year's revenue on the same row, and (current minus previous) divided by previous is the growth rate. The first year has no previous value, so it shows NULL.",
    "solutionSql": "WITH y AS (\n  SELECT EXTRACT(YEAR FROM sale_date) AS yr, SUM(revenue) AS rev\n  FROM sales\n  GROUP BY 1\n)\nSELECT yr, rev,\n       ROUND(100.0 * (rev - LAG(rev) OVER (ORDER BY yr))\n                   / LAG(rev) OVER (ORDER BY yr), 2) AS yoy_growth_pct\nFROM y;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window",
      "cte",
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q033",
    "number": 33,
    "title": "Find all products whose price is above the average price of products in their respective category.",
    "prompt": "Find all products whose price is above the average price of products in their respective category.",
    "explanation": "The subquery is correlated: it runs for each product and averages the prices in that product's own category. The product is kept when its price is higher.",
    "solutionSql": "SELECT p.*\nFROM products p\nWHERE p.price > (SELECT AVG(price)\n                 FROM products\n                 WHERE category = p.category);",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q034",
    "number": 34,
    "title": "Write a query to find the moving average of sales over a 7-day window.",
    "prompt": "Write a query to find the moving average of sales over a 7-day window.",
    "explanation": "The window frame covers the current row and the 6 rows before it, 7 days in total, and AVG is taken over that frame. It assumes one row per date.",
    "solutionSql": "SELECT sale_date, revenue,\n       AVG(revenue) OVER (ORDER BY sale_date\n                          ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS ma_7d\nFROM daily_sales;      -- one row per date: sale_date, revenue",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window",
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q035",
    "number": 35,
    "title": "Identify departments where the total salary spend exceeds $1,000,000.",
    "prompt": "Identify departments where the total salary spend exceeds $1,000,000.",
    "explanation": "Salaries are added up per department, and HAVING keeps only departments whose total is above 1,000,000.",
    "solutionSql": "SELECT dept_id, SUM(salary) AS total_salary\nFROM employees\nGROUP BY dept_id\nHAVING SUM(salary) > 1000000;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "Aggregation",
    "tags": [
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q036",
    "number": 36,
    "title": "Write a query to extract the domain name from an email address column.",
    "prompt": "Write a query to extract the domain name from an email address column.",
    "explanation": "SPLIT_PART cuts the text at '@' and returns the second piece, which is the domain.",
    "solutionSql": "SELECT email, SPLIT_PART(email, '@', 2) AS domain\nFROM employees;\n-- MySQL: SUBSTRING_INDEX(email, '@', -1)",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "Strings",
    "tags": [
      "strings"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q037",
    "number": 37,
    "title": "Find all employees whose phone numbers do not match a specific regex pattern (e.g., xxx-xxx-xxxx).",
    "prompt": "Find all employees whose phone numbers do not match a specific regex pattern (e.g., xxx-xxx-xxxx).",
    "explanation": "!~ means does not match this regular expression. The pattern says three digits, a dash, three digits, a dash and four digits, from the start to the end of the text.",
    "solutionSql": "SELECT *\nFROM employees\nWHERE phone !~ '^\\d{3}-\\d{3}-\\d{4}$';",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "General",
    "tags": [
      "general"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q038",
    "number": 38,
    "title": "Concatenate all employee names in a department into a single comma- separated string.",
    "prompt": "Concatenate all employee names in a department into a single comma- separated string.",
    "explanation": "STRING_AGG joins the names of each group into one text value using the separator ', '. ORDER BY inside it keeps the names alphabetical.",
    "solutionSql": "SELECT dept_id, STRING_AGG(name, ', ' ORDER BY name) AS employees\nFROM employees\nGROUP BY dept_id;\n-- MySQL: GROUP_CONCAT(name ORDER BY name SEPARATOR ', ')",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "strings"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q039",
    "number": 39,
    "title": "Write a query to reverse a string value in a specific column.",
    "prompt": "Write a query to reverse a string value in a specific column.",
    "explanation": "REVERSE returns the characters of the value in opposite order. SQL Server and MySQL also have REVERSE.",
    "solutionSql": "SELECT name, REVERSE(name) AS reversed_name\nFROM employees;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "Strings",
    "tags": [
      "strings"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q040",
    "number": 40,
    "title": "Find the length of the longest employee name in the company.",
    "prompt": "Find the length of the longest employee name in the company.",
    "explanation": "LENGTH gives the character count of each name and MAX picks the largest. SQL Server uses LEN.",
    "solutionSql": "SELECT MAX(LENGTH(name)) AS longest_name_length\nFROM employees;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "Aggregation",
    "tags": [
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q041",
    "number": 41,
    "title": "Extract the first name and last name from a 'Full Name' column.",
    "prompt": "Extract the first name and last name from a 'Full Name' column.",
    "explanation": "The first name is everything before the first space. The last name is everything after it, found with POSITION. This keeps names such as \"Mary Ann Smith\" sensible: first is Mary, last is Ann Smith.",
    "solutionSql": "SELECT full_name,\n       SPLIT_PART(full_name, ' ', 1) AS first_name,\n       SUBSTRING(full_name FROM POSITION(' ' IN full_name) + 1) AS last_name\nFROM people;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "Strings",
    "tags": [
      "strings"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q042",
    "number": 42,
    "title": "Write a query to find words in a text column that contain consecutive repeating letters.",
    "prompt": "Write a query to find words in a text column that contain consecutive repeating letters.",
    "explanation": "The regular expression captures one letter in a group, then \\1 asks for the same letter again right after it. That matches words like \"book\" or \"coffee\". To list only the words, use regexp_matches.",
    "solutionSql": "SELECT *\nFROM docs\nWHERE body ~ '([A-Za-z])\\1';      -- a letter followed by the same letter",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "General",
    "tags": [
      "general"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q043",
    "number": 43,
    "title": "Replace all occurrences of the word 'Inc.' with 'Incorporated' in the company_name column.",
    "prompt": "Replace all occurrences of the word 'Inc.' with 'Incorporated' in the company_name column.",
    "explanation": "REPLACE swaps every occurrence of the first text with the second. The SELECT only shows the result, and the UPDATE saves it.",
    "solutionSql": "SELECT REPLACE(company_name, 'Inc.', 'Incorporated') AS company_name\nFROM companies;\n-- to change the stored data\nUPDATE companies\nSET company_name = REPLACE(company_name, 'Inc.', 'Incorporated');",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Dates",
    "tags": [
      "dates",
      "dml"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q044",
    "number": 44,
    "title": "Write a query to find rows where a JSON column contains a specific key- value pair.",
    "prompt": "Write a query to find rows where a JSON column contains a specific key- value pair.",
    "explanation": "The @> operator means \"contains\", so the row matches when the JSON includes that key and value. ->> extracts one key as text so you can compare it. MySQL uses JSON_EXTRACT or ->>.",
    "solutionSql": "-- jsonb column named payload\nSELECT *\nFROM events\nWHERE payload @> '{\"status\": \"active\"}';\n-- single key as text\nSELECT * FROM events WHERE payload ->> 'status' = 'active';",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Json",
    "tags": [
      "json"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q045",
    "number": 45,
    "title": "Convert a comma-separated string in a single row into multiple rows.",
    "prompt": "Convert a comma-separated string in a single row into multiple rows.",
    "explanation": "STRING_TO_ARRAY cuts the text at each comma, and UNNEST turns every array element into its own row, keeping the id. TRIM removes spaces around each value.",
    "solutionSql": "SELECT i.id, TRIM(tag) AS tag\nFROM items i,\n     UNNEST(STRING_TO_ARRAY(i.tags, ',')) AS tag;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "Strings",
    "tags": [
      "strings"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q046",
    "number": 46,
    "title": "Find the number of business days (excluding weekends) between two dates.",
    "prompt": "Find the number of business days (excluding weekends) between two dates.",
    "explanation": "Generate every date in the range, then count only those whose ISO weekday number is 1 to 5. Public holidays are not removed.",
    "solutionSql": "SELECT COUNT(*) AS business_days\nFROM generate_series('2024-01-01'::date, '2024-01-31'::date, INTERVAL '1 day') AS\nWHERE EXTRACT(ISODOW FROM d) < 6;      -- 1 = Monday ... 7 = Sunday",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q047",
    "number": 47,
    "title": "Retrieve the last day of the current month.",
    "prompt": "Retrieve the last day of the current month.",
    "explanation": "Truncate today to the first day of the month, add one month, then step back one day. That is always the last day, whatever the month length.",
    "solutionSql": "SELECT (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month - 1 day')::date AS \n-- MySQL: SELECT LAST_DAY(CURDATE());",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Dates",
    "tags": [
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q048",
    "number": 48,
    "title": "Write a query to find overlapping date ranges (e.g., booking dates for a hotel room).",
    "prompt": "Write a query to find overlapping date ranges (e.g., booking dates for a hotel room).",
    "explanation": "Two ranges overlap exactly when each one starts before the other ends. The join compares bookings for the same room, and a.booking_id < b.booking_id lists each overlapping pair once.",
    "solutionSql": "SELECT a.booking_id AS booking_1, b.booking_id AS booking_2, a.room_id\nFROM bookings a\nJOIN bookings b\n  ON a.room_id = b.room_id\n AND a.booking_id < b.booking_id\n AND a.start_date < b.end_date\n AND b.start_date < a.end_date;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Joins",
    "tags": [
      "joins",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q049",
    "number": 49,
    "title": "Find customers who made their second purchase within 30 days of their first purchase.",
    "prompt": "Find customers who made their second purchase within 30 days of their first purchase.",
    "explanation": "ROW_NUMBER marks each customer's orders as 1st, 2nd and so on. The query joins the 1st and 2nd order and keeps customers where the gap is 30 days or less.",
    "solutionSql": "WITH r AS (\n  SELECT customer_id, order_date,\n         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS rn\n  FROM orders\n)\nSELECT f.customer_id\nFROM r f\nJOIN r s ON s.customer_id = f.customer_id AND f.rn = 1 AND s.rn = 2\nWHERE s.order_date <= f.order_date + INTERVAL '30 days';",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window",
      "cte",
      "joins"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q050",
    "number": 50,
    "title": "Calculate the exact age of an employee in years, months, and days based on their birthdate.",
    "prompt": "Calculate the exact age of an employee in years, months, and days based on their birthdate.",
    "explanation": "AGE() returns the exact gap between two dates as years, months and days, and EXTRACT pulls out each part.",
    "solutionSql": "SELECT name,\n       EXTRACT(YEAR  FROM AGE(CURRENT_DATE, birthdate)) AS years,\n       EXTRACT(MONTH FROM AGE(CURRENT_DATE, birthdate)) AS months,\n       EXTRACT(DAY   FROM AGE(CURRENT_DATE, birthdate)) AS days\nFROM employees;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Dates",
    "tags": [
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q051",
    "number": 51,
    "title": "Find all orders placed in the last 15 minutes.",
    "prompt": "Find all orders placed in the last 15 minutes.",
    "explanation": "NOW() minus 15 minutes gives the cutoff time. Orders at or after it are the recent ones. order_date must be a timestamp, not just a date.",
    "solutionSql": "SQL Copy\nSELECT *\nFROM orders\nWHERE order_date >= NOW() - INTERVAL '15 minutes';",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Dates",
    "tags": [
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q052",
    "number": 52,
    "title": "Group sales data by financial quarters (Q1, Q2, Q3, Q4).",
    "prompt": "Group sales data by financial quarters (Q1, Q2, Q3, Q4).",
    "explanation": "EXTRACT(QUARTER ...) returns 1 to 4 for calendar quarters, and the Q prefix labels them. If your financial year starts in April, as in many Indian companies, shift the date first, for example sale_date - INTERVAL '3 months'.",
    "solutionSql": "SELECT 'Q' || EXTRACT(QUARTER FROM sale_date) AS quarter,\n       SUM(revenue) AS revenue\nFROM sales\nGROUP BY 1\nORDER BY 1;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q053",
    "number": 53,
    "title": "Identify users who have been inactive for more than 90 consecutive days.",
    "prompt": "Identify users who have been inactive for more than 90 consecutive days.",
    "explanation": "The first part finds users with a gap of more than 90 days between two logins. The second part finds users whose latest login is more than 90 days ago, meaning they are inactive right now. UNION combines both lists.",
    "solutionSql": "WITH g AS (\n  SELECT user_id, login_date,\n         LAG(login_date) OVER (PARTITION BY user_id ORDER BY login_date) AS prev\n  FROM logins\n)\nSELECT DISTINCT user_id FROM g WHERE login_date - prev > 90\nUNION\nSELECT user_id FROM logins\nGROUP BY user_id\nHAVING CURRENT_DATE - MAX(login_date) > 90;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window",
      "cte",
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q054",
    "number": 54,
    "title": "Find the average time difference between a customer's first and last order.",
    "prompt": "Find the average time difference between a customer's first and last order.",
    "explanation": "The inner query finds each customer's first and last order. Subtracting gives the span, and AVG averages the spans across customers.",
    "solutionSql": "SELECT AVG(last_order - first_order) AS avg_time_between\nFROM (\n  SELECT customer_id,\n         MIN(order_date) AS first_order,\n         MAX(order_date) AS last_order\n  FROM orders\n  GROUP BY customer_id\n) t;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q055",
    "number": 55,
    "title": "Write a query to generate a series of all dates between '2024-01-01' and '2024- 12-31'.",
    "prompt": "Write a query to generate a series of all dates between '2024-01-01' and '2024- 12-31'.",
    "explanation": "generate_series produces one row per day between the two dates (366 rows, since 2024 is a leap year). In MySQL or SQL Server use a recursive CTE.",
    "solutionSql": "SELECT d::date AS day\nFROM generate_series('2024-01-01'::date, '2024-12-31'::date, INTERVAL '1 day') AS",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Dates",
    "tags": [
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q056",
    "number": 56,
    "title": "Calculate the cumulative distribution (CUME_DIST) of employee salaries.",
    "prompt": "Calculate the cumulative distribution (CUME_DIST) of employee salaries.",
    "explanation": "CUME_DIST is the share of employees whose salary is less than or equal to this row's salary. The highest salary always gets 1.0.",
    "solutionSql": "SELECT name, salary,\n       CUME_DIST() OVER (ORDER BY salary) AS cume_dist\nFROM employees;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q057",
    "number": 57,
    "title": "Write a query to rank employees by salary, but ensure ties receive the same rank without skipping numbers (DENSE_RANK).",
    "prompt": "Write a query to rank employees by salary, but ensure ties receive the same rank without skipping numbers (DENSE_RANK).",
    "explanation": "With DENSE_RANK, equal salaries share a rank and the next rank is the very next number: 1, 1, 2, 3. RANK would give 1, 1, 3, 4.",
    "solutionSql": "SELECT name, salary,\n       DENSE_RANK() OVER (ORDER BY salary DESC) AS salary_rank\nFROM employees;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q058",
    "number": 58,
    "title": "Find the difference in sales between the current month and the previous month using LAG().",
    "prompt": "Find the difference in sales between the current month and the previous month using LAG().",
    "explanation": "Sales are totalled per month. LAG(rev) reads the previous month's total on the same row, so subtracting gives the month-over-month change. The first month shows NULL.",
    "solutionSql": "WITH m AS (\n  SELECT DATE_TRUNC('month', sale_date) AS month, SUM(revenue) AS rev\n  FROM sales\n  GROUP BY 1\n)\nSELECT month, rev,\n       rev - LAG(rev) OVER (ORDER BY month) AS change_vs_prev_month\nFROM m;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window",
      "cte",
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q059",
    "number": 59,
    "title": "Calculate the percentage contribution of each product to its category's total sales.",
    "prompt": "Calculate the percentage contribution of each product to its category's total sales.",
    "explanation": "Revenue is totalled per product. The window SUM(...) OVER (PARTITION BY category) adds the products of each category together, so the division gives each product's share of its category.",
    "solutionSql": "SELECT p.category, p.product_id,\n       SUM(s.revenue) AS product_sales,\n       ROUND(100.0 * SUM(s.revenue)\n             / SUM(SUM(s.revenue)) OVER (PARTITION BY p.category), 2) AS pct_of_c\nFROM sales s\nJOIN products p ON p.product_id = s.product_id\nGROUP BY p.category, p.product_id;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window",
      "joins",
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q060",
    "number": 60,
    "title": "Find the Nth percentile of response times for web requests.",
    "prompt": "Find the Nth percentile of response times for web requests.",
    "explanation": "PERCENTILE_CONT(0.95) returns the value below which 95% of response times fall, interpolating between values when needed. Use PERCENTILE_DISC for an actual observed value.",
    "solutionSql": "SELECT PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY response_ms) AS p95\nFROM web_requests;       -- change 0.95 to any Nth percentile / 100",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q061",
    "number": 61,
    "title": "Identify the first product purchased by each customer.",
    "prompt": "Identify the first product purchased by each customer.",
    "explanation": "Rows are sorted by customer and then by date, and DISTINCT ON keeps the first row of each customer, which is the earliest purchase. In other databases use ROW_NUMBER() and keep row 1.",
    "solutionSql": "SELECT DISTINCT ON (o.customer_id)\n       o.customer_id, oi.product_id, o.order_date\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nORDER BY o.customer_id, o.order_date, oi.product_id;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Joins",
    "tags": [
      "joins",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q062",
    "number": 62,
    "title": "Find the last non-null value in a time-series dataset (forward fill).",
    "prompt": "Find the last non-null value in a time-series dataset (forward fill).",
    "explanation": "COUNT(value) ignores NULLs, so the running count only goes up when a real value appears. Rows from one real value up to the next NULLs share a group number, and FIRST_VALUE copies that real value down. Oracle and SQL Server 2022 can use LAST_VALUE(... IGNORE NULLS).",
    "solutionSql": "WITH g AS (\n  SELECT ts, value,\n COUNT(value) OVER (ORDER BY ts) AS grp grows only on non null va\n         COUNT(value) OVER (ORDER BY ts) AS grp      -- grows only on non-null va\n  FROM readings\n)\nSELECT ts, value,\n       FIRST_VALUE(value) OVER (PARTITION BY grp ORDER BY ts) AS filled_value\nFROM g;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window",
      "cte",
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q063",
    "number": 63,
    "title": "Assign a unique sequential number to each row within a department, ordered by hire date.",
    "prompt": "Assign a unique sequential number to each row within a department, ordered by hire date.",
    "explanation": "ROW_NUMBER restarts at 1 in each department and counts up in hire date order. Unlike RANK, it never repeats a number.",
    "solutionSql": "SELECT emp_id, dept_id, hire_date,\n       ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY hire_date, emp_id) AS seq\nFROM employees;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q064",
    "number": 64,
    "title": "Calculate the 30-day rolling sum of daily active users.",
    "prompt": "Calculate the 30-day rolling sum of daily active users.",
    "explanation": "The window covers the current date and the 29 days before it, 30 days in all. A RANGE frame by interval uses real dates, so missing days do not shift the window.",
    "solutionSql": "SELECT activity_date, dau,\n       SUM(dau) OVER (ORDER BY activity_date\n                      RANGE BETWEEN INTERVAL '29 days' PRECEDING AND CURRENT ROW)\nFROM daily_active_users;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window",
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q065",
    "number": 65,
    "title": "Find the difference between an employee's salary and the highest salary in their department.",
    "prompt": "Find the difference between an employee's salary and the highest salary in their department.",
    "explanation": "MAX(salary) OVER (PARTITION BY dept_id) puts the department's top salary on every row of that department, without collapsing the rows. Subtracting the employee's own salary gives the gap.",
    "solutionSql": "SELECT name, dept_id, salary,\n       MAX(salary) OVER (PARTITION BY dept_id) - salary AS gap_to_top\nFROM employees;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window",
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q066",
    "number": 66,
    "title": "Write a query to delete duplicate rows from a table using a CTE.",
    "prompt": "Write a query to delete duplicate rows from a table using a CTE.",
    "explanation": "Rows with the same email are numbered 1, 2, 3 and so on. Row 1 is the one to keep, so every row numbered above 1 is a duplicate and gets deleted. Always run the CTE as a SELECT first to check what will be removed.",
    "solutionSql": "WITH d AS (\n  SELECT ctid,\n         ROW_NUMBER() OVER (PARTITION BY email ORDER BY emp_id) AS rn\n  FROM employees\n)\nDELETE FROM employees\nWHERE ctid IN (SELECT ctid FROM d WHERE rn > 1);\n-- ctid is PostgreSQL's physical row id; in other databases use the primary key",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window",
      "cte",
      "subquery"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q067",
    "number": 67,
    "title": "Find the employees whose salary is higher than the average salary of any other department.",
    "prompt": "Find the employees whose salary is higher than the average salary of any other department.",
    "explanation": "For each employee, the subquery produces the average salary of every other department. salary > ANY means the salary is above at least one of those averages. Replace ANY with ALL if you need it above all of them.",
    "solutionSql": "SELECT e.*\nFROM employees e\nWHERE e.salary > ANY (\n  SELECT AVG(salary)\n  FROM employees\n  WHERE dept_id <> e.dept_id\n  GROUP BY dept_id\n);\n-- use ALL instead of ANY to beat every other department's average",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q068",
    "number": 68,
    "title": "Use a CTE to find the 5th highest salary.",
    "prompt": "Use a CTE to find the 5th highest salary.",
    "explanation": "The CTE ranks distinct salary levels from highest to lowest. Keeping rank 5 returns the fifth highest salary. Change 5 to any N.",
    "solutionSql": "WITH r AS (\n  SELECT salary,\n         DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk\n  FROM employees\n)\nSELECT DISTINCT salary AS fifth_highest\nFROM r\nWHERE rnk = 5;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window",
      "cte"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q069",
    "number": 69,
    "title": "Write a query to find managers who manage at least 3 employees.",
    "prompt": "Write a query to find managers who manage at least 3 employees.",
    "explanation": "Employees are grouped by their manager and counted, and HAVING keeps managers with three or more direct reports. Join to employees afterwards if you need the manager's name.",
    "solutionSql": "SELECT manager_id, COUNT(*) AS direct_reports\nFROM employees\nWHERE manager_id IS NOT NULL\nGROUP BY manager_id\nHAVING COUNT(*) >= 3;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q070",
    "number": 70,
    "title": "Find the customers who have placed an order greater than the average order value of all customers.",
    "prompt": "Find the customers who have placed an order greater than the average order value of all customers.",
    "explanation": "The subquery gives the average order value across all orders. Any customer with at least one order above it is returned once, thanks to DISTINCT.",
    "solutionSql": "SELECT DISTINCT customer_id\nFROM orders\nWHERE amount > (SELECT AVG(amount) FROM orders);",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q071",
    "number": 71,
    "title": "Write a query using correlated subquery to find the latest order for each customer.",
    "prompt": "Write a query using correlated subquery to find the latest order for each customer.",
    "explanation": "The subquery is correlated: for each order it looks up the newest order date of the same customer, and the order is kept only if its date equals that. If a customer has two orders with the same latest timestamp, both rows are returned.",
    "solutionSql": "SELECT o.*\nFROM orders o\nWHERE o.order_date = (SELECT MAX(o2.order_date)\n                      FROM orders o2\n                      WHERE o2.customer_id = o.customer_id);",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "subquery",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q072",
    "number": 72,
    "title": "Identify products that have a higher price than all products in the 'Accessories' category.",
    "prompt": "Identify products that have a higher price than all products in the 'Accessories' category.",
    "explanation": "price > ALL means the price is higher than every Accessories price, which is the same as being higher than the most expensive one. If the Accessories list is empty, ALL is true for every product.",
    "solutionSql": "SELECT *\nFROM products\nWHERE price > ALL (SELECT price\n                   FROM products\n                   WHERE category = 'Accessories');",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "General",
    "tags": [
      "general"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q073",
    "number": 73,
    "title": "Use a recursive CTE to generate the Fibonacci sequence up to 10 numbers.",
    "prompt": "Use a recursive CTE to generate the Fibonacci sequence up to 10 numbers.",
    "explanation": "Each row carries two consecutive Fibonacci numbers (a and b). The next row shifts them forward: the new a is b and the new b is a + b. The WHERE n < 10 stops the recursion at ten numbers (0, 1, 1, 2, 3, 5, 8, 13, 21, 34).",
    "solutionSql": "WITH RECURSIVE fib(n, a, b) AS (\n  SELECT 1, 0::bigint, 1::bigint\n  UNION ALL\n  SELECT n + 1, b, a + b\n  FROM fib\n  WHERE n < 10\n)\nSELECT n, a AS fibonacci_number\nFROM fib;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Recursive Cte",
    "tags": [
      "recursive-cte",
      "cte"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q074",
    "number": 74,
    "title": "Find all employees who do not belong to the top 3 highest- spending departments.",
    "prompt": "Find all employees who do not belong to the top 3 highest- spending departments.",
    "explanation": "The CTE finds the three departments with the largest salary totals. The main query returns everyone whose department is not in that list.",
    "solutionSql": "WITH top3 AS (\n  SELECT dept_id\n  FROM employees\n  GROUP BY dept_id\n  ORDER BY SUM(salary) DESC\n  LIMIT 3\n)\nSELECT *\nFROM employees\nWHERE dept_id NOT IN (SELECT dept_id FROM top3);",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Cte",
    "tags": [
      "cte",
      "aggregation",
      "subquery"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q075",
    "number": 75,
    "title": "Write a query to find the user who invited the most active users using multiple CTEs.",
    "prompt": "Write a query to find the user who invited the most active users using multiple CTEs.",
    "explanation": "Step one keeps active users who were invited by someone. Step two counts those per inviter. Step three finds the highest count, and the final query returns the inviter or inviters who match it.",
    "solutionSql": "( id i it d b i ti )\n-- users(user_id, invited_by, is_active)\nWITH active AS (\n  SELECT user_id, invited_by\n  FROM users\n  WHERE is_active AND invited_by IS NOT NULL\n),\ncnt AS (\n  SELECT invited_by, COUNT(*) AS active_invitees\n  FROM active\n  GROUP BY invited_by\n),\nmx AS (\n  SELECT MAX(active_invitees) AS m FROM cnt\n)\nSELECT invited_by AS user_id, active_invitees\nFROM cnt, mx\nWHERE active_invitees = m;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Cte",
    "tags": [
      "cte",
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q076",
    "number": 76,
    "title": "Write a query to swap the values of two columns in a table without using a temporary variable.",
    "prompt": "Write a query to swap the values of two columns in a table without using a temporary variable.",
    "explanation": "In standard SQL, every expression on the right side of SET is evaluated against the original row before any column is changed. That is why both columns can be swapped in one statement with no temporary variable.",
    "solutionSql": "UPDATE t\nSET a = b,\n    b = a;\n-- PostgreSQL and SQL Server read the old values for both assignments.\n-- MySQL assigns left to right, so there use:  SET a = (@x := a), a = b, b = @x",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Dates",
    "tags": [
      "dates",
      "dml"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q077",
    "number": 77,
    "title": "Update the salary of employees: increase by 10% if < 50k, 5% if >= 50k using a single UPDATE statement.",
    "prompt": "Update the salary of employees: increase by 10% if < 50k, 5% if >= 50k using a single UPDATE statement.",
    "explanation": "CASE chooses the multiplier for each row inside one UPDATE, so every row is changed once with the right rate. Two separate updates could raise someone twice, for example 49,000 becoming 53,900 and then 56,595.",
    "solutionSql": "UPDATE employees\nSET salary = CASE\n               WHEN salary < 50000 THEN salary * 1.10\n               ELSE salary * 1.05\n             END;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Dates",
    "tags": [
      "dates",
      "dml"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q078",
    "number": 78,
    "title": "Write a query to find 'gaps' in a sequence of sequential IDs.",
    "prompt": "Write a query to find 'gaps' in a sequence of sequential IDs.",
    "explanation": "LEAD brings the next id onto the current row. If the next id is more than one above the current one, the numbers between them are missing, from id + 1 to next_id - 1.",
    "solutionSql": "SELECT id + 1 AS gap_start, next_id - 1 AS gap_end\nFROM (\n  SELECT id, LEAD(id) OVER (ORDER BY id) AS next_id\n  FROM seq\n) t\nWHERE next_id - id > 1;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q079",
    "number": 79,
    "title": "Identify 'islands' of consecutive dates where the stock price increased.",
    "prompt": "Identify 'islands' of consecutive dates where the stock price increased.",
    "explanation": "Every row is flagged as up when the price is higher than the day before. Among the up days only, the overall row number minus the running row number stays constant inside an unbroken run, so it identifies each island.",
    "solutionSql": "WITH x AS (\n  SELECT trade_date,\n         ROW_NUMBER() OVER (ORDER BY trade_date) AS rn,\n         close_price > LAG(close_price) OVER (ORDER BY trade_date) AS up\n  FROM stock_prices\n),\ng AS (\n  SELECT trade_date,\n         rn - ROW_NUMBER() OVER (ORDER BY trade_date) AS grp\n  FROM x\n  WHERE up\n)\nSELECT MIN(trade_date) AS start_date,\n       MAX(trade_date) AS end_date,\n COUNT(*) AS days up\n       COUNT(*)        AS days_up\nFROM g\nGROUP BY grp;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Window",
    "tags": [
      "window",
      "cte",
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q080",
    "number": 80,
    "title": "Determine if two tables have the exact same data (row for row).",
    "prompt": "Determine if two tables have the exact same data (row for row).",
    "explanation": "The first part returns rows that are in A but not in B, and the second part the reverse. EXCEPT ALL also respects duplicate counts. If both parts are empty, the tables match row for row.",
    "solutionSql": "-- no rows returned means the tables hold the same rows\n(SELECT * FROM table_a EXCEPT ALL SELECT * FROM table_b)\nUNION ALL\n(SELECT * FROM table_b EXCEPT ALL SELECT * FROM table_a);",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "General",
    "tags": [
      "general"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q081",
    "number": 81,
    "title": "Write a query to randomly sample 10% of the rows in a large table.",
    "prompt": "Write a query to randomly sample 10% of the rows in a large table.",
    "explanation": "TABLESAMPLE reads a random share of the table directly, which is quicker than scanning and filtering every row. The result is approximately, not exactly, 10%.",
    "solutionSql": "SELECT *\nFROM big_table TABLESAMPLE BERNOULLI (10);    -- about 10% of rows\n-- portable version\nSELECT * FROM big_table WHERE random() < 0.10;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "General",
    "tags": [
      "general"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q082",
    "number": 82,
    "title": "Find the exact center point (lat/long) of all customers' locations.",
    "prompt": "Find the exact center point (lat/long) of all customers' locations.",
    "explanation": "Averaging latitude and longitude gives the geometric centre. It is a good approximation for customers in one city or region, but over very large areas the curve of the earth makes it less exact.",
    "solutionSql": "SELECT AVG(lat) AS center_lat,\n       AVG(lon) AS center_lon\nFROM customers;\n-- for accurate results over large distances use PostGIS:\n-- SELECT ST_Centroid(ST_Collect(ST_MakePoint(lon, lat))) FROM customers;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "Aggregation",
    "tags": [
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q083",
    "number": 83,
    "title": "Write a query to unpivot columns into rows.",
    "prompt": "Write a query to unpivot columns into rows.",
    "explanation": "For every wide row, the VALUES list creates four small rows, one per column, and each is joined back to its id. SQL Server and Oracle have UNPIVOT for the same job.",
    "solutionSql": "SELECT w.id, q.quarter, q.amount\nFROM sales_wide w\nCROSS JOIN LATERAL (\n  VALUES ('Q1', w.q1), ('Q2', w.q2), ('Q3', w.q3), ('Q4', w.q4)\n) AS q(quarter, amount);",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Joins",
    "tags": [
      "joins",
      "advanced"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q084",
    "number": 84,
    "title": "Find the maximum value across 4 different columns for each row.",
    "prompt": "Find the maximum value across 4 different columns for each row.",
    "explanation": "GREATEST compares the values across columns of one row. Note that PostgreSQL ignores NULLs in GREATEST, while MySQL returns NULL if any value is NULL.",
    "solutionSql": "SELECT id, GREATEST(c1, c2, c3, c4) AS max_value\nFROM t;\n-- SQL Server 2022+ also supports GREATEST; older versions need CASE or CROSS APP",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Beginner",
    "topic": "General",
    "tags": [
      "general"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q085",
    "number": 85,
    "title": "Write a query to calculate the weighted average of product ratings.",
    "prompt": "Write a query to calculate the weighted average of product ratings.",
    "explanation": "A weighted average multiplies each value by its weight, adds those up and divides by the total weight. Here the weight is the number of votes, so a 4.8 from 1,000 votes counts more than a 5.0 from 2 votes.",
    "solutionSql": "-- ratings(product_id, rating, votes)\nSELECT product id\nSELECT product_id,\n       SUM(rating * votes)::numeric / SUM(votes) AS weighted_avg_rating\nFROM ratings\nGROUP BY product_id;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q086",
    "number": 86,
    "title": "Write an optimized query using EXISTS instead of IN for checking a large subquery.",
    "prompt": "Write an optimized query using EXISTS instead of IN for checking a large subquery.",
    "explanation": "EXISTS stops searching as soon as one matching order is found, and it does not have to build a full list of ids the way IN with a large subquery can. Modern optimisers often treat them the same, but EXISTS is the safer choice for big tables and for NULLs.",
    "solutionSql": "SELECT c.*\nFROM customers c\nWHERE EXISTS (\n  SELECT 1\n  FROM orders o\n  WHERE o.customer_id = c.customer_id\n    AND o.amount > 1000\n);",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Subquery",
    "tags": [
      "subquery"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q087",
    "number": 87,
    "title": "Demonstrate how to write a query that utilizes partition pruning on a date column.",
    "prompt": "Demonstrate how to write a query that utilizes partition pruning on a date column.",
    "explanation": "The table is split into one partition per year. When the WHERE clause filters on the partition column with plain comparisons, the database skips the other partitions (partition pruning). Do not wrap the column in a function such as YEAR(sale_date), or pruning stops working.",
    "solutionSql": "CREATE TABLE sales_p (\n  sale_id   bigint,\n  sale_date date NOT NULL,\n  revenue   numeric\n) PARTITION BY RANGE (sale_date);\nCREATE TABLE sales_2024 PARTITION OF sales_p\n  FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');\nCREATE TABLE sales_2025 PARTITION OF sales_p\n  FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');\n-- the plan touches only sales_2024\nEXPLAIN\nSELECT SUM(revenue)\nFROM sales_p\nWHERE sale_date >= '2024-03-01' AND sale_date < '2024-04-01';",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "dates"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q088",
    "number": 88,
    "title": "Rewrite a slow NOT IN subquery containing NULL values to ensure it executes correctly.",
    "prompt": "Rewrite a slow NOT IN subquery containing NULL values to ensure it executes correctly.",
    "explanation": "x NOT IN (1, 2, NULL) evaluates to unknown, never true, so the whole query silently returns nothing. NOT EXISTS compares rows one by one and ignores NULLs, so it behaves as expected. Adding WHERE customer_id IS NOT NULL inside the NOT IN subquery also fixes it.",
    "solutionSql": "-- NOT IN returns no rows at all if the subquery contains a NULL\nSELECT * FROM customers\nWHERE customer_id NOT IN (SELECT customer_id FROM blocked);   -- risky\n-- correct and usually faster\nSELECT c.*\nFROM customers c\nWHERE NOT EXISTS (\n  SELECT 1 FROM blocked b WHERE b.customer_id = c.customer_id\n);",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Subquery",
    "tags": [
      "subquery"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q089",
    "number": 89,
    "title": "Write a query using GROUPING SETS to get totals for multiple dimension combinations.",
    "prompt": "Write a query using GROUPING SETS to get totals for multiple dimension combinations.",
    "explanation": "GROUPING SETS runs several GROUP BY queries in one statement. This one returns totals by region and product, by region only, by product only, and the grand total (the empty set). Columns not in a set show NULL.",
    "solutionSql": "SELECT region, product, SUM(revenue) AS revenue\nFROM sales\nGROUP BY GROUPING SETS (\n  (region, product),\n  (region),\n  (product),\n  ()\n);",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "advanced"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q090",
    "number": 90,
    "title": "Demonstrate the use of the ROLLUP operator for hierarchical aggregations.",
    "prompt": "Demonstrate the use of the ROLLUP operator for hierarchical aggregations.",
    "explanation": "ROLLUP builds hierarchical subtotals from the most detailed level up: each year and quarter, then a total for each year, then one grand total. The order of the columns matters, because the hierarchy goes from right to left.",
    "solutionSql": "SELECT year, quarter, SUM(revenue) AS revenue\nFROM sales_by_period\nGROUP BY ROLLUP (year, quarter)\nORDER BY year, quarter;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "dates",
      "advanced"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q091",
    "number": 91,
    "title": "Use the CUBE operator to generate all possible aggregation combinations for Region and Product.",
    "prompt": "Use the CUBE operator to generate all possible aggregation combinations for Region and Product.",
    "explanation": "CUBE returns every possible combination of the listed columns: region and product, region only, product only, and the grand total. With n columns that is 2 to the power n groupings.",
    "solutionSql": "SELECT region, product, SUM(revenue) AS revenue\nFROM sales\nGROUP BY CUBE (region, product);",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Aggregation",
    "tags": [
      "aggregation",
      "advanced"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q092",
    "number": 92,
    "title": "Write a query to find the intersection of two large datasets efficiently.",
    "prompt": "Write a query to find the intersection of two large datasets efficiently.",
    "explanation": "EXISTS lets the database use an index on table_b and stop at the first match, so it avoids sorting and comparing both full tables the way INTERSECT can. An index on the join column is what makes it efficient on large data.",
    "solutionSql": "SELECT DISTINCT a.customer_id\nFROM table_a a\nWHERE EXISTS (\n  SELECT 1 FROM table_b b WHERE b.customer_id = a.customer_id\n);\n-- make it fast: CREATE INDEX ON table_b (customer_id);",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Subquery",
    "tags": [
      "subquery"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q093",
    "number": 93,
    "title": "Demonstrate how to avoid a Cartesian product (cross join) when joining multiple fact tables.",
    "prompt": "Demonstrate how to avoid a Cartesian product (cross join) when joining multiple fact tables.",
    "explanation": "Joining two fact tables directly to a product multiplies their rows: 5 sales times 3 returns gives 15 rows for one product and inflated totals. Summing each fact table down to one row per product first means every join is one to one, so no rows are multiplied.",
    "solutionSql": "-- aggregate each fact table to the join grain first, then join\nWITH s AS (\n  SELECT product_id, SUM(revenue) AS revenue\n  FROM sales\n  GROUP BY product_id\n),\nr AS (\n  SELECT product_id, SUM(returned_qty) AS returned_qty\n  FROM returns\n  GROUP BY product_id\n)\nSELECT p.product_id, s.revenue, r.returned_qty\nFROM products p\nLEFT JOIN s ON s.product_id = p.product_id\nLEFT JOIN r ON r.product_id = p.product_id;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Cte",
    "tags": [
      "cte",
      "joins",
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q094",
    "number": 94,
    "title": "Write a query to detect circular references in an employee-manager hierarchy.",
    "prompt": "Write a query to detect circular references in an employee-manager hierarchy.",
    "explanation": "Starting from each employee, the query follows manager links upward and records the path. If the walk comes back to the employee it started from, that employee is part of a loop. The path check stops the recursion so a loop cannot run forever.",
    "solutionSql": "WITH RECURSIVE walk AS (\n SELECT id AS t t id id AS t id ARRAY[ id] AS th\n  SELECT emp_id AS start_id, manager_id AS current_id, ARRAY[emp_id] AS path\n  FROM employees\n  WHERE manager_id IS NOT NULL\n  UNION ALL\n  SELECT w.start_id, e.manager_id, w.path || w.current_id\n  FROM walk w\n  JOIN employees e ON e.emp_id = w.current_id\n  WHERE e.manager_id IS NOT NULL\n    AND w.current_id <> ALL (w.path)      -- stop once a node repeats\n)\nSELECT DISTINCT start_id AS emp_in_cycle\nFROM walk\nWHERE current_id = start_id;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Advanced",
    "topic": "Recursive Cte",
    "tags": [
      "recursive-cte",
      "cte",
      "joins"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  },
  {
    "id": "q095",
    "number": 95,
    "title": "Calculate the Jaccard similarity index between the purchase histories of two users.",
    "prompt": "Calculate the Jaccard similarity index between the purchase histories of two users.",
    "explanation": "The Jaccard index is the number of products both users bought divided by the number of products either of them bought. It runs from 0 (nothing in common) to 1 (identical histories). The join counts the overlap and the UNION counts the combined set.",
    "solutionSql": "-- purchases(user_id, product_id); compare users 1 and 2\nWITH a AS (SELECT DISTINCT product_id FROM purchases WHERE user_id = 1),\n     b AS (SELECT DISTINCT product_id FROM purchases WHERE user_id = 2)\nSELECT (SELECT COUNT(*) FROM a JOIN b USING (product_id))::numeric\n     / (SELECT COUNT(*) FROM (SELECT product_id FROM a\n                              UNION\n                              SELECT product_id FROM b) u) AS jaccard_index;",
    "starterSql": "-- Write your SQL solution here\n",
    "difficulty": "Intermediate",
    "topic": "Cte",
    "tags": [
      "cte",
      "joins",
      "aggregation"
    ],
    "inputNote": "Use the shared practice database tables listed under Raw data.",
    "expectedOutputNote": "Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it."
  }
] as BankQuestion[]
