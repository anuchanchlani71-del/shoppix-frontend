const galleryImages = {
  fashion: [
    'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1100&q=85',
  ],
  electronics: [
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1100&q=85',
  ],
  shoes: [
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1100&q=85',
  ],
  accessories: [
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1100&q=85',
  ],
}

const categoryColors = {
  fashion: [
    { name: 'Midnight', hex: '#1e293b' },
    { name: 'Ivory', hex: '#e7e5e4' },
    { name: 'Sky', hex: '#93c5fd' },
  ],
  electronics: [
    { name: 'Black', hex: '#1f2937' },
    { name: 'Silver', hex: '#cbd5e1' },
    { name: 'Blue', hex: '#2563eb' },
  ],
  shoes: [
    { name: 'White', hex: '#f8fafc' },
    { name: 'Red', hex: '#ef4444' },
    { name: 'Black', hex: '#1f2937' },
  ],
  accessories: [
    { name: 'Gold', hex: '#d6a64f' },
    { name: 'Silver', hex: '#cbd5e1' },
    { name: 'Black', hex: '#1f2937' },
  ],
}

const fallbackImage =
  'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=1100&q=85'

const toCategorySlug = (category) =>
  String(category || 'other')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'other'

const normalizeColors = (colors) => {
  if (!Array.isArray(colors)) return null

  const normalized = colors
    .map((color, index) => {
      if (typeof color === 'string') {
        return { name: color, hex: '#2563eb' }
      }
      if (color && typeof color === 'object') {
        return {
          name: color.name || color.label || `Option ${index + 1}`,
          hex: color.hex || color.value || '#2563eb',
        }
      }
      return null
    })
    .filter(Boolean)

  return normalized.length > 0 ? normalized : null
}

export const mapBackendProduct = (product) => {
  const id = product._id || product.id
  const category = product.category || 'Other'
  const categorySlug = toCategorySlug(category)
  const categoryGallery = galleryImages[categorySlug] || [fallbackImage]
  const image = product.image || categoryGallery[0] || fallbackImage
  const price = Number(product.price) || 0
  const originalPrice = Number(product.originalPrice) ||
    (price > 0 ? Math.round(price * 1.2) : 0)
  const discountPercent = product.discountPercent != null
    ? Number(product.discountPercent)
    : originalPrice > price
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : 0

  const backendGallery = product.gallery || product.images || product.galleryImages
  const gallery = Array.isArray(backendGallery) && backendGallery.length > 0
    ? [image, ...backendGallery.filter((item) => item && item !== image)].slice(0, 5)
    : [image]

  const rating = Number(product.rating) || 4.5
  const reviewCount = Number(product.reviewCount) || 0
  const shortDescription = product.shortDescription || product.description || 'A quality pick from the SHOPPIX collection.'
  const specifications = Array.isArray(product.specifications) && product.specifications.length > 0
    ? product.specifications
    : [
        { label: 'Category', value: category },
        { label: 'Collection', value: 'SHOPPIX Essentials' },
        { label: 'Availability', value: Number(product.stock) > 0 ? 'In stock' : 'Check availability' },
        { label: 'Customer rating', value: `${rating} out of 5` },
      ]

  const details = Array.isArray(product.details) && product.details.length > 0
    ? product.details
    : [shortDescription, 'Selected for thoughtful design and everyday versatility.']

  return {
    ...product,
    _id: id,
    id,
    slug: id ? String(id) : toCategorySlug(product.name),
    name: product.name || 'Unnamed Product',
    category,
    categorySlug,
    image,
    gallery,
    price,
    originalPrice,
    discountPercent,
    rating,
    reviewCount,
    shortDescription,
    description: product.description || shortDescription,
    colors: normalizeColors(product.colors) || categoryColors[categorySlug] || [
      { name: 'Standard', hex: '#2563eb' },
    ],
    sizes: Array.isArray(product.sizes) ? product.sizes : (
      categorySlug === 'fashion'
        ? ['XS', 'S', 'M', 'L', 'XL']
        : categorySlug === 'shoes'
          ? ['6', '7', '8', '9', '10']
          : []
    ),
    specifications,
    details,
  }
}

export const findProductById = (products, id) =>
  products.find((product) => String(product._id || product.id) === String(id))

export const getRelatedProducts = (product, products) =>
  products
    .filter((item) => String(item._id || item.id) !== String(product._id || product.id) &&
      item.categorySlug === product.categorySlug)
    .concat(products.filter((item) =>
      String(item._id || item.id) !== String(product._id || product.id) &&
      item.categorySlug !== product.categorySlug))
    .slice(0, 4)

export const formatPrice = (price) => `₹${Number(price || 0).toLocaleString('en-IN')}`
