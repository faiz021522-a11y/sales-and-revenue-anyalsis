// db.js - Simulated Database and SQL Query Runner using AlaSQL

const seedProducts = [
  { id: 101, name: "Nebula Book Pro 16", category: "Laptops", price: 1899, cost: 1200 },
  { id: 102, name: "AeroTab 11 Ultra", category: "Tablets", price: 799, cost: 450 },
  { id: 103, name: "ApexPhone 15 Pro", category: "Smartphones", price: 1099, cost: 600 },
  { id: 104, name: "Quantum Buds ANC", category: "Audio", price: 199, cost: 85 },
  { id: 105, name: "ErgoDesk Pro Monitor 34", category: "Monitors", price: 649, cost: 400 },
  { id: 106, name: "ApexCharge Multi-dock", category: "Accessories", price: 89, cost: 35 },
  { id: 107, name: "Zenith ANC Headphones", category: "Audio", price: 299, cost: 150 },
  { id: 108, name: "HyperRouter WiFi 7", category: "Accessories", price: 249, cost: 120 }
];

const seedCustomers = [
  { id: 1, name: "Alexander Wright", email: "alex.wright@gmail.com", region: "North America" },
  { id: 2, name: "Sarah Jenkins", email: "sarah.j@outlook.com", region: "North America" },
  { id: 3, name: "Chloe Dupont", email: "c.dupont@orange.fr", region: "Europe" },
  { id: 4, name: "Kenji Tanaka", email: "tanaka.k@yahoo.co.jp", region: "Asia-Pacific" },
  { id: 5, name: "Mateo Silva", email: "msilva@uol.com.br", region: "Latin America" },
  { id: 6, name: "Emily Watson", email: "emily.w@icloud.com", region: "North America" },
  { id: 7, name: "Hans Müller", email: "h.mueller@gmx.de", region: "Europe" },
  { id: 8, name: "Aarav Sharma", email: "aarav.sharma@hotmail.com", region: "Asia-Pacific" },
  { id: 9, name: "Elena Rostova", email: "elena.r@mail.ru", region: "Europe" },
  { id: 10, name: "Sofia Alvarez", email: "salvarez@gmail.com", region: "Latin America" },
  { id: 11, name: "David Chen", email: "dchen@gmail.com", region: "Asia-Pacific" },
  { id: 12, name: "Jessica Taylor", email: "jtaylor@outlook.com", region: "North America" },
  { id: 13, name: "Michael O'Connor", email: "moconnor@eircom.ie", region: "Europe" },
  { id: 14, name: "Yuki Sato", email: "sato.y@gmail.com", region: "Asia-Pacific" },
  { id: 15, name: "Lucas Gomez", email: "lgomez@gmail.com", region: "Latin America" },
  { id: 16, name: "Emma Smith", email: "emma.smith@gmail.com", region: "North America" },
  { id: 17, name: "Liam Jones", email: "ljones@gmail.com", region: "Europe" },
  { id: 18, name: "Olivia Brown", email: "obrown@gmail.com", region: "North America" },
  { id: 19, name: "Noah Davies", email: "ndavies@gmail.com", region: "Europe" },
  { id: 20, name: "Sophia Evans", email: "sevans@gmail.com", region: "Europe" }
];

// Seed orders (randomized mapping between customers and products)
function generateSeedOrders() {
  const orders = [];
  const start = new Date(2025, 0, 1);
  const end = new Date(2025, 4, 31);
  const paymentMethods = ["Credit Card", "PayPal", "Bank Transfer", "Apple Pay"];

  for (let i = 1; i <= 200; i++) {
    const cust = seedCustomers[Math.floor(Math.random() * seedCustomers.length)];
    const prod = seedProducts[Math.floor(Math.random() * seedProducts.length)];
    
    let qty = 1;
    if (prod.category === "Accessories") {
      qty = Math.floor(Math.random() * 3) + 1; // 1-3
    } else if (prod.category === "Audio") {
      qty = Math.floor(Math.random() * 2) + 1; // 1-2
    }

    const discount = Math.random() < 0.25 ? (Math.random() < 0.5 ? 10 : 20) : 0;
    
    // Calculate random date
    const d = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
    const dateStr = d.toISOString().split('T')[0];

    orders.push({
      id: 5000 + i,
      customer_id: cust.id,
      product_id: prod.id,
      quantity: qty,
      discount: discount,
      order_date: dateStr,
      payment_method: paymentMethods[Math.floor(Math.random() * paymentMethods.length)]
    });
  }
  return orders;
}

// Initial SQL query to show in the console
export const DEFAULT_SQL_QUERY = `SELECT 
    o.id AS OrderID,
    o.order_date AS Date,
    p.name AS Product,
    p.category AS Category,
    p.price AS Price,
    o.quantity AS Quantity,
    o.discount AS DiscountPct,
    ROUND(p.price * o.quantity * (1 - o.discount / 100.0), 2) AS Revenue,
    c.region AS Region,
    o.payment_method AS PaymentMethod
FROM orders o
JOIN products p ON o.product_id = p.id
JOIN customers c ON o.customer_id = c.id
ORDER BY o.order_date ASC;`;

export function initDatabase() {
  if (!window.alasql) {
    console.error("AlaSQL library is not loaded. Cannot initialize database.");
    return false;
  }

  try {
    // Drop existing
    window.alasql("DROP TABLE IF EXISTS orders");
    window.alasql("DROP TABLE IF EXISTS products");
    window.alasql("DROP TABLE IF EXISTS customers");

    // Create tables
    window.alasql("CREATE TABLE products (id INT PRIMARY KEY, name STRING, category STRING, price NUMERIC, cost NUMERIC)");
    window.alasql("CREATE TABLE customers (id INT PRIMARY KEY, name STRING, email STRING, region STRING)");
    window.alasql("CREATE TABLE orders (id INT PRIMARY KEY, customer_id INT, product_id INT, quantity INT, discount INT, order_date DATE, payment_method STRING)");

    // Insert data
    seedProducts.forEach(p => {
      window.alasql("INSERT INTO products VALUES (?, ?, ?, ?, ?)", [p.id, p.name, p.category, p.price, p.cost]);
    });

    seedCustomers.forEach(c => {
      window.alasql("INSERT INTO customers VALUES (?, ?, ?, ?)", [c.id, c.name, c.email, c.region]);
    });

    const seedOrders = generateSeedOrders();
    seedOrders.forEach(o => {
      window.alasql("INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?, ?)", [o.id, o.customer_id, o.product_id, o.quantity, o.discount, o.order_date, o.payment_method]);
    });

    console.log("AlaSQL database initialized successfully.");
    return true;
  } catch (error) {
    console.error("Failed to initialize database:", error);
    return false;
  }
}

export function executeQuery(sqlStr) {
  if (!window.alasql) {
    throw new Error("AlaSQL library is not loaded.");
  }
  
  try {
    // Execute query
    const result = window.alasql(sqlStr);
    
    if (!result || !Array.isArray(result)) {
      return {
        success: true,
        data: result,
        type: 'non-array'
      };
    }

    if (result.length === 0) {
      return {
        success: true,
        data: [],
        columns: []
      };
    }

    // Get column names from the keys of the first row
    const columns = Object.keys(result[0]);

    return {
      success: true,
      data: result,
      columns: columns
    };
  } catch (error) {
    console.error("SQL query error:", error);
    return {
      success: false,
      error: error.message
    };
  }
}

// Check database table list for schema browser
export function getDatabaseSchema() {
  if (!window.alasql) return {};
  try {
    return {
      products: seedProducts,
      customers: seedCustomers,
      orders: [
        { name: "id", type: "INT" },
        { name: "customer_id", type: "INT" },
        { name: "product_id", type: "INT" },
        { name: "quantity", type: "INT" },
        { name: "discount", type: "INT" },
        { name: "order_date", type: "DATE" },
        { name: "payment_method", type: "STRING" }
      ]
    };
  } catch (e) {
    return {};
  }
}
