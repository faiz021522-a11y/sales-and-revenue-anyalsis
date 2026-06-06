// main.js - Core application lifecycle and state management

import { generateTechDataset, generateFashionDataset, generateSaaSDataset } from './samples.js';
import { initDatabase, executeQuery, getDatabaseSchema, DEFAULT_SQL_QUERY } from './db.js';
import { 
  destroyAllCharts, 
  renderTrendChart, 
  renderCategoryChart, 
  renderProductChart, 
  renderRegionChart, 
  renderPaymentChart 
} from './charts.js';
import { generateInsights } from './insights.js';

// Global App State
const state = {
  rawData: [],        // Unfiltered normalized records
  filteredData: [],   // Currently filtered records
  activeDatasetName: 'No Active Dataset',
  activeTab: 'welcome-view',
  filters: {
    dateStart: '',
    dateEnd: '',
    region: 'ALL',
    category: 'ALL'
  },
  // Explorer Pagination
  pagination: {
    currentPage: 1,
    pageSize: 15,
    searchTerm: ''
  },
  // DB query loaded state
  queryResultData: null
};

// Initialize app when DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize Icons
  lucide.createIcons();

  // 2. Setup Nav Navigation
  setupNavigation();

  // 3. Setup Getting Started handlers
  setupWelcomePanel();

  // 4. Setup Filters UI & Reset Handlers
  setupFilters();

  // 5. Setup Data Explorer UI
  setupDataExplorer();

  // 6. Setup SQL Playground Console
  setupSQLConsole();
});

// ================= NAVIGATION LOGIC =================
function setupNavigation() {
  const navItems = document.querySelectorAll('.menu-item');
  const navGroup = document.getElementById('nav-dashboard-group');

  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      const targetView = item.getAttribute('data-target');
      
      // If no data loaded, prevent opening dashboard sections
      if (state.rawData.length === 0 && targetView !== 'welcome-view') {
        alert("Please load a dataset first via 'Getting Started'!");
        return;
      }
      
      switchView(targetView);
    });
  });
}

function switchView(viewId) {
  // Update state
  state.activeTab = viewId;

  // Toggle active class in navigation sidebar
  const navItems = document.querySelectorAll('.menu-item');
  navItems.forEach(item => {
    if (item.getAttribute('data-target') === viewId) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  // Toggle active view section
  const sections = document.querySelectorAll('.view-section');
  sections.forEach(sec => {
    if (sec.id === viewId || (viewId.endsWith('-tab') && sec.id === viewId)) {
      sec.classList.add('active');
    } else {
      sec.classList.remove('active');
    }
  });

  // Update Header Title
  const headerTitle = document.getElementById('header-page-title');
  if (viewId === 'welcome-view') {
    headerTitle.innerText = "Getting Started";
  } else if (viewId === 'overview-tab') {
    headerTitle.innerText = "Dashboard Overview";
  } else if (viewId === 'explorer-tab') {
    headerTitle.innerText = "Data Explorer";
  } else if (viewId === 'sql-tab') {
    headerTitle.innerText = "SQL Playground";
  } else if (viewId === 'insights-tab') {
    headerTitle.innerText = "Actionable Business Insights";
    renderInsightsTab();
  }

  // If entering Overview tab, trigger chart renders
  if (viewId === 'overview-tab') {
    setTimeout(renderDashboardCharts, 50); // slight timeout to allow CSS dimensions to calculate
  }
}

// Enable/Disable dashboard tabs
function toggleDashboardAccess(enabled) {
  const navGroup = document.getElementById('nav-dashboard-group');
  if (enabled) {
    navGroup.style.display = 'block';
  } else {
    navGroup.style.display = 'none';
  }
}

// ================= WELCOME / INTAKE HANDLERS =================
function setupWelcomePanel() {
  // A. Sample Buttons Click
  const sampleBtns = document.querySelectorAll('.sample-btn');
  sampleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.getAttribute('data-sample');
      let data = [];
      let name = '';

      if (type === 'tech') {
        data = generateTechDataset();
        name = "Global Tech Store (2025)";
      } else if (type === 'fashion') {
        data = generateFashionDataset();
        name = "EcoFashion Clothing (2025)";
      } else if (type === 'saas') {
        data = generateSaaSDataset();
        name = "SaaS Subscriptions (2025)";
      }

      loadDataset(data, name);
    });
  });

  // B. File Upload Logic
  const dropZone = document.getElementById('drop-zone');
  const fileUploader = document.getElementById('file-uploader');

  dropZone.addEventListener('click', () => fileUploader.click());

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  });

  fileUploader.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFileUpload(e.target.files[0]);
    }
  });

  // C. Connect DB Button Click
  const connectBtn = document.getElementById('btn-db-connect');
  connectBtn.addEventListener('click', () => {
    const success = initDatabase();
    if (success) {
      // Database connected, load tables list in state
      state.activeDatasetName = "Connected: In-Memory SQL DB";
      updateStatusIndicator(true, state.activeDatasetName);
      toggleDashboardAccess(true);
      
      // Auto switch to SQL tab, seed code
      switchView('sql-tab');
      
      // Pre-fill SQL Query Editor
      const editor = document.getElementById('sql-editor-input');
      editor.value = DEFAULT_SQL_QUERY;
      
      // Execute default query immediately so they see the database seeding works
      runConsoleQuery();
    } else {
      alert("Failed to initialize database connector. Ensure AlaSQL CDN is loaded.");
    }
  });
}

// File Parser Engine
function handleFileUpload(file) {
  const name = file.name;
  const extension = name.split('.').pop().toLowerCase();
  
  const reader = new FileReader();

  if (extension === 'csv') {
    reader.onload = function(e) {
      const text = e.target.result;
      Papa.parse(text, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: function(results) {
          if (results.data && results.data.length > 0) {
            loadDataset(results.data, name);
          } else {
            alert("The uploaded CSV file is empty!");
          }
        },
        error: function(err) {
          alert("CSV Parsing Error: " + err.message);
        }
      });
    };
    reader.readAsText(file);
  } 
  else if (extension === 'xlsx' || extension === 'xls') {
    reader.onload = function(e) {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        
        // Grab the first sheet name
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Convert to JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: null });
        if (jsonData.length > 0) {
          loadDataset(jsonData, `${name} (${firstSheetName})`);
        } else {
          alert("The uploaded Excel sheet is empty!");
        }
      } catch (err) {
        alert("Excel Parsing Error: " + err.message);
      }
    };
    reader.readAsArrayBuffer(file);
  } 
  else {
    alert("Unsupported file format! Please upload .csv, .xlsx, or .xls");
  }
}

// ================= DATA NORMALIZER / MAPPING =================
function normalizeDataset(data) {
  if (!data || data.length === 0) return [];
  const keys = Object.keys(data[0]);

  // Case-insensitive matcher for fields
  const mapping = {
    date: keys.find(k => /date/i.test(k)),
    product: keys.find(k => /product|item/i.test(k)) || keys.find(k => /name/i.test(k)),
    category: keys.find(k => /category|type/i.test(k)),
    price: keys.find(k => /price|rate|cost/i.test(k)),
    quantity: keys.find(k => /quantity|qty|units|count/i.test(k)),
    revenue: keys.find(k => /revenue|sales|total|amount/i.test(k)),
    region: keys.find(k => /region|state|city|country|territory/i.test(k)),
    payment: keys.find(k => /payment|method/i.test(k))
  };

  return data.map((row, idx) => {
    const qty = parseInt(row[mapping.quantity] !== undefined && row[mapping.quantity] !== null ? row[mapping.quantity] : 1);
    const price = parseFloat(row[mapping.price] !== undefined && row[mapping.price] !== null ? row[mapping.price] : 0);
    const discount = parseFloat(row.DiscountPct || row.discount_pct || row.discount || 0);

    // If revenue doesn't exist, calculate it: qty * price * (1 - discount/100)
    let revenue = 0;
    if (row[mapping.revenue] !== undefined && row[mapping.revenue] !== null) {
      revenue = parseFloat(row[mapping.revenue]);
    } else {
      revenue = qty * price * (1 - discount / 100);
    }
    
    // Normalize date format
    let dateVal = row[mapping.date] || new Date().toISOString().split('T')[0];
    if (typeof dateVal === 'number') {
      // Excel serial date number
      const dateObj = new Date((dateVal - 25569) * 86400 * 1000);
      dateVal = dateObj.toISOString().split('T')[0];
    } else if (typeof dateVal === 'string' && (dateVal.includes('/') || dateVal.includes('-'))) {
      try {
        const dateObj = new Date(dateVal);
        if (!isNaN(dateObj.getTime())) {
          dateVal = dateObj.toISOString().split('T')[0];
        }
      } catch (e) {}
    }

    return {
      OrderID: row.OrderID || row.order_id || row.id || `REC-${1000 + idx}`,
      Date: dateVal,
      Product: row[mapping.product] || "General Item",
      Category: row[mapping.category] || "General Product Line",
      Price: price || (qty > 0 ? Math.round(revenue / qty) : 0),
      Quantity: qty,
      DiscountPct: discount,
      Revenue: Math.round(revenue * 100) / 100,
      Region: row[mapping.region] || "Global",
      PaymentMethod: row[mapping.payment] || "Standard Checkout"
    };
  });
}

function loadDataset(rawArray, name) {
  try {
    const normalized = normalizeDataset(rawArray);
    state.rawData = normalized;
    state.activeDatasetName = name;
    
    // Enable tabs
    toggleDashboardAccess(true);
    updateStatusIndicator(true, name);
    
    // Seed filters with loaded data variables
    initFiltersData();
    applyFilters();
    
    // Switch to Overview dashboard
    switchView('overview-tab');
  } catch (err) {
    alert("Error loading dataset structure: " + err.message);
    console.error(err);
  }
}

function updateStatusIndicator(active, name) {
  const dot = document.getElementById('dataset-status-dot');
  const text = document.getElementById('dataset-status-name');
  if (active) {
    dot.className = "indicator-dot active";
    text.innerText = name;
  } else {
    dot.className = "indicator-dot";
    text.innerText = "No Active Dataset";
  }
}

// ================= FILTER MANAGEMENT =================
function setupFilters() {
  const dateStart = document.getElementById('filter-date-start');
  const dateEnd = document.getElementById('filter-date-end');
  const region = document.getElementById('filter-region');
  const category = document.getElementById('filter-category');
  
  const resetBtn = document.getElementById('btn-reset-filters');
  const exportBtn = document.getElementById('btn-export-csv');

  const filterChangeHandler = () => {
    state.filters.dateStart = dateStart.value;
    state.filters.dateEnd = dateEnd.value;
    state.filters.region = region.value;
    state.filters.category = category.value;
    applyFilters();
  };

  dateStart.addEventListener('change', filterChangeHandler);
  dateEnd.addEventListener('change', filterChangeHandler);
  region.addEventListener('change', filterChangeHandler);
  category.addEventListener('change', filterChangeHandler);

  resetBtn.addEventListener('click', () => {
    resetFiltersUI();
  });

  exportBtn.addEventListener('click', () => {
    exportToCSV(state.filteredData, `Filtered_Sales_${state.activeDatasetName.replace(/[^a-zA-Z0-9]/g, '_')}`);
  });
}

function initFiltersData() {
  const dates = state.rawData.map(d => new Date(d.Date)).filter(d => !isNaN(d.getTime()));
  
  if (dates.length > 0) {
    // Find min and max dates
    const minDateObj = new Date(Math.min(...dates));
    const maxDateObj = new Date(Math.max(...dates));

    const minDateStr = minDateObj.toISOString().split('T')[0];
    const maxDateStr = maxDateObj.toISOString().split('T')[0];

    document.getElementById('filter-date-start').value = minDateStr;
    document.getElementById('filter-date-end').value = maxDateStr;
    
    state.filters.dateStart = minDateStr;
    state.filters.dateEnd = maxDateStr;
  }

  // Regions Dropdown
  const regions = [...new Set(state.rawData.map(item => item.Region))].sort();
  const regionSelect = document.getElementById('filter-region');
  regionSelect.innerHTML = '<option value="ALL">All Regions</option>';
  regions.forEach(r => {
    if (r) {
      const opt = document.createElement('option');
      opt.value = r;
      opt.innerText = r;
      regionSelect.appendChild(opt);
    }
  });

  // Categories Dropdown
  const categories = [...new Set(state.rawData.map(item => item.Category))].sort();
  const catSelect = document.getElementById('filter-category');
  catSelect.innerHTML = '<option value="ALL">All Categories</option>';
  categories.forEach(c => {
    if (c) {
      const opt = document.createElement('option');
      opt.value = c;
      opt.innerText = c;
      catSelect.appendChild(opt);
    }
  });

  regionSelect.value = 'ALL';
  catSelect.value = 'ALL';
  state.filters.region = 'ALL';
  state.filters.category = 'ALL';
}

function resetFiltersUI() {
  initFiltersData();
  applyFilters();
}

function applyFilters() {
  state.filteredData = state.rawData.filter(row => {
    // 1. Date Filter
    if (state.filters.dateStart && row.Date < state.filters.dateStart) return false;
    if (state.filters.dateEnd && row.Date > state.filters.dateEnd) return false;

    // 2. Region Filter
    if (state.filters.region !== 'ALL' && row.Region !== state.filters.region) return false;

    // 3. Category Filter
    if (state.filters.category !== 'ALL' && row.Category !== state.filters.category) return false;

    return true;
  });

  // Recalculate KPIs
  updateKPIs();

  // Redraw charts if we are on the dashboard tab
  if (state.activeTab === 'overview-tab') {
    renderDashboardCharts();
  }

  // Update Data explorer list page
  state.pagination.currentPage = 1;
  renderExplorerTable();
}

// ================= KPI CALCULATIONS =================
function updateKPIs() {
  const data = state.filteredData;
  if (data.length === 0) {
    document.getElementById('kpi-rev-value').innerText = "$0.00";
    document.getElementById('kpi-orders-value').innerText = "0";
    document.getElementById('kpi-aov-value').innerText = "$0.00";
    document.getElementById('kpi-disc-value').innerText = "0.0%";
    return;
  }

  let totalRev = 0;
  let totalQty = 0;
  let sumDiscount = 0;

  data.forEach(row => {
    totalRev += row.Revenue;
    totalQty += row.Quantity;
    sumDiscount += row.DiscountPct;
  });

  const aov = totalRev / data.length;
  const avgDiscount = sumDiscount / data.length;

  document.getElementById('kpi-rev-value').innerText = `$${Math.round(totalRev).toLocaleString()}`;
  document.getElementById('kpi-orders-value').innerText = totalQty.toLocaleString();
  document.getElementById('kpi-aov-value').innerText = `$${aov.toFixed(2)}`;
  document.getElementById('kpi-disc-value').innerText = `${avgDiscount.toFixed(1)}%`;

  // Draw trend changes comparing first half of selected period vs last half
  const dates = [...new Set(data.map(d => d.Date))].sort((a,b)=> new Date(a)-new Date(b));
  if (dates.length >= 4) {
    const halfIndex = Math.floor(dates.length / 2);
    const midDate = dates[halfIndex];

    const firstHalfRev = data.filter(r => r.Date < midDate).reduce((acc, row) => acc + row.Revenue, 0);
    const secondHalfRev = data.filter(r => r.Date >= midDate).reduce((acc, row) => acc + row.Revenue, 0);

    const firstHalfOrders = data.filter(r => r.Date < midDate).reduce((acc, row) => acc + row.Quantity, 0);
    const secondHalfOrders = data.filter(r => r.Date >= midDate).reduce((acc, row) => acc + row.Quantity, 0);

    // Rev trend
    const revChange = firstHalfRev > 0 ? ((secondHalfRev - firstHalfRev) / firstHalfRev) * 100 : 0;
    const revTrendEl = document.getElementById('kpi-rev-trend');
    if (revChange >= 0) {
      revTrendEl.className = "kpi-trend positive";
      revTrendEl.innerHTML = `<i data-lucide="trending-up"></i><span>+${revChange.toFixed(1)}% MoM*</span>`;
    } else {
      revTrendEl.className = "kpi-trend negative";
      revTrendEl.innerHTML = `<i data-lucide="trending-down"></i><span>${revChange.toFixed(1)}% MoM*</span>`;
    }

    // Orders trend
    const orderChange = firstHalfOrders > 0 ? ((secondHalfOrders - firstHalfOrders) / firstHalfOrders) * 100 : 0;
    const orderTrendEl = document.getElementById('kpi-orders-trend');
    if (orderChange >= 0) {
      orderTrendEl.className = "kpi-trend positive";
      orderTrendEl.innerHTML = `<i data-lucide="trending-up"></i><span>+${orderChange.toFixed(1)}% MoM*</span>`;
    } else {
      orderTrendEl.className = "kpi-trend negative";
      orderTrendEl.innerHTML = `<i data-lucide="trending-down"></i><span>${orderChange.toFixed(1)}% MoM*</span>`;
    }

    // AOV trend
    const countFirstHalf = data.filter(r => r.Date < midDate).length;
    const countSecondHalf = data.filter(r => r.Date >= midDate).length;
    const aovFirst = countFirstHalf > 0 ? (firstHalfRev / countFirstHalf) : 0;
    const aovSecond = countSecondHalf > 0 ? (secondHalfRev / countSecondHalf) : 0;
    const aovChange = aovFirst > 0 ? ((aovSecond - aovFirst) / aovFirst) * 100 : 0;

    const aovTrendEl = document.getElementById('kpi-aov-trend');
    if (aovChange >= 0) {
      aovTrendEl.className = "kpi-trend positive";
      aovTrendEl.innerHTML = `<i data-lucide="trending-up"></i><span>+${aovChange.toFixed(1)}% MoM*</span>`;
    } else {
      aovTrendEl.className = "kpi-trend negative";
      aovTrendEl.innerHTML = `<i data-lucide="trending-down"></i><span>${aovChange.toFixed(1)}% MoM*</span>`;
    }

    lucide.createIcons({ attrs: { class: 'icon-mini' } });
  } else {
    // Insufficient dates to calculate trend split
    document.getElementById('kpi-rev-trend').innerHTML = "<span>No history split</span>";
    document.getElementById('kpi-orders-trend').innerHTML = "<span>No history split</span>";
    document.getElementById('kpi-aov-trend').innerHTML = "<span>No history split</span>";
  }
}

// ================= VISUALIZATIONS CALLS =================
function renderDashboardCharts() {
  if (state.filteredData.length === 0) {
    destroyAllCharts();
    return;
  }
  
  // Render charts dynamically using the wrapper
  renderTrendChart('canvas-trend', state.filteredData);
  renderCategoryChart('canvas-category', state.filteredData);
  renderProductChart('canvas-products', state.filteredData);
  renderRegionChart('canvas-regions', state.filteredData);
  renderPaymentChart('canvas-payments', state.filteredData);
}

// ================= DATA EXPLORER =================
function setupDataExplorer() {
  const searchInput = document.getElementById('explorer-search');
  const prevBtn = document.getElementById('btn-explorer-prev');
  const nextBtn = document.getElementById('btn-explorer-next');
  const exportBtn = document.getElementById('btn-explorer-export');

  searchInput.addEventListener('input', (e) => {
    state.pagination.searchTerm = e.target.value.trim().toLowerCase();
    state.pagination.currentPage = 1;
    renderExplorerTable();
  });

  prevBtn.addEventListener('click', () => {
    if (state.pagination.currentPage > 1) {
      state.pagination.currentPage--;
      renderExplorerTable();
    }
  });

  nextBtn.addEventListener('click', () => {
    const totalFiltered = getExplorerFilteredData().length;
    const maxPage = Math.ceil(totalFiltered / state.pagination.pageSize);
    if (state.pagination.currentPage < maxPage) {
      state.pagination.currentPage++;
      renderExplorerTable();
    }
  });

  exportBtn.addEventListener('click', () => {
    const dataToExport = getExplorerFilteredData();
    exportToCSV(dataToExport, `Data_Export_${state.activeDatasetName.replace(/[^a-zA-Z0-9]/g, '_')}`);
  });
}

function getExplorerFilteredData() {
  const term = state.pagination.searchTerm;
  if (!term) return state.filteredData;
  
  return state.filteredData.filter(row => {
    return (
      (row.Product && row.Product.toLowerCase().includes(term)) ||
      (row.Region && row.Region.toLowerCase().includes(term)) ||
      (row.Category && row.Category.toLowerCase().includes(term)) ||
      (row.OrderID && row.OrderID.toString().toLowerCase().includes(term))
    );
  });
}

function renderExplorerTable() {
  const tableHeader = document.getElementById('explorer-table-header');
  const tableBody = document.getElementById('explorer-table-body');
  const pageInfo = document.getElementById('explorer-page-info');

  const filtered = getExplorerFilteredData();

  if (state.rawData.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 40px; color: var(--text-muted);">No dataset active. Go to Welcome screen to load one.</td></tr>`;
    return;
  }

  // Draw Headers once based on mapped keys
  const keys = ['OrderID', 'Date', 'Product', 'Category', 'Price', 'Quantity', 'DiscountPct', 'Revenue', 'Region', 'PaymentMethod'];
  tableHeader.innerHTML = keys.map(k => `<th>${k}</th>`).join('');

  if (filtered.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="${keys.length}" style="text-align: center; padding: 40px; color: var(--text-muted);">No records match your search criteria.</td></tr>`;
    pageInfo.innerText = "Showing 0 to 0 of 0 items";
    return;
  }

  const startIdx = (state.pagination.currentPage - 1) * state.pagination.pageSize;
  const endIdx = Math.min(startIdx + state.pagination.pageSize, filtered.length);
  const paginatedList = filtered.slice(startIdx, endIdx);

  // Render Rows
  tableBody.innerHTML = paginatedList.map(row => {
    return `<tr>
      <td>${row.OrderID}</td>
      <td>${row.Date}</td>
      <td style="font-weight: 500; color: #fff;">${row.Product}</td>
      <td><span class="badge badge-purple">${row.Category}</span></td>
      <td>$${parseFloat(row.Price).toFixed(2)}</td>
      <td>${row.Quantity}</td>
      <td>${row.DiscountPct}%</td>
      <td style="font-weight: 600; color: #10b981;">$${parseFloat(row.Revenue).toFixed(2)}</td>
      <td><span class="badge badge-blue">${row.Region}</span></td>
      <td><span class="badge badge-green">${row.PaymentMethod}</span></td>
    </tr>`;
  }).join('');

  pageInfo.innerText = `Showing ${startIdx + 1} to ${endIdx} of ${filtered.length} items`;

  // Toggle prev/next button disable state
  document.getElementById('btn-explorer-prev').disabled = state.pagination.currentPage === 1;
  document.getElementById('btn-explorer-next').disabled = endIdx >= filtered.length;
}

// ================= SQL PLAYGROUND =================
function setupSQLConsole() {
  const sqlEditor = document.getElementById('sql-editor-input');
  const runBtn = document.getElementById('btn-sql-run');
  const resetBtn = document.getElementById('btn-sql-reset');
  const loadBtn = document.getElementById('btn-sql-load');
  const errorBox = document.getElementById('sql-error-box');

  resetBtn.addEventListener('click', () => {
    sqlEditor.value = DEFAULT_SQL_QUERY;
    errorBox.style.display = 'none';
  });

  runBtn.addEventListener('click', () => {
    runConsoleQuery();
  });

  loadBtn.addEventListener('click', () => {
    if (state.queryResultData && state.queryResultData.length > 0) {
      loadDataset(state.queryResultData, "SQL Query Extract");
    }
  });
}

function runConsoleQuery() {
  const sqlEditor = document.getElementById('sql-editor-input');
  const errorBox = document.getElementById('sql-error-box');
  const loadBtn = document.getElementById('btn-sql-load');
  const rowCountLabel = document.getElementById('sql-rows-count');
  const tableHeader = document.getElementById('sql-table-header');
  const tableBody = document.getElementById('sql-table-body');

  const sql = sqlEditor.value.trim();
  errorBox.style.display = 'none';
  loadBtn.style.display = 'none';

  if (!sql) {
    alert("Please write a SQL statement first.");
    return;
  }

  try {
    const result = executeQuery(sql);

    if (!result.success) {
      // Show query compilation or execution error
      errorBox.innerText = `SQL Syntax Error: ${result.error}`;
      errorBox.style.display = 'block';
      rowCountLabel.innerText = "0 rows returned";
      tableHeader.innerHTML = "";
      tableBody.innerHTML = `<tr><td style="color: var(--color-danger); text-align: center; padding: 30px;">Error executing SQL. Review console logs.</td></tr>`;
      return;
    }

    const rows = result.data;
    state.queryResultData = rows;
    
    rowCountLabel.innerText = `${rows.length} rows returned`;

    if (rows.length === 0) {
      tableHeader.innerHTML = "";
      tableBody.innerHTML = `<tr><td style="text-align: center; padding: 30px; color: var(--text-muted);">Empty set returned.</td></tr>`;
      return;
    }

    // Render columns
    const columns = result.columns;
    tableHeader.innerHTML = columns.map(c => `<th>${c}</th>`).join('');

    // Render row slices (capped at 50 for performance view in SQL card)
    const displayRows = rows.slice(0, 50);
    tableBody.innerHTML = displayRows.map(r => {
      return `<tr>
        ${columns.map(col => {
          const val = r[col];
          const valStr = val !== null && val !== undefined ? val : 'NULL';
          if (typeof val === 'number') {
            if (col.toLowerCase().includes('revenue') || col.toLowerCase().includes('price') || col.toLowerCase().includes('total')) {
              return `<td style="font-weight:600; color: #10b981;">$${val.toFixed(2)}</td>`;
            }
            return `<td>${val}</td>`;
          }
          return `<td>${valStr}</td>`;
        }).join('')}
      </tr>`;
    }).join('');

    // If query output has columns that match dashboard specifications, show "Load to Dashboard"
    const hasRequiredCols = columns.some(c => /revenue|total|sales/i.test(c)) && columns.some(c => /date/i.test(c));
    if (hasRequiredCols) {
      loadBtn.style.display = 'inline-flex';
    } else {
      // Also show load button if length of columns is > 3
      if (columns.length >= 4) {
        loadBtn.style.display = 'inline-flex';
      }
    }

    lucide.createIcons();

  } catch (err) {
    errorBox.innerText = `Runtime Error: ${err.message}`;
    errorBox.style.display = 'block';
  }
}

// ================= BUSINESS INSIGHTS TAB =================
function renderInsightsTab() {
  const container = document.getElementById('insights-container');
  const insights = generateInsights(state.filteredData);

  if (state.filteredData.length === 0) {
    container.innerHTML = `<div class="glass-panel" style="padding: 40px; text-align: center; color: var(--text-muted);">No dataset loaded. Generate insights on active data.</div>`;
    return;
  }

  container.innerHTML = insights.map(ins => {
    let iconName = 'info';
    if (ins.type === 'positive') iconName = 'check-circle';
    if (ins.type === 'warning') iconName = 'alert-triangle';
    if (ins.type === 'idea') iconName = 'zap';

    return `
      <div class="insight-card glass-panel ${ins.type}">
        <div class="insight-card-icon">
          <i data-lucide="${iconName}"></i>
        </div>
        
        <div class="insight-details">
          <h4>${ins.title}</h4>
          <p>${ins.description}</p>
          <div class="insight-action-callout">
            <i data-lucide="arrow-right-circle" style="width: 14px; height: 14px; color: var(--color-primary);"></i>
            <span><strong>Recommendation:</strong> ${ins.action}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  lucide.createIcons();
}

// ================= EXPORT HELPER =================
function exportToCSV(data, filename) {
  if (!data || data.length === 0) {
    alert("No data available to export.");
    return;
  }

  const csv = Papa.unparse(data);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement("a");

  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${filename}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
