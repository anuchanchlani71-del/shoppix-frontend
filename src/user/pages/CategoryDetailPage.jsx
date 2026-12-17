import { motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { formatPrice, mapBackendProduct } from '../data/products'
import { getCategoryById, getProductsByCategory } from '../services/categoryService'
import { getWishlistItems, toggleWishlistItem } from '../services/wishlistService'
import {
  animateCardsStagger,
  attach3DTilt,
  attachMagneticButton,
  gsap,
} from '../utils/gsapSetup'
import './CategoryDetailPage.css'

function CategoryDetailPage({
  categorySlug,
  products = [],
  loading = false,
  categories = [],
  categoriesLoading = false,
  categoriesError = '',
  onAddToCart,
  onNavigate,
}) {
  const category = categories.find((item) => item.slug === categorySlug)
  const [categoryDetail, setCategoryDetail] = useState(null)
  const [categoryProducts, setCategoryProducts] = useState([])
  const [categoryDetailLoading, setCategoryDetailLoading] = useState(Boolean(category?._id))
  const [categoryDetailError, setCategoryDetailError] = useState('')
  const [wishlistIds, setWishlistIds] = useState(() =>
    new Set(getWishlistItems().map((item) => String(item._id || item.id)))
  )
  const pageRef = useRef(null)

  useEffect(() => {
    const syncWishlist = () => {
      setWishlistIds(new Set(getWishlistItems().map((item) => String(item._id || item.id))))
    }
    window.addEventListener('shoppix-wishlist-change', syncWishlist)
    return () => window.removeEventListener('shoppix-wishlist-change', syncWishlist)
  }, [])

  useEffect(() => {
    if (!category?._id) {
      return undefined
    }

    let isActive = true

    Promise.all([
      getCategoryById(category._id),
      getProductsByCategory(category._id, { page: 1, limit: 100 }),
    ])
      .then(([categoryResponse, productsResponse]) => {
        if (!isActive) return
        setCategoryDetail(
          categoryResponse?.category ||
          categoryResponse?.data ||
          category
        )
        const rawProducts = Array.isArray(productsResponse?.products)
          ? productsResponse.products
          : []
        setCategoryProducts(rawProducts.map(mapBackendProduct).filter((product) => product._id))
      })
      .catch((error) => {
        if (!isActive) return
        setCategoryDetailError(error.response?.data?.message || 'Unable to load category. Please try again.')
      })
      .finally(() => {
        if (isActive) setCategoryDetailLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [category, categorySlug])

  // Derive fallback category & products from product list when category is derived from products
  const derivedFallback = useMemo(() => {
    const matched = products.filter((item) => item.categorySlug === categorySlug)
    if (matched.length === 0) return null
    return {
      category: {
        name: matched[0].category,
        slug: categorySlug,
        image: matched[0].image,
        description: `Browse our curated ${matched[0].category} collection.`,
      },
      products: matched,
    }
  }, [products, categorySlug])

  const currentCategory = categoryDetail || category || derivedFallback?.category
  const displayedProducts = category?._id
    ? categoryProducts
    : (derivedFallback?.products || [])

  useEffect(() => {
    const scope = pageRef.current
    if (!scope || categoriesLoading || categoryDetailLoading) return undefined

    const cleanups = [
      attachMagneticButton(scope.querySelectorAll('.category-detail-back'), 0.2),
    ]

    if (displayedProducts.length === 0) {
      return () => cleanups.forEach((fn) => fn())
    }

    const ctx = gsap.context(() => {
      animateCardsStagger('.category-product-card', '.category-product-grid', {
        y: 30,
        rotateX: 7,
        scale: 0.97,
        stagger: 0.08,
        duration: 0.72,
      })
    }, pageRef)

    cleanups.push(
      attach3DTilt(scope.querySelectorAll('.category-product-card'), {
        maxTilt: 6.5,
        liftY: -7,
        scale: 1.02,
      })
    )

    return () => {
      cleanups.forEach((fn) => fn())
      ctx.revert()
    }
  }, [categoriesLoading, categoryDetailLoading, displayedProducts.length, categorySlug])

  if (categoriesLoading || categoryDetailLoading || (!category && loading)) {
    return (
      <main className="category-detail-page">
        <section className="category-detail-empty">
          <div className="category-skeleton-spinner" aria-hidden="true" />
          <h1>Loading category...</h1>
        </section>
      </main>
    )
  }

  if (categoriesError || categoryDetailError) {
    return (
      <main className="category-detail-page">
        <section className="category-detail-empty">
          <h1>{categoriesError || categoryDetailError}</h1>
          <button type="button" className="category-detail-back" onClick={() => onNavigate('/')}>
            ← Back to Home
          </button>
        </section>
      </main>
    )
  }

  if (!currentCategory) {
    return (
      <main className="category-detail-page">
        <section className="category-detail-empty">
          <h1>Category not found</h1>
          <button type="button" className="category-detail-back" onClick={() => onNavigate('/')}>
            ← Back to Home
          </button>
        </section>
      </main>
    )
  }

  const openProduct = (slug) => onNavigate(`/product/${slug}`)

  const handleToggleWishlist = (event, product) => {
    event.stopPropagation()
    const { added } = toggleWishlistItem(product)
    toast.success(added ? `${product.name} saved to wishlist` : `${product.name} removed from wishlist`)
  }

  return (
    <main className="category-detail-page" ref={pageRef}>
      <motion.section
        className="category-detail-hero"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(10, 20, 43, 0.8), rgba(10, 20, 43, 0.16)), url("${currentCategory.image || 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=1800&q=85'}")`,
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        <div className="category-detail-hero-inner">
          <button type="button" className="category-detail-back category-detail-back--hero" onClick={() => onNavigate('/')}>
            <span aria-hidden="true">←</span> Back to Home
          </button>
          <motion.div
            className="category-detail-copy"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12 }}
          >
            <span className="category-detail-eyebrow">THE SHOPPIX COLLECTION</span>
            <h1>{currentCategory.name}</h1>
            <p>{currentCategory.description || 'Explore thoughtfully selected products from this SHOPPIX collection.'}</p>
          </motion.div>
        </div>
      </motion.section>

      <section className="category-detail-products">
        <div className="category-detail-heading">
          <div>
            <span className="category-detail-eyebrow">CURATED FOR YOU</span>
            <h2>Explore {currentCategory.name}</h2>
          </div>
          <p>{displayedProducts.length} {displayedProducts.length === 1 ? 'handpicked piece' : 'handpicked pieces'}</p>
        </div>

        {displayedProducts.length === 0 ? (
          <p className="category-detail-empty">No products available in this category.</p>
        ) : (
          <div className="category-product-grid">
            {displayedProducts.map((product) => {
              const isSaved = wishlistIds.has(String(product._id || product.id))
              return (
                <article
                  className="category-product-card"
                  key={product._id || product.id}
                  role="link"
                  tabIndex={0}
                  aria-label={`View ${product.name}`}
                  onClick={() => openProduct(product.slug)}
                  onKeyDown={(event) => {
                    if (event.target !== event.currentTarget) return
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      openProduct(product.slug)
                    }
                  }}
                >
                  <div className="category-product-image">
                    <img src={product.image} alt={product.name} loading="lazy" />
                    <span className="category-product-discount">{product.discountPercent}% OFF</span>
                    <button
                      type="button"
                      className={`category-product-wishlist ${isSaved ? 'is-saved' : ''}`}
                      aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
                      aria-pressed={isSaved}
                      onClick={(event) => handleToggleWishlist(event, product)}
                    >
                      {isSaved ? '♥' : '♡'}
                    </button>
                  </div>
                  <div className="category-product-info">
                    <div className="category-product-rating" aria-label={`${product.rating} out of 5 stars`}>
                      <span aria-hidden="true">★★★★★</span>
                      <small>{product.rating}</small>
                    </div>
                    <h3>{product.name}</h3>
                    <div className="category-product-prices">
                      <strong>{formatPrice(product.price)}</strong>
                      <del>{formatPrice(product.originalPrice)}</del>
                    </div>
                    <button
                      type="button"
                      className="category-product-add"
                      disabled={Number(product.stock) === 0}
                      onClick={(event) => {
                        event.stopPropagation()
                        onAddToCart?.(product, 1)
                      }}
                    >
                      {Number(product.stock) === 0 ? 'Out of Stock' : 'Add to Cart'} <span aria-hidden="true">→</span>
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </main>
  )
}

export default CategoryDetailPage
