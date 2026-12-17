import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import ProductCard from '../components/ProductCard'
import { formatPrice } from '../data/products'
import { animateCardsStagger, attach3DTilt, gsap } from '../utils/gsapSetup'
import './ShopPage.css'

const sortOptions = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest Arrivals' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
]

function ShopPage({
  products = [],
  productsLoading = false,
  productsError = '',
  categories = [],
  wishlistIds = new Set(),
  onOpenProduct,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
}) {
  // UI-only control states (no real filtering, sorting, or search logic)
  const [searchUi, setSearchUi] = useState('')
  const [selectedCategoriesUi, setSelectedCategoriesUi] = useState([])
  const [priceCapUi, setPriceCapUi] = useState(10000)
  const [sortUi, setSortUi] = useState('featured')
  const [activePageUi, setActivePageUi] = useState(1)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const gridRef = useRef(null)

  const displayCategories = useMemo(() => {
    const map = new Map()
    categories.forEach((cat) => {
      if (cat?.name) {
        map.set(cat.name.toLowerCase(), cat.name)
      }
    })
    products.forEach((product) => {
      if (product?.category) {
        map.set(product.category.toLowerCase(), product.category)
      }
    })
    return Array.from(map.values())
  }, [categories, products])

  useEffect(() => {
    const gridEl = gridRef.current
    if (!gridEl || productsLoading || products.length === 0) return undefined

    const ctx = gsap.context(() => {
      animateCardsStagger('.product-card', gridEl, {
        y: 28,
        rotateX: 7,
        scale: 0.97,
        stagger: 0.07,
        duration: 0.7,
      })
    }, gridRef)

    const cleanupTilt = attach3DTilt(gridEl.querySelectorAll('.product-card'), {
      maxTilt: 6.5,
      liftY: -7,
      scale: 1.02,
    })

    return () => {
      cleanupTilt()
      ctx.revert()
    }
  }, [productsLoading, products.length])

  const handleCategoryToggleUi = (name) => {
    setSelectedCategoriesUi((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    )
  }

  const handleResetUi = () => {
    setSearchUi('')
    setSelectedCategoriesUi([])
    setPriceCapUi(10000)
    setSortUi('featured')
    setActivePageUi(1)
  }

  return (
    <main className="shop-page">
      {/* HEADER & BREADCRUMB */}
      <motion.section
        className="shop-header"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="shop-header-inner">
          <nav className="shop-breadcrumb" aria-label="Breadcrumb">
            <a
              href="/"
              onClick={(event) => {
                event.preventDefault()
                onNavigate?.('/')
              }}
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Shop</span>
          </nav>

          <div className="shop-title-row">
            <div>
              <span className="shop-eyebrow">THE SHOPPIX CATALOG</span>
              <h1>All Products</h1>
              <p>Explore our complete collection of fashion, electronics, footwear, and accessories.</p>
            </div>
            <div className="shop-count-pill">
              <strong>{products.length}</strong>
              <span>{products.length === 1 ? 'Product' : 'Products'}</span>
            </div>
          </div>
        </div>
      </motion.section>

      {/* MAIN SHOP LAYOUT */}
      <section className="shop-layout">
        {/* MOBILE FILTER BAR */}
        <div className="shop-mobile-bar">
          <button
            type="button"
            className="shop-mobile-filter-btn"
            aria-expanded={mobileFiltersOpen}
            aria-controls="shop-filter-sidebar"
            onClick={() => setMobileFiltersOpen((open) => !open)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 6h16M7 12h10M10 18h4" />
            </svg>
            <span>{mobileFiltersOpen ? 'Hide Filters' : 'Filters'}</span>
            {selectedCategoriesUi.length > 0 && (
              <b className="shop-filter-badge">{selectedCategoriesUi.length}</b>
            )}
          </button>

          <div className="shop-sort-wrap">
            <label htmlFor="shop-sort-mobile" className="sr-only">Sort products</label>
            <select
              id="shop-sort-mobile"
              value={sortUi}
              onChange={(event) => setSortUi(event.target.value)}
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  Sort: {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* FILTER SIDEBAR */}
        <aside
          id="shop-filter-sidebar"
          className={`shop-sidebar ${mobileFiltersOpen ? 'is-open' : ''}`}
          aria-label="Product filters"
        >
          <div className="shop-sidebar-head">
            <h2>Filters</h2>
            <button type="button" className="shop-clear-btn" onClick={handleResetUi}>
              Reset
            </button>
          </div>

          <div className="shop-filter-group">
            <h3>Categories</h3>
            {displayCategories.length === 0 ? (
              <p className="shop-filter-empty">No categories available.</p>
            ) : (
              <div className="shop-category-list">
                {displayCategories.map((name) => {
                  const checked = selectedCategoriesUi.includes(name)
                  return (
                    <label key={name} className={`shop-checkbox-item ${checked ? 'is-selected' : ''}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleCategoryToggleUi(name)}
                      />
                      <span>{name}</span>
                    </label>
                  )
                })}
              </div>
            )}
          </div>

          <div className="shop-filter-group">
            <div className="shop-price-head">
              <h3>Price Range</h3>
              <span>Up to {formatPrice(priceCapUi)}</span>
            </div>
            <input
              type="range"
              className="shop-price-slider"
              min={500}
              max={10000}
              step={250}
              value={priceCapUi}
              aria-label="Maximum price range"
              onChange={(event) => setPriceCapUi(Number(event.target.value))}
            />
            <div className="shop-price-bounds">
              <span>{formatPrice(500)}</span>
              <span>{formatPrice(10000)}</span>
            </div>
          </div>

          <div className="shop-filter-group">
            <h3>Availability</h3>
            <div className="shop-chip-row">
              <button type="button" className="shop-chip is-active">All Items</button>
              <button type="button" className="shop-chip">In Stock</button>
              <button type="button" className="shop-chip">On Sale</button>
            </div>
          </div>
        </aside>

        {/* PRODUCTS CONTENT */}
        <div className="shop-content">
          {/* TOOLBAR */}
          <div className="shop-toolbar">
            <div className="shop-search-box">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.8-3.8" />
              </svg>
              <input
                type="search"
                value={searchUi}
                onChange={(event) => setSearchUi(event.target.value)}
                placeholder="Search products in catalog..."
                aria-label="Search products in catalog"
              />
            </div>

            <div className="shop-toolbar-right">
              <span className="shop-showing">
                Showing {products.length} {products.length === 1 ? 'item' : 'items'}
              </span>
              <div className="shop-sort-wrap shop-sort-wrap--desktop">
                <label htmlFor="shop-sort-desktop">Sort by</label>
                <select
                  id="shop-sort-desktop"
                  value={sortUi}
                  onChange={(event) => setSortUi(event.target.value)}
                >
                  {sortOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* GRID / STATES */}
          {productsLoading ? (
            <div className="shop-product-grid" aria-label="Loading products">
              {[0, 1, 2, 3, 4, 5].map((slot) => (
                <div className="skeleton-card" key={slot} />
              ))}
            </div>
          ) : productsError ? (
            <div className="shop-state shop-state--error">
              <p>{productsError}</p>
            </div>
          ) : products.length === 0 ? (
            <div className="shop-state">
              <h3>No products available</h3>
              <p>Check back soon for new arrivals in the SHOPPIX catalog.</p>
            </div>
          ) : (
            <div className="shop-product-grid" ref={gridRef}>
              {products.map((product) => (
                <ProductCard
                  key={product._id || product.id}
                  product={product}
                  isSaved={wishlistIds.has(String(product._id || product.id))}
                  onOpen={onOpenProduct}
                  onToggleWishlist={onToggleWishlist}
                  onAddToCart={onAddToCart}
                />
              ))}
            </div>
          )}

          {/* PAGINATION UI */}
          <nav className="shop-pagination" aria-label="Shop pagination">
            <button
              type="button"
              className="shop-page-btn"
              disabled={activePageUi === 1}
              onClick={() => setActivePageUi((page) => Math.max(1, page - 1))}
            >
              ← Previous
            </button>
            <div className="shop-page-numbers">
              {[1, 2, 3].map((page) => (
                <button
                  type="button"
                  key={page}
                  className={`shop-page-num ${activePageUi === page ? 'is-active' : ''}`}
                  aria-current={activePageUi === page ? 'page' : undefined}
                  onClick={() => setActivePageUi(page)}
                >
                  {page}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="shop-page-btn"
              disabled={activePageUi === 3}
              onClick={() => setActivePageUi((page) => Math.min(3, page + 1))}
            >
              Next →
            </button>
          </nav>
        </div>
      </section>
    </main>
  )
}

export default ShopPage
