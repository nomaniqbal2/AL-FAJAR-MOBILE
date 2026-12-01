const Database = require("better-sqlite3");
const path = require("node:path");
let db;

function initDatabase(userDataPath) {
  db = new Database(path.join(userDataPath, "al-fajar-mobile.sqlite"));
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Accessory',
      sku TEXT,
      imei1 TEXT UNIQUE,
      imei2 TEXT UNIQUE,
      purchase_price REAL NOT NULL DEFAULT 0,
      sale_price REAL NOT NULL DEFAULT 0,
      quantity INTEGER NOT NULL DEFAULT 0,
      min_stock INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      opening_balance REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_no TEXT NOT NULL UNIQUE,
      customer_id INTEGER,
      subtotal REAL NOT NULL,
      discount REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL,
      received REAL NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL DEFAULT 'Cash',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(customer_id) REFERENCES customers(id)
    );
    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      rate REAL NOT NULL,
      total REAL NOT NULL,
      FOREIGN KEY(sale_id) REFERENCES sales(id),
      FOREIGN KEY(product_id) REFERENCES products(id)
    );
    CREATE TABLE IF NOT EXISTS inventory_movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      movement_type TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      reference TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(product_id) REFERENCES products(id)
    );
  `);
}

function getDashboard() {
  const today = db.prepare("SELECT COALESCE(SUM(total),0) AS sales, COUNT(*) AS bills FROM sales WHERE date(created_at)=date('now','localtime')").get();
  const products = db.prepare("SELECT COUNT(*) AS products, COALESCE(SUM(quantity),0) AS units FROM products").get();
  const low = db.prepare("SELECT COUNT(*) AS count FROM products WHERE quantity <= min_stock").get();
  const receivable = db.prepare("SELECT COALESCE(SUM(total-received),0) AS amount FROM sales").get();
  return { ...today, ...products, lowStock: low.count, receivable: receivable.amount };
}
function listProducts() {
  return db.prepare("SELECT * FROM products ORDER BY id DESC").all();
}
function addProduct(p) {
  if (!p || !String(p.name || "").trim()) throw new Error("Product name is required.");
  const info = db.prepare(`INSERT INTO products(name,category,sku,imei1,imei2,purchase_price,sale_price,quantity,min_stock)
    VALUES(@name,@category,@sku,@imei1,@imei2,@purchase_price,@sale_price,@quantity,@min_stock)`).run({
      name: String(p.name).trim(), category: p.category || "Accessory", sku: p.sku || null,
      imei1: p.imei1 || null, imei2: p.imei2 || null,
      purchase_price: Number(p.purchase_price || 0), sale_price: Number(p.sale_price || 0),
      quantity: Math.max(0, Number(p.quantity || 0)), min_stock: Math.max(0, Number(p.min_stock || 1))
    });
  return { id: info.lastInsertRowid };
}
function listCustomers() { return db.prepare("SELECT * FROM customers ORDER BY id DESC").all(); }
function addCustomer(c) {
  if (!c || !String(c.name || "").trim()) throw new Error("Customer name is required.");
  const info = db.prepare("INSERT INTO customers(name,phone,opening_balance) VALUES(?,?,?)")
    .run(String(c.name).trim(), c.phone || null, Number(c.opening_balance || 0));
  return { id: info.lastInsertRowid };
}
function createSale(s) {
  if (!s || !Array.isArray(s.items) || s.items.length === 0) throw new Error("Add at least one item.");
  const transaction = db.transaction(() => {
    let subtotal = 0;
    const checked = s.items.map(item => {
      const product = db.prepare("SELECT * FROM products WHERE id=?").get(Number(item.product_id));
      const qty = Number(item.quantity);
      if (!product) throw new Error("Product not found.");
      if (!Number.isInteger(qty) || qty < 1) throw new Error("Invalid quantity.");
      if (product.quantity < qty) throw new Error(`Insufficient stock for ${product.name}.`);
      const rate = Number(item.rate ?? product.sale_price);
      const total = rate * qty;
      subtotal += total;
      return { product, qty, rate, total };
    });
    const discount = Math.max(0, Number(s.discount || 0));
    const total = Math.max(0, subtotal - discount);
    const received = Math.max(0, Math.min(total, Number(s.received || 0)));
    const invoice = `AFM-${new Date().toISOString().slice(0,10).replaceAll("-","")}-${String(Date.now()).slice(-5)}`;
    const result = db.prepare(`INSERT INTO sales(invoice_no,customer_id,subtotal,discount,total,received,payment_method)
      VALUES(?,?,?,?,?,?,?)`).run(invoice, s.customer_id || null, subtotal, discount, total, received, s.payment_method || "Cash");
    for (const item of checked) {
      db.prepare("INSERT INTO sale_items(sale_id,product_id,product_name,quantity,rate,total) VALUES(?,?,?,?,?,?)")
        .run(result.lastInsertRowid, item.product.id, item.product.name, item.qty, item.rate, item.total);
      db.prepare("UPDATE products SET quantity=quantity-? WHERE id=?").run(item.qty, item.product.id);
      db.prepare("INSERT INTO inventory_movements(product_id,movement_type,quantity,reference) VALUES(?,?,?,?)")
        .run(item.product.id, "SALE", -item.qty, invoice);
    }
    return { invoice, total, received, balance: total - received };
  });
  return transaction();
}
function listSales() {
  return db.prepare(`SELECT s.*, c.name AS customer_name FROM sales s LEFT JOIN customers c ON c.id=s.customer_id ORDER BY s.id DESC LIMIT 200`).all();
}

module.exports = { initDatabase, getDashboard, listProducts, addProduct, listCustomers, addCustomer, createSale, listSales };
