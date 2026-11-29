/** Shared practice schema from the SQL Practical Question Bank PDF. */
export const seedSchemaSql = `
PRAGMA foreign_keys = OFF;

DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS departments;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS sales;
DROP TABLE IF EXISTS logins;
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS readings;
DROP TABLE IF EXISTS stock_prices;
DROP TABLE IF EXISTS purchases;
DROP TABLE IF EXISTS returns;
DROP TABLE IF EXISTS table_a;
DROP TABLE IF EXISTS table_b;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS companies;
DROP TABLE IF EXISTS web_requests;
DROP TABLE IF EXISTS sales_wide;
DROP TABLE IF EXISTS people;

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
  hire_date TEXT,
  birthdate TEXT,
  email TEXT,
  phone TEXT,
  office_location TEXT
);

CREATE TABLE customers (
  customer_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  signup_date TEXT,
  lat REAL,
  lon REAL
);

CREATE TABLE products (
  product_id INTEGER PRIMARY KEY,
  product_name TEXT NOT NULL,
  category TEXT NOT NULL,
  price REAL NOT NULL,
  supplier_id INTEGER
);

CREATE TABLE orders (
  order_id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL,
  order_date TEXT NOT NULL,
  amount REAL NOT NULL,
  region TEXT
);

CREATE TABLE order_items (
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL
);

CREATE TABLE sales (
  sale_date TEXT NOT NULL,
  product_id INTEGER NOT NULL,
  region TEXT NOT NULL,
  revenue REAL NOT NULL
);

CREATE TABLE logins (
  user_id INTEGER NOT NULL,
  login_date TEXT NOT NULL
);

CREATE TABLE reviews (
  review_id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL,
  rating INTEGER NOT NULL
);

CREATE TABLE bookings (
  booking_id INTEGER PRIMARY KEY,
  room_id INTEGER NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL
);

CREATE TABLE readings (
  sensor_id INTEGER NOT NULL,
  reading_time TEXT NOT NULL,
  value REAL
);

CREATE TABLE stock_prices (
  trade_date TEXT NOT NULL,
  ticker TEXT NOT NULL,
  price REAL NOT NULL
);

CREATE TABLE purchases (
  user_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  purchase_date TEXT NOT NULL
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
  event_date TEXT NOT NULL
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
  jan REAL, feb REAL, mar REAL, apr REAL, may REAL, jun REAL,
  jul REAL, aug REAL, sep REAL, oct REAL, nov REAL, dec REAL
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
  (101, 'Rahul Sharma', 60000, 1, 104, date('now','-2 years'), '1992-03-12', 'rahul@company.com', '987-654-3210', 'Bangalore'),
  (102, 'Amit Verma', 45000, 1, 104, date('now','-3 months'), '1995-07-21', 'amit@company.com', '9876543210', 'Bangalore'),
  (103, 'Priya Nair', 75000, 1, 105, date('now','-1 year'), '1990-11-02', 'priya@company.com', '912-345-6789', 'Bangalore'),
  (104, 'Sneha Iyer', 55000, 1, 106, date('now','-4 years'), '1988-01-15', 'sneha@company.com', '998-877-6655', 'Bangalore'),
  (105, 'Karan Mehta', 70000, 2, 106, date('now','-5 months'), '1991-09-09', 'karan@company.com', '900-111-2222', 'Mumbai'),
  (106, 'Neha Kapoor', 80000, 2, NULL, date('now','-6 years'), '1985-05-30', 'neha@company.com', '900-333-4444', 'Mumbai'),
  (107, 'Rohit Das', 40000, 2, 101, date('now','-20 days'), '1998-12-01', 'rohit@company.com', '9112223333', 'Mumbai'),
  (108, 'Ananya Rao', 90000, 1, 106, date('now','-2 years'), '1989-04-18', 'ananya@company.com', '922-333-4444', 'Bangalore'),
  (109, 'Vikram Shah', 85000, 1, 106, date('now','-8 months'), '1993-06-25', 'vikram@company.com', '933-444-5555', 'Bangalore'),
  (110, 'Meera Joshi', 65000, 2, 106, date('now','-10 months'), '1994-08-14', 'meera@company.com', '944-555-6666', 'Mumbai'),
  (111, 'Kabir Khan', 95000, 1, 106, date('now','-3 years'), '1987-02-28', 'kabir@company.com', '955-666-7777', 'Bangalore'),
  (112, 'Isha Patel', 52000, 3, 114, date('now','-1 month'), '1996-10-10', 'isha@company.com', '966-777-8888', 'Delhi'),
  (113, 'Arjun Sen', 48000, 3, 114, date('now','-45 days'), '1997-01-22', 'arjun@company.com', '977-888-9999', 'Delhi'),
  (114, 'Diya Malhotra', 72000, 3, NULL, date('now','-5 years'), '1986-07-07', 'diya@company.com', '988-999-0000', 'Delhi'),
  (115, 'Omar Ali', 110000, 4, NULL, date('now','-7 years'), '1984-09-19', 'omar@company.com', '999-000-1111', 'Mumbai'),
  (116, 'Sara Khan', 58000, 4, 115, date('now','-4 months'), '1992-12-12', 'sara.khan@company.com', '901-234-5678', 'Mumbai'),
  (117, 'Leo Fernandes', 47000, 5, 118, date('now','-15 days'), '1999-03-03', 'leo@company.com', '902-345-6789', 'Pune'),
  (118, 'Nina D Souza', 61000, 5, NULL, date('now','-2 years'), '1991-05-05', 'nina@company.com', '903-456-7890', 'Pune'),
  (119, 'Dev Chopra', 43000, 2, 105, '2024-01-15', '1998-08-08', 'dev@company.com', '904-567-8901', 'Mumbai'),
  (120, 'Asha Menon', 76000, 1, 104, '2024-01-15', '1990-10-20', 'asha@company.com', '905-678-9012', 'Bangalore'),
  (121, 'Ravi Duplicate', 50000, 5, 118, date('now','-9 months'), '1993-03-03', 'amit@company.com', '906-789-0123', 'Pune'),
  (122, 'Ghost Legal', 88000, NULL, NULL, date('now','-1 year'), '1988-08-08', 'ghost@company.com', '907-890-1234', 'Delhi');

INSERT INTO customers (customer_id, name, signup_date, lat, lon) VALUES
  (1, 'Riya', date('now','-200 days'), 28.61, 77.21),
  (2, 'Dev', date('now','-180 days'), 19.07, 72.87),
  (3, 'Sara', date('now','-150 days'), 12.97, 77.59),
  (4, 'Omar', date('now','-120 days'), 22.57, 88.36),
  (5, 'Nina', date('now','-90 days'), 13.08, 80.27),
  (6, 'Leo', date('now','-60 days'), 26.91, 75.78),
  (7, 'Ava', date('now','-30 days'), 17.38, 78.48),
  (8, 'Mia', date('now','-10 days'), 23.02, 72.57);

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
  (1, 1, date('now','-5 days','weekday 0'), 1200, 'West'),
  (2, 1, date('now','-4 days'), 80, 'West'),
  (3, 2, date('now','-3 days','weekday 6'), 250, 'North'),
  (4, 3, date('now'), 1500, 'South'),
  (5, 3, date('now','-1 day'), 95, 'South'),
  (6, 4, date('now','-12 days'), 480, 'East'),
  (7, 5, date('now','-2 days'), 2100, 'West'),
  (8, 5, date('now','-20 days'), 40, 'West'),
  (9, 6, date('now','-8 days','weekday 0'), 70, 'North'),
  (10, 7, date('now','-1 day'), 320, 'South'),
  (11, 1, date('now','-200 days'), 100, 'West'),
  (12, 8, datetime('now','-10 minutes'), 55, 'East'),
  (13, 2, date('now','-180 days'), 40, 'North'),
  (14, 4, date('now','-100 days'), 900, 'East'),
  (15, 3, date('now','-140 days'), 120, 'South');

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
  (date('now','-10 days'), 1, 'West', 1200),
  (date('now','-9 days'), 2, 'West', 80),
  (date('now','-8 days'), 1, 'North', 1200),
  (date('now','-7 days'), 8, 'South', 640),
  (date('now','-6 days'), 4, 'East', 250),
  (date('now','-5 days'), 1, 'West', 2400),
  (date('now','-4 days'), 9, 'North', 140),
  (date('now','-3 days'), 3, 'South', 110),
  (date('now','-2 days'), 5, 'East', 480),
  (date('now','-1 day'), 8, 'West', 320),
  (date('now','-400 days'), 1, 'West', 900),
  (date('now','-370 days'), 1, 'West', 1100),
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
  (1, date('now','-6 days')), (1, date('now','-5 days')), (1, date('now','-4 days')), (1, date('now','-3 days')),
  (1, date('now','-1 day')), (1, date('now')),
  (2, date('now','-10 days')), (2, date('now','-9 days')), (2, date('now','-8 days')),
  (3, date('now','-2 days')), (3, date('now','-1 day')), (3, date('now')),
  (4, date('now','-100 days')), (4, date('now','-99 days')),
  (5, date('now','-120 days'));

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
  (1, date('now','-1 day')),
  (2, date('now','-2 days')),
  (4, date('now','-100 days')),
  (5, date('now','-120 days'));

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

export const schemaByTable: Record<string, string> = {
  employees:
    'employees(emp_id, name, salary, dept_id, manager_id, hire_date, birthdate, email, phone, office_location)',
  departments: 'departments(dept_id, dept_name, office_location)',
  customers: 'customers(customer_id, name, signup_date, lat, lon)',
  orders: 'orders(order_id, customer_id, order_date, amount, region)',
  order_items: 'order_items(order_id, product_id, quantity)',
  products: 'products(product_id, product_name, category, price, supplier_id)',
  sales: 'sales(sale_date, product_id, region, revenue)',
  logins: 'logins(user_id, login_date)',
  reviews: 'reviews(review_id, product_id, rating)',
  bookings: 'bookings(booking_id, room_id, start_date, end_date)',
  readings: 'readings(sensor_id, reading_time, value)',
  stock_prices: 'stock_prices(trade_date, ticker, price)',
  purchases: 'purchases(user_id, product_id, purchase_date)',
  returns: 'returns(product_id, returned_qty)',
  table_a: 'table_a(customer_id, score)',
  table_b: 'table_b(customer_id, score)',
  users: 'users(user_id, name, invited_by, is_active)',
  events: 'events(user_id, event_date)',
  companies: 'companies(company_id, company_name)',
  web_requests: 'web_requests(request_id, response_time_ms)',
  sales_wide: 'sales_wide(product_id, jan…dec)',
  people: 'people(person_id, full_name)',
}

export const schemaOverview = Object.values(schemaByTable)

export function schemaLinesForTables(tables: string[]): string[] {
  if (!tables.length) return schemaOverview.slice(0, 5)
  return tables.map((t) => schemaByTable[t] ?? `${t}(...)`)
}
