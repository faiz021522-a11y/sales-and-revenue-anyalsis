// insights.js - Automated Business Insights & Recommendations Engine

/**
 * Analyze dataset and return a list of actionable business insights
 * @param {Array} data - Array of order objects
 * @returns {Array} List of insight objects
 */
export function generateInsights(data) {
  if (!data || data.length === 0) {
    return [
      {
        type: 'info',
        title: 'No Data Loaded',
        description: 'Please load a dataset to generate business insights.',
        action: 'Select a sample dataset or upload a file to get started.'
      }
    ];
  }

  const insights = [];

  // 1. Calculate General Sums
  let totalRevenue = 0;
  let totalUnits = 0;
  let totalDiscount = 0;
  const categories = {};
  const products = {};
  const regions = {};
  const dateSales = {};

  data.forEach(item => {
    const rev = parseFloat(item.Revenue || item.revenue || 0);
    const qty = parseInt(item.Quantity || item.quantity || 1);
    const disc = parseFloat(item.DiscountPct || item.discount_pct || item.discount || 0);
    const cat = item.Category || item.category || 'Other';
    const prod = item.Product || item.product || 'Unknown';
    const reg = item.Region || item.region || 'Other';
    const date = item.Date || item.date;

    totalRevenue += rev;
    totalUnits += qty;
    totalDiscount += disc;

    categories[cat] = (categories[cat] || 0) + rev;
    products[prod] = (products[prod] || 0) + rev;
    regions[reg] = (regions[reg] || 0) + rev;

    if (date) {
      dateSales[date] = (dateSales[date] || 0) + rev;
    }
  });

  const avgDiscount = totalDiscount / data.length;
  const aov = totalRevenue / data.length;

  // 2. Identify Top Contributors
  const sortedCategories = Object.entries(categories).sort((a, b) => b[1] - a[1]);
  const sortedProducts = Object.entries(products).sort((a, b) => b[1] - a[1]);
  const sortedRegions = Object.entries(regions).sort((a, b) => b[1] - a[1]);

  const topCategory = sortedCategories[0];
  const topProduct = sortedProducts[0];
  const topRegion = sortedRegions[0];

  // A. Pareto Analysis (80/20 Rule check)
  const topCatPct = (topCategory[1] / totalRevenue) * 100;
  if (topCatPct > 40) {
    insights.push({
      type: 'warning',
      title: 'High Category Dependency',
      description: `The <strong>${topCategory[0]}</strong> category is generating <strong>${topCatPct.toFixed(1)}%</strong> of your total revenue ($${Math.round(topCategory[1]).toLocaleString()}).`,
      action: 'Consider expanding product lines in other categories to diversify and mitigate dependency risks.'
    });
  } else {
    insights.push({
      type: 'positive',
      title: 'Healthy Category Mix',
      description: `Your sales are well-distributed. The leading category, <strong>${topCategory[0]}</strong>, contributes a healthy <strong>${topCatPct.toFixed(1)}%</strong> of total sales.`,
      action: 'Continue supporting your top categories while seeding marketing tests for emerging categories.'
    });
  }

  // B. Product Concentration
  const topProdPct = (topProduct[1] / totalRevenue) * 100;
  if (topProdPct > 25) {
    insights.push({
      type: 'warning',
      title: 'High Product Concentration',
      description: `Your top product, <strong>${topProduct[0]}</strong>, generates <strong>${topProdPct.toFixed(1)}%</strong> ($${Math.round(topProduct[1]).toLocaleString()}) of your revenue.`,
      action: 'Focus on cross-selling other products in the check-out flow to capitalize on this product\'s traffic and elevate order baskets.'
    });
  } else {
    insights.push({
      type: 'positive',
      title: 'Low Product Concentration Risk',
      description: `Your top-selling product is <strong>${topProduct[0]}</strong>, representing only <strong>${topProdPct.toFixed(1)}%</strong> of revenue.`,
      action: 'This reflects low product-churn risk. Standardize training and inventory across a wider set of items.'
    });
  }

  // C. Growth & Trend Analysis
  const sortedDates = Object.keys(dateSales).sort((a, b) => new Date(a) - new Date(b));
  if (sortedDates.length >= 10) {
    // Split dates into first half and second half
    const halfIndex = Math.floor(sortedDates.length / 2);
    const firstHalfDates = sortedDates.slice(0, halfIndex);
    const secondHalfDates = sortedDates.slice(halfIndex);

    let firstHalfRev = 0;
    let secondHalfRev = 0;

    firstHalfDates.forEach(d => firstHalfRev += dateSales[d]);
    secondHalfDates.forEach(d => secondHalfRev += dateSales[d]);

    const growthRate = ((secondHalfRev - firstHalfRev) / firstHalfRev) * 100;

    if (growthRate > 5) {
      insights.push({
        type: 'positive',
        title: 'Accelerating Revenue Trend',
        description: `Revenue in the second half of the active time range increased by <strong>${growthRate.toFixed(1)}%</strong> compared to the first half.`,
        action: 'Demand is accelerating. Ensure key supplier pipelines are reinforced to prevent inventory out-of-stocks.'
      });
    } else if (growthRate < -5) {
      insights.push({
        type: 'warning',
        title: 'Declining Sales Trajectory',
        description: `Sales revenue fell by <strong>${Math.abs(growthRate).toFixed(1)}%</strong> in the second half of the selected date range.`,
        action: 'Review competitors pricing and consider a targeted re-engagement email sequence to past customers.'
      });
    } else {
      insights.push({
        type: 'idea',
        title: 'Stable Revenue Run Rate',
        description: `Your sales velocity is flat (change of <strong>${growthRate.toFixed(1)}%</strong>) across the active period.`,
        action: 'Introduce limited-time bundles or seasonal discounts to break the plateau and trigger purchase urgency.'
      });
    }
  }

  // D. Discount Impact Analysis
  if (avgDiscount > 5) {
    // Analyze if discounted sales are actually driving higher volume
    let discountedOrdersCount = 0;
    let discountedOrdersRev = 0;
    let regularOrdersCount = 0;
    let regularOrdersRev = 0;

    data.forEach(item => {
      const disc = parseFloat(item.DiscountPct || item.discount_pct || item.discount || 0);
      const rev = parseFloat(item.Revenue || item.revenue || 0);
      if (disc > 0) {
        discountedOrdersCount++;
        discountedOrdersRev += rev;
      } else {
        regularOrdersCount++;
        regularOrdersRev += rev;
      }
    });

    const avgDiscountedBasket = discountedOrdersCount > 0 ? (discountedOrdersRev / discountedOrdersCount) : 0;
    const avgRegularBasket = regularOrdersCount > 0 ? (regularOrdersRev / regularOrdersCount) : 0;

    if (avgDiscountedBasket > avgRegularBasket * 1.15) {
      insights.push({
        type: 'idea',
        title: 'Discounts Elevating Basket Sizes',
        description: `Orders with discounts have an average value of <strong>$${Math.round(avgDiscountedBasket)}</strong> compared to regular orders at <strong>$${Math.round(avgRegularBasket)}</strong>.`,
        action: 'Your discount campaign is working to drive bulk purchases. Focus promotions on "buy more, save more" constructs.'
      });
    } else if (avgDiscountedBasket < avgRegularBasket) {
      insights.push({
        type: 'warning',
        title: 'Erosive Discount Strategy',
        description: `Discounted orders averaged <strong>$${Math.round(avgDiscountedBasket)}</strong>, which is lower than undiscounted orders at <strong>$${Math.round(avgRegularBasket)}</strong>.`,
        action: 'Discounts are cannibalizing profit margins without increasing items-per-basket. Restructure promotions to require order minimums (e.g., Save 15% on orders over $100).'
      });
    }
  }

  // E. Regional Outlier
  if (sortedRegions.length > 1) {
    const topRegVal = sortedRegions[0][1];
    const bottomRegVal = sortedRegions[sortedRegions.length - 1][1];
    const regRatio = topRegVal / bottomRegVal;

    if (regRatio > 2.5) {
      insights.push({
        type: 'idea',
        title: 'Geographic Performance Disparity',
        description: `Your highest performing region, <strong>${sortedRegions[0][0]}</strong> ($${Math.round(topRegVal).toLocaleString()}), is outperforming <strong>${sortedRegions[sortedRegions.length - 1][0]}</strong> by <strong>${regRatio.toFixed(1)}x</strong>.`,
        action: 'Examine localization factors in the lower-performing region. Reallocate digital ad budgets from low-performing regions to double-down on the high-performing hub.'
      });
    }
  }

  // F. Peak Sales Days (Weekend vs Weekday)
  let weekendSales = 0;
  let weekdaySales = 0;
  let weekendCount = 0;
  let weekdayCount = 0;

  data.forEach(item => {
    const dStr = item.Date || item.date;
    if (!dStr) return;
    const d = new Date(dStr);
    const day = d.getDay(); // 0 = Sun, 6 = Sat
    const rev = parseFloat(item.Revenue || item.revenue || 0);

    if (day === 0 || day === 6) {
      weekendSales += rev;
      weekendCount++;
    } else {
      weekdaySales += rev;
      weekdayCount++;
    }
  });

  const avgWeekendSales = weekendCount > 0 ? (weekendSales / weekendCount) : 0;
  const avgWeekdaySales = weekdayCount > 0 ? (weekdaySales / weekdayCount) : 0;

  if (avgWeekendSales > avgWeekdaySales * 1.1) {
    const pct = ((avgWeekendSales - avgWeekdaySales) / avgWeekdaySales) * 100;
    insights.push({
      type: 'positive',
      title: 'Weekend Purchase Surge',
      description: `Average revenue on weekends is <strong>${pct.toFixed(1)}% higher</strong> than weekdays ($${Math.round(avgWeekendSales)} vs $${Math.round(avgWeekdaySales)} per day).`,
      action: 'Schedule marketing push notifications and sales newsletters to arrive Friday evenings to capture weekend intent.'
    });
  }

  return insights;
}
