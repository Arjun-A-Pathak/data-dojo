/**
 * PostgreSQL practice schema — used by /api/sql/run.
 * Dates use CURRENT_DATE / intervals instead of SQLite date().
 */
export const postgresSeedSql = `
DROP TABLE IF EXISTS people CASCADE;
DROP TABLE IF EXISTS sales_wide CASCADE;
DROP TABLE IF EXISTS web_requests CASCADE;
DROP TABLE IF EXISTS companies CASCADE;
DROP TABLE IF EXISTS events CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS table_b CASCADE;
DROP TABLE IF EXISTS table_a CASCADE;
DROP TABLE IF EXISTS returns CASCADE;
DROP TABLE IF EXISTS purchases CASCADE;
DROP TABLE IF EXISTS stock_prices CASCADE;
DROP TABLE IF EXISTS readings CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS logins CASCADE;
DROP TABLE IF EXISTS sales CASCADE;
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS employees CASCADE;
DROP TABLE IF EXISTS departments CASCADE;

CREATE TABLE departments (
  dept_id INTEGER PRIMARY KEY,
  dept_name TEXT NOT NULL,
  office_location TEXT
);

CREATE TABLE employees (
  emp_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  salary INTEGER NOT NULL,
  dept_id INTEGER,
  manager_id INTEGER,
  hire_date DATE,
  birthdate DATE,
  email TEXT,
  phone TEXT,
  office_location TEXT
);

CREATE TABLE customers (
  customer_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  signup_date DATE,
  lat DOUBLE PRECISION,
  lon DOUBLE PRECISION
);

CREATE TABLE products (
  product_id INTEGER PRIMARY KEY,
  product_name TEXT NOT NULL,
  category TEXT NOT NULL,
  price DOUBLE PRECISION NOT NULL,
  supplier_id INTEGER
);

CREATE TABLE orders (
  order_id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL,
  order_date TIMESTAMP NOT NULL,
  amount DOUBLE PRECISION NOT NULL,
  region TEXT
);

CREATE TABLE order_items (
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL
);

CREATE TABLE sales (
  sale_date DATE NOT NULL,
  product_id INTEGER NOT NULL,
  region TEXT NOT NULL,
  revenue DOUBLE PRECISION NOT NULL
);

CREATE TABLE logins (
  user_id INTEGER NOT NULL,
  login_date DATE NOT NULL
);

CREATE TABLE reviews (
  review_id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL,
  rating INTEGER NOT NULL
);

CREATE TABLE bookings (
  booking_id INTEGER PRIMARY KEY,
  room_id INTEGER NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL
);

CREATE TABLE readings (
  sensor_id INTEGER NOT NULL,
  reading_time TIMESTAMP NOT NULL,
  value DOUBLE PRECISION
);

CREATE TABLE stock_prices (
  trade_date DATE NOT NULL,
  ticker TEXT NOT NULL,
  price DOUBLE PRECISION NOT NULL
);

CREATE TABLE purchases (
  user_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  purchase_date DATE NOT NULL
);

CREATE TABLE returns (
  product_id INTEGER NOT NULL,
  returned_qty INTEGER NOT NULL
);

CREATE TABLE table_a (
  customer_id INTEGER NOT NULL,
  score INTEGER
);

CREATE TABLE table_b (
  customer_id INTEGER NOT NULL,
  score INTEGER
);

CREATE TABLE users (
  user_id INTEGER PRIMARY KEY,
  name TEXT,
  invited_by INTEGER,
  is_active INTEGER DEFAULT 1
);

CREATE TABLE events (
  user_id INTEGER NOT NULL,
  event_date DATE NOT NULL
);

CREATE TABLE companies (
  company_id INTEGER PRIMARY KEY,
  company_name TEXT NOT NULL
);

CREATE TABLE web_requests (
  request_id INTEGER PRIMARY KEY,
  response_time_ms INTEGER NOT NULL
);

CREATE TABLE sales_wide (
  product_id INTEGER,
  jan DOUBLE PRECISION, feb DOUBLE PRECISION, mar DOUBLE PRECISION, apr DOUBLE PRECISION,
  may DOUBLE PRECISION, jun DOUBLE PRECISION, jul DOUBLE PRECISION, aug DOUBLE PRECISION,
  sep DOUBLE PRECISION, oct DOUBLE PRECISION, nov DOUBLE PRECISION, dec DOUBLE PRECISION
);

CREATE TABLE people (
  person_id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL
);

INSERT INTO departments (dept_id, dept_name, office_location) VALUES
  (1, 'Engineering', 'Bangalore'),
  (2, 'Sales', 'Mumbai'),
  (3, 'HR', 'Delhi'),
  (4, 'Finance', 'Mumbai'),
  (5, 'Support', 'Pune'),
  (6, 'Legal', 'Delhi');

INSERT INTO employees (emp_id, name, salary, dept_id, manager_id, hire_date, birthdate, email, phone, office_location) VALUES
  (101, 'Rahul Sharma', 60000, 1, 104, CURRENT_DATE - INTERVAL '2 years', '1992-03-12', 'rahul@company.com', '987-654-3210', 'Bangalore'),
  (102, 'Amit Verma', 45000, 1, 104, CURRENT_DATE - INTERVAL '3 months', '1995-07-21', 'amit@company.com', '9876543210', 'Bangalore'),
  (103, 'Priya Nair', 75000, 1, 105, CURRENT_DATE - INTERVAL '1 year', '1990-11-02', 'priya@company.com', '912-345-6789', 'Bangalore'),
  (104, 'Sneha Iyer', 55000, 1, 106, CURRENT_DATE - INTERVAL '4 years', '1988-01-15', 'sneha@company.com', '998-877-6655', 'Bangalore'),
  (105, 'Karan Mehta', 70000, 2, 106, CURRENT_DATE - INTERVAL '5 months', '1991-09-09', 'karan@company.com', '900-111-2222', 'Mumbai'),
  (106, 'Neha Kapoor', 80000, 2, NULL, CURRENT_DATE - INTERVAL '6 years', '1985-05-30', 'neha@company.com', '900-333-4444', 'Mumbai'),
  (107, 'Rohit Das', 40000, 2, 101, CURRENT_DATE - INTERVAL '20 days', '1998-12-01', 'rohit@company.com', '9112223333', 'Mumbai'),
  (108, 'Ananya Rao', 90000, 1, 106, CURRENT_DATE - INTERVAL '2 years', '1989-04-18', 'ananya@company.com', '922-333-4444', 'Bangalore'),
  (109, 'Vikram Shah', 85000, 1, 106, CURRENT_DATE - INTERVAL '8 months', '1993-06-25', 'vikram@company.com', '933-444-5555', 'Bangalore'),
  (110, 'Meera Joshi', 65000, 2, 106, CURRENT_DATE - INTERVAL '10 months', '1994-08-14', 'meera@company.com', '944-555-6666', 'Mumbai'),
  (111, 'Kabir Khan', 95000, 1, 106, CURRENT_DATE - INTERVAL '3 years', '1987-02-28', 'kabir@company.com', '955-666-7777', 'Bangalore'),
  (112, 'Isha Patel', 52000, 3, 114, CURRENT_DATE - INTERVAL '1 month', '1996-10-10', 'isha@company.com', '966-777-8888', 'Delhi'),
  (113, 'Arjun Sen', 48000, 3, 114, CURRENT_DATE - INTERVAL '45 days', '1997-01-22', 'arjun@company.com', '977-888-9999', 'Delhi'),
  (114, 'Diya Malhotra', 72000, 3, NULL, CURRENT_DATE - INTERVAL '5 years', '1986-07-07', 'diya@company.com', '988-999-0000', 'Delhi'),
  (115, 'Omar Ali', 110000, 4, NULL, CURRENT_DATE - INTERVAL '7 years', '1984-09-19', 'omar@company.com', '999-000-1111', 'Mumbai'),
  (116, 'Sara Khan', 58000, 4, 115, CURRENT_DATE - INTERVAL '4 months', '1992-12-12', 'sara.khan@company.com', '901-234-5678', 'Mumbai'),
  (117, 'Leo Fernandes', 47000, 5, 118, CURRENT_DATE - INTERVAL '15 days', '1999-03-03', 'leo@company.com', '902-345-6789', 'Pune'),
  (118, 'Nina D Souza', 61000, 5, NULL, CURRENT_DATE - INTERVAL '2 years', '1991-05-05', 'nina@company.com', '903-456-7890', 'Pune'),
  (119, 'Dev Chopra', 43000, 2, 105, '2024-01-15', '1998-08-08', 'dev@company.com', '904-567-8901', 'Mumbai'),
  (120, 'Asha Menon', 76000, 1, 104, '2024-01-15', '1990-10-20', 'asha@company.com', '905-678-9012', 'Bangalore'),
  (121, 'Ravi Duplicate', 50000, 5, 118, CURRENT_DATE - INTERVAL '9 months', '1993-03-03', 'amit@company.com', '906-789-0123', 'Pune'),
  (122, 'Ghost Legal', 88000, NULL, NULL, CURRENT_DATE - INTERVAL '1 year', '1988-08-08', 'ghost@company.com', '907-890-1234', 'Delhi');

INSERT INTO customers (customer_id, name, signup_date, lat, lon) VALUES
  (1, 'Riya', CURRENT_DATE - INTERVAL '200 days', 28.61, 77.21),
  (2, 'Dev', CURRENT_DATE - INTERVAL '180 days', 19.07, 72.87),
  (3, 'Sara', CURRENT_DATE - INTERVAL '150 days', 12.97, 77.59),
  (4, 'Omar', CURRENT_DATE - INTERVAL '120 days', 22.57, 88.36),
  (5, 'Nina', CURRENT_DATE - INTERVAL '90 days', 13.08, 80.27),
  (6, 'Leo', CURRENT_DATE - INTERVAL '60 days', 26.91, 75.78),
  (7, 'Ava', CURRENT_DATE - INTERVAL '30 days', 17.38, 78.48),
  (8, 'Mia', CURRENT_DATE - INTERVAL '10 days', 23.02, 72.57);

INSERT INTO products (product_id, product_name, category, price, supplier_id) VALUES
  (1, 'Laptop Pro', 'Electronics', 1200, 1),
  (2, 'Wireless Mouse', 'Electronics', 40, 1),
  (3, 'USB-C Hub', 'Electronics', 55, 2),
  (4, 'Office Chair', 'Furniture', 250, 3),
  (5, 'Standing Desk', 'Furniture', 480, 3),
  (6, 'Notebook Pack', 'Stationery', 12, 4),
  (7, 'Pen Set', 'Stationery', 8, 4),
  (8, 'Monitor 27', 'Electronics', 320, 2),
  (9, 'Keyboard', 'Electronics', 70, 1),
  (10, 'Cable Organizer', 'Accessories', 15, 5),
  (11, 'Laptop Sleeve', 'Accessories', 25, 5),
  (12, 'Webcam HD', 'Electronics', 90, 2),
  (13, 'Never Sold Gadget', 'Electronics', 999, 5),
  (14, 'Product A', 'Electronics', 100, 1),
  (15, 'Product B', 'Electronics', 110, 1);

INSERT INTO orders (order_id, customer_id, order_date, amount, region) VALUES
  (1, 1, CURRENT_DATE - INTERVAL '5 days', 1200, 'West'),
  (2, 1, CURRENT_DATE - INTERVAL '4 days', 80, 'West'),
  (3, 2, CURRENT_DATE - INTERVAL '3 days', 250, 'North'),
  (4, 3, CURRENT_DATE, 1500, 'South'),
  (5, 3, CURRENT_DATE - INTERVAL '1 day', 95, 'South'),
  (6, 4, CURRENT_DATE - INTERVAL '12 days', 480, 'East'),
  (7, 5, CURRENT_DATE - INTERVAL '2 days', 2100, 'West'),
  (8, 5, CURRENT_DATE - INTERVAL '20 days', 40, 'West'),
  (9, 6, CURRENT_DATE - INTERVAL '8 days', 70, 'North'),
  (10, 7, CURRENT_DATE - INTERVAL '1 day', 320, 'South'),
  (11, 1, CURRENT_DATE - INTERVAL '200 days', 100, 'West'),
  (12, 8, NOW() - INTERVAL '10 minutes', 55, 'East'),
  (13, 2, CURRENT_DATE - INTERVAL '180 days', 40, 'North'),
  (14, 4, CURRENT_DATE - INTERVAL '100 days', 900, 'East'),
  (15, 3, CURRENT_DATE - INTERVAL '140 days', 120, 'South');

INSERT INTO order_items (order_id, product_id, quantity) VALUES
  (1, 1, 1), (1, 2, 2),
  (2, 2, 1), (2, 10, 1),
  (3, 4, 1),
  (4, 1, 1), (4, 9, 1), (4, 3, 1),
  (5, 6, 4),
  (6, 5, 1),
  (7, 1, 1), (7, 8, 2),
  (8, 2, 1),
  (9, 9, 1),
  (10, 8, 1),
  (11, 14, 1),
  (12, 3, 1),
  (13, 14, 1), (13, 15, 1),
  (14, 1, 1), (14, 12, 1),
  (15, 14, 1);

INSERT INTO sales (sale_date, product_id, region, revenue) VALUES
  (CURRENT_DATE - INTERVAL '10 days', 1, 'West', 1200),
  (CURRENT_DATE - INTERVAL '9 days', 2, 'West', 80),
  (CURRENT_DATE - INTERVAL '8 days', 1, 'North', 1200),
  (CURRENT_DATE - INTERVAL '7 days', 8, 'South', 640),
  (CURRENT_DATE - INTERVAL '6 days', 4, 'East', 250),
  (CURRENT_DATE - INTERVAL '5 days', 1, 'West', 2400),
  (CURRENT_DATE - INTERVAL '4 days', 9, 'North', 140),
  (CURRENT_DATE - INTERVAL '3 days', 3, 'South', 110),
  (CURRENT_DATE - INTERVAL '2 days', 5, 'East', 480),
  (CURRENT_DATE - INTERVAL '1 day', 8, 'West', 320),
  (CURRENT_DATE - INTERVAL '400 days', 1, 'West', 900),
  (CURRENT_DATE - INTERVAL '370 days', 1, 'West', 1100),
  ('2024-01-15', 2, 'North', 40),
  ('2024-02-10', 2, 'North', 80),
  ('2024-03-05', 4, 'East', 250),
  ('2024-04-20', 1, 'South', 1200),
  ('2024-05-11', 8, 'West', 320),
  ('2024-06-01', 5, 'East', 480),
  ('2024-07-18', 9, 'North', 70),
  ('2024-08-22', 3, 'South', 55),
  ('2024-09-09', 1, 'West', 1200),
  ('2024-10-14', 12, 'North', 90),
  ('2024-11-03', 6, 'East', 36),
  ('2024-12-28', 7, 'South', 24);

INSERT INTO logins (user_id, login_date) VALUES
  (1, CURRENT_DATE - INTERVAL '6 days'), (1, CURRENT_DATE - INTERVAL '5 days'),
  (1, CURRENT_DATE - INTERVAL '4 days'), (1, CURRENT_DATE - INTERVAL '3 days'),
  (1, CURRENT_DATE - INTERVAL '1 day'), (1, CURRENT_DATE),
  (2, CURRENT_DATE - INTERVAL '10 days'), (2, CURRENT_DATE - INTERVAL '9 days'),
  (2, CURRENT_DATE - INTERVAL '8 days'),
  (3, CURRENT_DATE - INTERVAL '2 days'), (3, CURRENT_DATE - INTERVAL '1 day'), (3, CURRENT_DATE),
  (4, CURRENT_DATE - INTERVAL '100 days'), (4, CURRENT_DATE - INTERVAL '99 days'),
  (5, CURRENT_DATE - INTERVAL '120 days');

INSERT INTO reviews (review_id, product_id, rating) VALUES
  (1, 1, 5), (2, 1, 4), (3, 1, 5), (4, 2, 3), (5, 2, 4),
  (6, 3, 5), (7, 3, 5), (8, 3, 4), (9, 4, 2), (10, 8, 5),
  (11, 8, 5), (12, 8, 5), (13, 9, 4), (14, 12, 3), (15, 12, 4);

INSERT INTO bookings (booking_id, room_id, start_date, end_date) VALUES
  (1, 101, '2024-06-01', '2024-06-05'),
  (2, 101, '2024-06-04', '2024-06-08'),
  (3, 102, '2024-06-10', '2024-06-12'),
  (4, 102, '2024-06-15', '2024-06-18'),
  (5, 101, '2024-07-01', '2024-07-03');

INSERT INTO readings (sensor_id, reading_time, value) VALUES
  (1, '2024-01-01 10:00:00', 10),
  (1, '2024-01-01 11:00:00', NULL),
  (1, '2024-01-01 12:00:00', NULL),
  (1, '2024-01-01 13:00:00', 14),
  (1, '2024-01-01 14:00:00', 15),
  (2, '2024-01-01 10:00:00', 7),
  (2, '2024-01-01 11:00:00', 8),
  (2, '2024-01-01 12:00:00', NULL);

INSERT INTO stock_prices (trade_date, ticker, price) VALUES
  ('2024-01-01', 'ABC', 100),
  ('2024-01-02', 'ABC', 102),
  ('2024-01-03', 'ABC', 105),
  ('2024-01-04', 'ABC', 104),
  ('2024-01-05', 'ABC', 108),
  ('2024-01-06', 'ABC', 110),
  ('2024-01-07', 'ABC', 109);

INSERT INTO purchases (user_id, product_id, purchase_date) VALUES
  (1, 1, '2024-01-01'), (1, 2, '2024-01-02'), (1, 3, '2024-01-03'),
  (2, 2, '2024-01-01'), (2, 3, '2024-01-04'), (2, 8, '2024-01-05'),
  (3, 1, '2024-02-01'), (3, 14, '2024-02-02');

INSERT INTO returns (product_id, returned_qty) VALUES
  (1, 2), (2, 5), (8, 1), (9, 3);

INSERT INTO table_a (customer_id, score) VALUES
  (1, 10), (2, 20), (3, 30), (4, 40), (5, 50);

INSERT INTO table_b (customer_id, score) VALUES
  (3, 30), (4, 45), (5, 50), (6, 60), (7, 70);

INSERT INTO users (user_id, name, invited_by, is_active) VALUES
  (1, 'Root', NULL, 1),
  (2, 'Alice', 1, 1),
  (3, 'Bob', 1, 1),
  (4, 'Cara', 2, 1),
  (5, 'Dan', 2, 0),
  (6, 'Eve', 3, 1),
  (7, 'Frank', 3, 1);

INSERT INTO events (user_id, event_date) VALUES
  (1, CURRENT_DATE - INTERVAL '1 day'),
  (2, CURRENT_DATE - INTERVAL '2 days'),
  (4, CURRENT_DATE - INTERVAL '100 days'),
  (5, CURRENT_DATE - INTERVAL '120 days');

INSERT INTO companies (company_id, company_name) VALUES
  (1, 'Acme Inc.'),
  (2, 'Globex Inc.'),
  (3, 'Initech LLC');

INSERT INTO web_requests (request_id, response_time_ms) VALUES
  (1, 120), (2, 140), (3, 200), (4, 180), (5, 90),
  (6, 220), (7, 160), (8, 150), (9, 300), (10, 110);

INSERT INTO sales_wide VALUES
  (1, 100,110,120,130,140,150,160,170,180,190,200,210),
  (2, 10,12,14,16,18,20,22,24,26,28,30,32);

INSERT INTO people (person_id, full_name) VALUES
  (1, 'Rahul Sharma'),
  (2, 'Priya Nair'),
  (3, 'Amit Verma');
`

export const PRACTICE_TABLES = [
  'departments',
  'employees',
  'customers',
  'products',
  'orders',
  'order_items',
  'sales',
  'logins',
  'reviews',
  'bookings',
  'readings',
  'stock_prices',
  'purchases',
  'returns',
  'table_a',
  'table_b',
  'users',
  'events',
  'companies',
  'web_requests',
  'sales_wide',
  'people',
] as const
