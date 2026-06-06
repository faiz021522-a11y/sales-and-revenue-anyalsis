// charts.js - Chart.js wrapper and rendering logic

// Store active chart instances so we can destroy them before re-rendering
const charts = {
  trendChart: null,
  categoryChart: null,
  productChart: null,
  regionChart: null,
  paymentChart: null
};

// Global chart styles configuration
const chartColors = {
  indigo: '#6366f1',
  purple: '#8b5cf6',
  cyan: '#06b6d4',
  emerald: '#10b981',
  rose: '#f43f5e',
  amber: '#f59e0b',
  slate: '#64748b'
};

const palette = [
  chartColors.indigo,
  chartColors.cyan,
  chartColors.emerald,
  chartColors.purple,
  chartColors.amber,
  chartColors.rose,
  chartColors.slate
];

// Helper to get global chart options
function getBaseOptions() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: '#e5e7eb',
          font: { family: 'Inter, system-ui, sans-serif', size: 11 }
        }
      },
      tooltip: {
        backgroundColor: '#111827',
        titleColor: '#f3f4f6',
        bodyColor: '#d1d5db',
        borderColor: '#374151',
        borderWidth: 1,
        padding: 10,
        cornerRadius: 6,
        bodyFont: { family: 'Inter, system-ui, sans-serif' }
      }
    },
    scales: {
      x: {
        grid: { color: 'rgba(75, 85, 99, 0.1)', drawBorder: false },
        ticks: { color: '#9ca3af', font: { family: 'Inter, system-ui, sans-serif', size: 10 } }
      },
      y: {
        grid: { color: 'rgba(75, 85, 99, 0.1)', drawBorder: false },
        ticks: { color: '#9ca3af', font: { family: 'Inter, system-ui, sans-serif', size: 10 } }
      }
    }
  };
}

// Destroy all charts to prevent memory leaks and canvas errors
export function destroyAllCharts() {
  Object.keys(charts).forEach(key => {
    if (charts[key]) {
      charts[key].destroy();
      charts[key] = null;
    }
  });
}

// 1. Render Revenue & Orders Trend (Area & Line Chart)
export function renderTrendChart(canvasId, data) {
  if (charts.trendChart) charts.trendChart.destroy();

  const ctx = document.getElementById(canvasId).getContext('2d');
  
  // Aggregate revenue and orders by date
  const dateMap = {};
  data.forEach(item => {
    const d = item.Date || item.date;
    if (!d) return;
    const rev = parseFloat(item.Revenue || item.revenue || 0);
    const qty = parseInt(item.Quantity || item.quantity || 1);
    
    if (!dateMap[d]) {
      dateMap[d] = { revenue: 0, orders: 0 };
    }
    dateMap[d].revenue += rev;
    dateMap[d].orders += qty;
  });

  // Sort dates
  const sortedDates = Object.keys(dateMap).sort((a, b) => new Date(a) - new Date(b));
  
  // Downsampling logic for dates to keep chart readable
  let labels = sortedDates;
  let revenueData = sortedDates.map(d => Math.round(dateMap[d].revenue));
  let ordersData = sortedDates.map(d => dateMap[d].orders);

  // If too many days, aggregate by Month or Week
  if (sortedDates.length > 45) {
    const weeklyMap = {};
    sortedDates.forEach(dateStr => {
      const d = new Date(dateStr);
      // Get ISO Week string (YYYY-Www)
      const year = d.getFullYear();
      // Simple week calculation
      const oneJan = new Date(year, 0, 1);
      const numberOfDays = Math.floor((d - oneJan) / (24 * 60 * 60 * 1000));
      const weekNum = Math.ceil((numberOfDays + oneJan.getDay() + 1) / 7);
      const weekKey = `${year}-W${weekNum.toString().padStart(2, '0')}`;
      
      if (!weeklyMap[weekKey]) {
        weeklyMap[weekKey] = { revenue: 0, orders: 0, display: `Week ${weekNum}` };
      }
      weeklyMap[weekKey].revenue += dateMap[dateStr].revenue;
      weeklyMap[weekKey].orders += dateMap[dateStr].orders;
    });
    
    const sortedWeeks = Object.keys(weeklyMap).sort();
    labels = sortedWeeks.map(w => weeklyMap[w].display);
    revenueData = sortedWeeks.map(w => Math.round(weeklyMap[w].revenue));
    ordersData = sortedWeeks.map(w => weeklyMap[w].orders);
  }

  // Create gradient
  const gradient = ctx.createLinearGradient(0, 0, 0, 300);
  gradient.addColorStop(0, 'rgba(99, 102, 241, 0.4)');
  gradient.addColorStop(1, 'rgba(99, 102, 241, 0.0)');

  const options = getBaseOptions();
  options.scales.y.title = {
    display: true,
    text: 'Revenue ($)',
    color: '#9ca3af'
  };
  // Add second y-axis for orders
  options.scales.y1 = {
    position: 'right',
    grid: { drawOnChartArea: false }, // only draw grid lines for main y-axis
    ticks: { color: '#9ca3af' },
    title: {
      display: true,
      text: 'Units Sold',
      color: '#9ca3af'
    }
  };

  charts.trendChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Revenue',
          data: revenueData,
          borderColor: chartColors.indigo,
          backgroundColor: gradient,
          fill: true,
          tension: 0.3,
          borderWidth: 2,
          yAxisID: 'y'
        },
        {
          label: 'Units Sold',
          data: ordersData,
          borderColor: chartColors.cyan,
          borderDash: [5, 5],
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.2,
          borderWidth: 2,
          yAxisID: 'y1'
        }
      ]
    },
    options: options
  });
}

// 2. Render Sales by Category (Doughnut Chart)
export function renderCategoryChart(canvasId, data) {
  if (charts.categoryChart) charts.categoryChart.destroy();

  const ctx = document.getElementById(canvasId).getContext('2d');
  
  // Aggregate by Category
  const categoryMap = {};
  data.forEach(item => {
    const cat = item.Category || item.category || 'Other';
    const rev = parseFloat(item.Revenue || item.revenue || 0);
    categoryMap[cat] = (categoryMap[cat] || 0) + rev;
  });

  const labels = Object.keys(categoryMap);
  const values = labels.map(c => Math.round(categoryMap[c]));

  charts.categoryChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: values,
        backgroundColor: palette,
        borderColor: '#111827',
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: '#e5e7eb',
            font: { family: 'Inter, system-ui, sans-serif', size: 10 }
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const val = context.raw;
              const pct = ((val / total) * 100).toFixed(1);
              return `${context.label}: $${val.toLocaleString()} (${pct}%)`;
            }
          }
        }
      }
    }
  });
}

// 3. Render Top Performing Products (Horizontal Bar Chart)
export function renderProductChart(canvasId, data) {
  if (charts.productChart) charts.productChart.destroy();

  const ctx = document.getElementById(canvasId).getContext('2d');
  
  // Aggregate revenue by Product
  const productMap = {};
  data.forEach(item => {
    const prod = item.Product || item.product || 'Unknown';
    const rev = parseFloat(item.Revenue || item.revenue || 0);
    productMap[prod] = (productMap[prod] || 0) + rev;
  });

  // Sort and pick top 6
  const sortedProducts = Object.keys(productMap)
    .sort((a, b) => productMap[b] - productMap[a])
    .slice(0, 6);

  const labels = sortedProducts;
  const values = labels.map(p => Math.round(productMap[p]));

  const options = getBaseOptions();
  options.indexAxis = 'y'; // horizontal bars
  options.plugins.legend.display = false; // hide legend for single series
  options.scales.x.title = { display: true, text: 'Revenue ($)', color: '#9ca3af' };

  charts.productChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        data: values,
        backgroundColor: chartColors.emerald,
        borderColor: chartColors.emerald,
        borderWidth: 1,
        borderRadius: 4
      }]
    },
    options: options
  });
}

// 4. Render Sales by Region (Vertical Bar Chart)
export function renderRegionChart(canvasId, data) {
  if (charts.regionChart) charts.regionChart.destroy();

  const ctx = document.getElementById(canvasId).getContext('2d');

  // Aggregate by Region
  const regionMap = {};
  data.forEach(item => {
    const reg = item.Region || item.region || 'Online/Other';
    const rev = parseFloat(item.Revenue || item.revenue || 0);
    regionMap[reg] = (regionMap[reg] || 0) + rev;
  });

  const labels = Object.keys(regionMap);
  const values = labels.map(r => Math.round(regionMap[r]));

  const options = getBaseOptions();
  options.plugins.legend.display = false;
  options.scales.y.title = { display: true, text: 'Revenue ($)', color: '#9ca3af' };

  charts.regionChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        data: values,
        backgroundColor: chartColors.purple,
        borderColor: chartColors.purple,
        borderWidth: 1,
        borderRadius: 4
      }]
    },
    options: options
  });
}

// 5. Render Payment Method Distribution (Polar Area Chart or Pie)
export function renderPaymentChart(canvasId, data) {
  if (charts.paymentChart) charts.paymentChart.destroy();

  const ctx = document.getElementById(canvasId).getContext('2d');

  // Aggregate by Payment Method
  const paymentMap = {};
  data.forEach(item => {
    const pay = item.PaymentMethod || item.payment_method || item.payment || 'Other';
    const qty = parseInt(item.Quantity || item.quantity || 1);
    paymentMap[pay] = (paymentMap[pay] || 0) + qty;
  });

  const labels = Object.keys(paymentMap);
  const values = labels.map(p => paymentMap[p]);

  charts.paymentChart = new Chart(ctx, {
    type: 'polarArea',
    data: {
      labels: labels,
      datasets: [{
        data: values,
        backgroundColor: palette.map(color => color + 'b3'), // Add opacity for polar area overlap
        borderColor: '#111827',
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: '#e5e7eb',
            font: { family: 'Inter, system-ui, sans-serif', size: 10 }
          }
        }
      },
      scales: {
        r: {
          grid: { color: 'rgba(75, 85, 99, 0.1)' },
          angleLines: { color: 'rgba(75, 85, 99, 0.1)' },
          ticks: { backdropColor: 'transparent', color: '#9ca3af', showLabelBackdrop: false }
        }
      }
    }
  });
}
