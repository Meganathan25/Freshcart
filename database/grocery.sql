-- Create Database
CREATE DATABASE IF NOT EXISTS grocery_db;
USE grocery_db;

-- Categories Table
CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    image TEXT,
    description TEXT,
    sort_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('customer', 'admin', 'driver') DEFAULT 'customer',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Products Table
CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(50) PRIMARY KEY,
    category_id VARCHAR(50),
    name VARCHAR(200) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    sale_price DECIMAL(10, 2) DEFAULT NULL,
    image_url TEXT,
    unit VARCHAR(20),
    stock_quantity INT DEFAULT 100,
    is_featured BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- Seed Categories
INSERT INTO categories (id, name, image, sort_order) VALUES
('cat_veg', 'Vegetables', 'https://images.unsplash.com/photo-1566385101042-1a0aa0c1268c?auto=format&fit=crop&w=300&q=80', 1),
('cat_fruit', 'Fruits', 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=300&q=80', 2),
('cat_diary', 'Dairy & Eggs', 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=300&q=80', 3),
('cat_bakery', 'Bakery', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=300&q=80', 4);

-- Seed Products
INSERT INTO products (id, category_id, name, price, sale_price, image_url, unit, is_featured) VALUES
('prod_1', 'cat_veg', 'Organic Bananas', 1.99, NULL, 'https://images.unsplash.com/photo-1603833665858-e61d17a86224?auto=format&fit=crop&w=300&q=80', 'bunch', TRUE),
('prod_2', 'cat_veg', 'Fresh Broccoli', 2.49, NULL, 'https://images.unsplash.com/photo-1459411621453-7edd0c4b7f48?auto=format&fit=crop&w=300&q=80', 'head', FALSE),
('prod_3', 'cat_fruit', 'Red Apples', 3.99, 2.99, 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=300&q=80', 'kg', TRUE),
('prod_4', 'cat_diary', 'Whole Milk', 1.49, NULL, 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=300&q=80', 'liter', FALSE),
('prod_5', 'cat_bakery', 'Sourdough Bread', 4.50, NULL, 'https://images.unsplash.com/photo-1585478259539-e946910a8ea0?auto=format&fit=crop&w=300&q=80', 'loaf', TRUE);
