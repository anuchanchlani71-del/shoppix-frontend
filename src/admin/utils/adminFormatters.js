export const exportRowsToCsv = (filename, headers, rows) => {
  const csvEscape = (cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`
  const csvContent = [
    headers.map(csvEscape).join(','),
    ...rows.map((r) => r.map(csvEscape).join(',')),
  ].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export const formatINR = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`

export const formatCompactINR = (amount) => {
  const num = Number(amount || 0)
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)}Cr`
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)}L`
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}K`
  return formatINR(num)
}

const getPreferredDateFormat = () => {
  try {
    const raw = localStorage.getItem('shoppix_admin_prefs')
    if (!raw) return 'DD MMM YYYY'
    const parsed = JSON.parse(raw)
    return parsed?.dateFormat || 'DD MMM YYYY'
  } catch {
    return 'DD MMM YYYY'
  }
}

export const formatDateShort = (value, preferredFormat) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  const fmt = preferredFormat || getPreferredDateFormat()
  if (fmt === 'YYYY-MM-DD') {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  if (fmt === 'DD/MM/YYYY') {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${d}/${m}/${y}`
  }

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export const getInitials = (name) => {
  if (!name || typeof name !== 'string') return 'A'
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p.charAt(0))
      .join('')
      .toUpperCase() || 'A'
  )
}

export const computeCatalogAnalytics = (products = [], categories = []) => {
  const totalProducts = products.length
  const activeProductsCount = products.filter((p) => p.isActive !== false).length
  const inactiveProductsCount = totalProducts - activeProductsCount
  const activeCategories = categories.filter((c) => c.isActive !== false).length
  const inactiveCategories = categories.filter((c) => c.isActive === false).length

  let totalStockUnits = 0
  let catalogInventoryValue = 0
  let outOfStockCount = 0
  let lowStockCount = 0
  let inStockHealthyCount = 0
  let featuredCount = 0
  let discountedCount = 0
  let ratingSum = 0
  let ratedProductsCount = 0
  let totalReviews = 0

  const categoryMap = new Map()
  categories.forEach((cat) => {
    categoryMap.set(String(cat._id), {
      id: String(cat._id),
      name: cat.name,
      slug: cat.slug,
      isActive: cat.isActive !== false,
      productCount: 0,
      stockUnits: 0,
      inventoryValue: 0,
      avgPrice: 0,
      _priceSum: 0,
    })
  })

  const priceBuckets = [
    { label: 'Under ₹1K', min: 0, max: 999, count: 0 },
    { label: '₹1K – ₹3K', min: 1000, max: 2999, count: 0 },
    { label: '₹3K – ₹7K', min: 3000, max: 6999, count: 0 },
    { label: '₹7K+', min: 7000, max: Infinity, count: 0 },
  ]

  products.forEach((p) => {
    const price = Number(p.price) || 0
    const stock = Number(p.stock) || 0
    const rating = Number(p.rating) || 0
    const reviews = Number(p.reviewCount) || 0

    totalStockUnits += stock
    catalogInventoryValue += price * stock
    totalReviews += reviews

    if (stock === 0) outOfStockCount += 1
    else if (stock <= 10) lowStockCount += 1
    else inStockHealthyCount += 1

    if (p.isFeatured) featuredCount += 1
    if (Number(p.discountPercent) > 0 || (p.originalPrice && Number(p.originalPrice) > price)) {
      discountedCount += 1
    }
    if (rating > 0) {
      ratingSum += rating
      ratedProductsCount += 1
    }

    const bucket = priceBuckets.find((b) => price >= b.min && price <= b.max)
    if (bucket) bucket.count += 1

    const catRefId = p.categoryId?._id ? String(p.categoryId._id) : p.categoryId ? String(p.categoryId) : ''
    let entry = catRefId ? categoryMap.get(catRefId) : null
    if (!entry) {
      const catName = p.category || 'Uncategorized'
      const existingByName = Array.from(categoryMap.values()).find(
        (c) => c.name.toLowerCase() === catName.toLowerCase()
      )
      if (existingByName) {
        entry = existingByName
      } else {
        entry = {
          id: `name-${catName.toLowerCase()}`,
          name: catName,
          slug: catName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          isActive: true,
          productCount: 0,
          stockUnits: 0,
          inventoryValue: 0,
          avgPrice: 0,
          _priceSum: 0,
        }
        categoryMap.set(entry.id, entry)
      }
    }
    entry.productCount += 1
    entry.stockUnits += stock
    entry.inventoryValue += price * stock
    entry._priceSum += price
  })

  const categoryBreakdown = Array.from(categoryMap.values())
    .map((c) => ({
      ...c,
      avgPrice: c.productCount > 0 ? Math.round(c._priceSum / c.productCount) : 0,
    }))
    .sort((a, b) => b.inventoryValue - a.inventoryValue || b.productCount - a.productCount)

  const avgRating = ratedProductsCount > 0 ? (ratingSum / ratedProductsCount).toFixed(1) : '0.0'

  const topRatedProducts = [...products]
    .sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0) || (Number(b.reviewCount) || 0) - (Number(a.reviewCount) || 0))
    .slice(0, 5)

  const recentProducts = [...products]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 6)

  const stockAlerts = products
    .filter((p) => Number(p.stock) <= 10)
    .sort((a, b) => Number(a.stock) - Number(b.stock))
    .slice(0, 8)

  return {
    totalProducts,
    activeProductsCount,
    inactiveProductsCount,
    totalCategories: categories.length,
    activeCategories,
    inactiveCategories,
    totalStockUnits,
    catalogInventoryValue,
    outOfStockCount,
    lowStockCount,
    inStockHealthyCount,
    featuredCount,
    discountedCount,
    avgRating,
    totalReviews,
    categoryBreakdown,
    priceBuckets,
    topRatedProducts,
    recentProducts,
    stockAlerts,
  }
}
