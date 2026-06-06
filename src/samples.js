// samples.js - Mock data generators for the Sales & Revenue Dashboard

// Helper to generate a random date between two dates
function randomDate(start, end, timeString = false) {
  const d = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
  if (timeString) {
    return d.toISOString();
  }
  return d.toISOString().split('T')[0];
}

// Helper for weighted random selection
function weightedRandom(options, weights) {
  let totalWeight = 0;
  for (let i = 0; i < weights.length; i++) {
    totalWeight += weights[i];
  }
  let random = Math.random() * totalWeight;
  for (let i = 0; i < options.length; i++) {
    if (random < weights[i]) {
      return options[i];
    }
    random -= weights[i];
  }
  return options[options.length - 1];
}

// Generate Tech Hardware Store Dataset
export function generateTechDataset() {
  const products = [
    { name: "Nebula Book Pro 16", category: "Laptops", price: 1899 },
    { name: "AeroTab 11 Ultra", category: "Tablets", price: 799 },
    { name: "ApexPhone 15 Pro", category: "Smartphones", price: 1099 },
    { name: "Quantum Buds ANC", category: "Audio", price: 199 },
    { name: "ErgoDesk Pro Monitor 34", category: "Monitors", price: 649 },
    { name: "ApexCharge Multi-dock", category: "Accessories", price: 89 },
    { name: "Zenith ANC Headphones", category: "Audio", price: 299 },
    { name: "HyperRouter WiFi 7", category: "Accessories", price: 249 }
  ];

  const regions = ["North America", "Europe", "Asia-Pacific", "Latin America"];
  const regionWeights = [0.45, 0.30, 0.18, 0.07];
  
  const paymentMethods = ["Credit Card", "PayPal", "Bank Transfer", "Apple Pay"];
  const paymentWeights = [0.55, 0.20, 0.10, 0.15];

  const startDate = new Date(2025, 0, 1);
  const endDate = new Date(2025, 5, 1); // 5 months
  
  const records = [];
  
  // Create ~300 records with a general positive trend and weekend peak
  for (let i = 1; i <= 300; i++) {
    const orderDateStr = randomDate(startDate, endDate);
    const orderDate = new Date(orderDateStr);
    const dayOfWeek = orderDate.getDay(); // 0: Sunday, 6: Saturday
    
    // Choose product
    const product = weightedRandom(products, [0.15, 0.10, 0.25, 0.18, 0.12, 0.08, 0.07, 0.05]);
    
    // Quantity logic: accessories have higher quantities
    let qty = 1;
    if (product.category === "Accessories") {
      qty = Math.floor(Math.random() * 4) + 1; // 1-4
    } else if (product.category === "Audio") {
      qty = Math.floor(Math.random() * 2) + 1; // 1-2
    }
    
    // Add weekend sales spike (5-15% increase) or seasonal growth
    const month = orderDate.getMonth(); // 0-4
    const growthFactor = 1 + (month * 0.08); // 8% MoM growth
    const weekendFactor = (dayOfWeek === 0 || dayOfWeek === 6) ? 1.15 : 1.0;
    
    // Calculate values
    const discount = Math.random() < 0.25 ? Math.floor(Math.random() * 15) + 5 : 0; // 5-20% discount on 25% of items
    const baseRevenue = product.price * qty;
    const finalRevenue = Math.round(baseRevenue * (1 - discount / 100) * growthFactor * weekendFactor * 100) / 100;
    
    records.push({
      "OrderID": `ORD-25${1000 + i}`,
      "Date": orderDateStr,
      "Product": product.name,
      "Category": product.category,
      "Price": product.price,
      "Quantity": qty,
      "DiscountPct": discount,
      "Revenue": finalRevenue,
      "Region": weightedRandom(regions, regionWeights),
      "PaymentMethod": weightedRandom(paymentMethods, paymentWeights)
    });
  }

  // Sort by date ascending
  return records.sort((a, b) => new Date(a.Date) - new Date(b.Date));
}

// Generate EcoFashion Apparel Dataset
export function generateFashionDataset() {
  const products = [
    { name: "EcoSilk Wrap Dress", category: "Dresses", price: 145 },
    { name: "Organic Cotton Tee", category: "Shirts", price: 39 },
    { name: "Terra Hemp Denim", category: "Pants", price: 110 },
    { name: "Recycled Knit Sneaker", category: "Footwear", price: 130 },
    { name: "Bamboo Comfort Socks", category: "Accessories", price: 18 },
    { name: "Cork Minimalist Wallet", category: "Accessories", price: 45 },
    { name: "Upcycled Canvas Tote", category: "Bags", price: 55 },
    { name: "Ocean-Plastic Rain Shell", category: "Outerwear", price: 180 }
  ];

  const regions = ["East Coast", "West Coast", "Midwest", "South"];
  const regionWeights = [0.35, 0.40, 0.12, 0.13];
  
  const paymentMethods = ["Credit Card", "PayPal", "Shop Pay", "Klarna"];
  const paymentWeights = [0.40, 0.15, 0.30, 0.15]; // Klarna popular in fashion

  const startDate = new Date(2025, 0, 1);
  const endDate = new Date(2025, 5, 1);
  
  const records = [];
  
  // Create ~250 records
  for (let i = 1; i <= 250; i++) {
    const orderDateStr = randomDate(startDate, endDate);
    const orderDate = new Date(orderDateStr);
    const dayOfWeek = orderDate.getDay();
    
    const product = weightedRandom(products, [0.12, 0.28, 0.15, 0.18, 0.10, 0.05, 0.06, 0.06]);
    
    let qty = 1;
    if (product.category === "Accessories") {
      qty = Math.floor(Math.random() * 3) + 1; // 1-3
    } else if (product.category === "Shirts") {
      qty = Math.floor(Math.random() * 2) + 1; // 1-2
    }
    
    // Seasonal spike in Spring (April/May: month 3 and 4)
    const month = orderDate.getMonth();
    const springSpike = (month === 3 || month === 4) ? 1.25 : 1.0;
    const daySpike = (dayOfWeek === 5 || dayOfWeek === 6) ? 1.10 : 1.0; // Fri/Sat spike
    
    const discount = Math.random() < 0.35 ? Math.floor(Math.random() * 25) + 10 : 0; // 10-35% discount
    const baseRevenue = product.price * qty;
    const finalRevenue = Math.round(baseRevenue * (1 - discount / 100) * springSpike * daySpike * 100) / 100;
    
    records.push({
      "OrderID": `FSH-25${1000 + i}`,
      "Date": orderDateStr,
      "Product": product.name,
      "Category": product.category,
      "Price": product.price,
      "Quantity": qty,
      "DiscountPct": discount,
      "Revenue": finalRevenue,
      "Region": weightedRandom(regions, regionWeights),
      "PaymentMethod": weightedRandom(paymentMethods, paymentWeights)
    });
  }

  return records.sort((a, b) => new Date(a.Date) - new Date(b.Date));
}

// Generate SaaS Subscriptions Dataset
export function generateSaaSDataset() {
  const plans = [
    { name: "Starter Tier", category: "Subscription", price: 29 },
    { name: "Professional Tier", category: "Subscription", price: 99 },
    { name: "Enterprise Custom", category: "Subscription", price: 599 }
  ];

  const regions = ["North America", "EMEA", "APAC", "LATAM"];
  const regionWeights = [0.50, 0.35, 0.10, 0.05];
  
  const billingCycles = ["Monthly", "Annual"];
  const billingWeights = [0.70, 0.30];

  const startDate = new Date(2025, 0, 1);
  const endDate = new Date(2025, 5, 1);
  
  const records = [];
  
  // Create ~180 subscriptions/renewals
  for (let i = 1; i <= 180; i++) {
    const orderDateStr = randomDate(startDate, endDate);
    const plan = weightedRandom(plans, [0.55, 0.35, 0.10]);
    const cycle = weightedRandom(billingCycles, billingWeights);
    
    // Revenue calculated as price * 12 if annual (with a 15% discount for annual)
    let qty = 1;
    let finalRevenue = plan.price;
    if (cycle === "Annual") {
      finalRevenue = Math.round(plan.price * 12 * 0.85); // 15% annual discount
    }
    
    // Higher probability of Professional/Enterprise in NA and EMEA
    const region = weightedRandom(regions, regionWeights);
    
    records.push({
      "SubscriptionID": `SUB-25${1000 + i}`,
      "Date": orderDateStr,
      "Product": `${plan.name} (${cycle})`,
      "Category": cycle,
      "Price": plan.price,
      "Quantity": qty,
      "DiscountPct": cycle === "Annual" ? 15 : 0,
      "Revenue": finalRevenue,
      "Region": region,
      "PaymentMethod": weightedRandom(["Stripe", "PayPal", "Wire Transfer"], [0.75, 0.15, 0.10])
    });
  }

  return records.sort((a, b) => new Date(a.Date) - new Date(b.Date));
}
