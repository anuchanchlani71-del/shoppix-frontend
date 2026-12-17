import './App.css'
import Navbar from './user/components/Navbar'
import Footer from './user/components/Footer'
import WhyChooseUs from './user/components/WhyChooseUs'
import { AnimatePresence, motion } from 'framer-motion'
import { lazy, Suspense, useState, useEffect, useRef } from 'react'

const AdminApp = lazy(() => import('./admin/AdminApp'))
const isAdminPath = (path) => path === '/admin' || path.startsWith('/admin/')
import LoginPage from './user/components/LoginPage'
import RegisterPage from './user/components/RegisterPage'
import ForgotPasswordPage from './user/components/ForgotPasswordPage'
import ResetPasswordPage from './user/components/ResetPasswordPage'
import ProductCard from './user/components/ProductCard'
import Cart from './user/pages/cart'
import Wishlist from './user/pages/wishlist'
import CategoryDetailPage from './user/pages/CategoryDetailPage'
import ProductDetail from './user/pages/ProductDetail'
import AboutUs from './user/pages/AboutUs'
import ContactUs from './user/pages/ContactUs'
import ProfilePage from './user/pages/ProfilePage'
import CheckoutPage from './user/pages/CheckoutPage'
import PaymentPage from './user/pages/PaymentPage'
import OrderSuccessPage from './user/pages/OrderSuccessPage'
import ShopPage from './user/pages/ShopPage'
import NotFoundPage from './user/pages/NotFoundPage'
import { mapBackendProduct } from './user/data/products'
import { getAllProducts, getProductById, getRelatedProducts } from './user/services/productService'
import { getAllCategories } from './user/services/categoryService'
import { getWishlistItems, syncWishlistFromBackend, toggleWishlistItem } from './user/services/wishlistService'
import toast from 'react-hot-toast'
import { addToCart, getStoredUserId } from './user/services/cartService'
import { useLenisScroll } from './user/hooks/useLenisScroll'
import {
  animate3DReveal,
  animateCardsStagger,
  animateFadeUp,
  animateScrollImageScale,
  animateSubtleParallax,
  attach3DTilt,
  attachHero3DParallax,
  attachMagneticButton,
  gsap,
  refreshScrollTrigger,
} from './user/utils/gsapSetup'

const heroStagger = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.13, delayChildren: 0.08 },
  },
}

const heroReveal = {
  hidden: { opacity: 0, x: -28 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.55, ease: 'easeOut' },
  },
}

const heroActionsStagger = {
  hidden: { opacity: 0, x: -18 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.4, ease: 'easeOut', staggerChildren: 0.14 },
  },
}

const heroButtonReveal = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: 'easeOut' },
  },
}

const pageTransition = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
}

function CustomerApp() {
  const [currentPath, setCurrentPath] = useState(
    () => window.location.pathname.replace(/\/+$/, '') || '/'
  )
  const [categories, setCategories] = useState([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [categoriesError, setCategoriesError] = useState('')
  const [activeCategory, setActiveCategory] = useState(0)
  const [snapToLoopEdge, setSnapToLoopEdge] = useState(false)
  const [products, setProducts] = useState([])
  const [productsLoading, setProductsLoading] = useState(true)
  const [productsError, setProductsError] = useState('')
  const [detailState, setDetailState] = useState({
    slug: '',
    product: null,
    related: [],
    error: '',
  })
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [wishlistIds, setWishlistIds] = useState(() =>
    new Set(getWishlistItems().map((item) => String(item._id || item.id)))
  )
  const homeRef = useRef(null)
  const { scrollTo } = useLenisScroll()

  const categorySlides = [...categories, ...categories, ...categories]

  useEffect(() => {
    const syncWishlist = () => {
      setWishlistIds(new Set(getWishlistItems().map((item) => String(item._id || item.id))))
    }
    window.addEventListener('shoppix-wishlist-change', syncWishlist)
    window.addEventListener('storage', syncWishlist)
    return () => {
      window.removeEventListener('shoppix-wishlist-change', syncWishlist)
      window.removeEventListener('storage', syncWishlist)
    }
  }, [])

  useEffect(() => {
    if (!localStorage.getItem('token')) return undefined

    let isActive = true
    syncWishlistFromBackend().then(() => {
      if (!isActive) return
      setWishlistIds(new Set(getWishlistItems().map((item) => String(item._id || item.id))))
    })

    return () => {
      isActive = false
    }
  }, [])

  useEffect(() => {
    let isActive = true

    getAllProducts()
      .then((response) => {
        if (!isActive) return
        const productList = Array.isArray(response?.products)
          ? response.products
          : Array.isArray(response)
            ? response
            : []
        setProducts(productList.map(mapBackendProduct).filter((product) => product._id))
      })
      .catch((error) => {
        if (!isActive) return
        setProductsError(error.response?.data?.message || 'Unable to load products. Please try again.')
      })
      .finally(() => {
        if (isActive) setProductsLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [])

  useEffect(() => {
    let isActive = true
    getAllCategories()
      .then((response) => {
        if (!isActive) return
        const categoryList = Array.isArray(response?.categories)
          ? response.categories
          : Array.isArray(response?.data)
            ? response.data
            : Array.isArray(response)
              ? response
              : []
        const activeCategories = categoryList.filter((category) => category.isActive !== false)
        setCategories(activeCategories)
        if (activeCategories.length > 0) {
          setActiveCategory(activeCategories.length)
        }
      })
      .catch((error) => {
        if (!isActive) return
        setCategoriesError(error.response?.data?.message || 'Unable to load categories. Please try again.')
      })
      .finally(() => {
        if (isActive) setCategoriesLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [])

  useEffect(() => {
    const productMatch = currentPath.match(/^\/product\/([^/]+)$/)
    if (!productMatch) {
      return undefined
    }

    const slug = productMatch[1]
    let isActive = true

    Promise.all([
      getProductById(slug),
      getRelatedProducts(slug),
    ])
      .then(([productResponse, relatedResponse]) => {
        if (!isActive) return
        const rawProduct = productResponse?.product || productResponse?.data || null
        const rawRelated = Array.isArray(relatedResponse?.products)
          ? relatedResponse.products
          : Array.isArray(relatedResponse?.data)
            ? relatedResponse.data
            : []

        setDetailState({
          slug,
          product: rawProduct ? mapBackendProduct(rawProduct) : null,
          related: rawRelated.map(mapBackendProduct).filter((product) => product._id),
          error: '',
        })
      })
      .catch((error) => {
        if (!isActive) return
        setDetailState({
          slug,
          product: null,
          related: [],
          error: error.response?.data?.message || 'Unable to load product. Please try again.',
        })
      })

    return () => {
      isActive = false
    }
  }, [currentPath])

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname.replace(/\/+$/, '') || '/')
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigateTo = (path) => {
    const [rawPath, hashPart] = path.split('#')
    const nextPath = (rawPath || '/').replace(/\/+$/, '') || '/'

    if (nextPath !== currentPath) {
      window.history.pushState({}, '', path)
      setCurrentPath(nextPath)
    } else if (hashPart) {
      window.history.replaceState({}, '', path)
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    }

    if (hashPart) {
      setTimeout(() => {
        const target = document.getElementById(hashPart)
        if (target) {
          scrollTo(target, { offset: -86, duration: 1.05 })
        }
      }, 140)
    } else {
      scrollTo(0, { immediate: true })
    }
  }

  useEffect(() => {
    refreshScrollTrigger()
  }, [currentPath, categoriesLoading, productsLoading])

  useEffect(() => {
    if (currentPath !== '/' || !homeRef.current) return undefined

    const homeEl = homeRef.current
    const cleanupFns = []

    const ctx = gsap.context(() => {
      animateSubtleParallax('.hero-soft-shape--one', '.hero-section', -14)
      animateSubtleParallax('.hero-soft-shape--two', '.hero-section', 10)
      animateSubtleParallax('.hero-image-backdrop', '.hero-section', -6)
      animateScrollImageScale('.hero-image-frame img', '.hero-section', 1.07, 1)

      animate3DReveal('.category-header > div > *', '.categories', {
        y: 24,
        rotateX: 7,
        stagger: 0.08,
        duration: 0.72,
      })
      animateFadeUp('.category-controls', '.categories', {
        y: 16,
        duration: 0.6,
        delay: 0.15,
      })

      animate3DReveal('.featured h2, .featured-subtitle', '.featured', {
        y: 24,
        rotateX: 7,
        stagger: 0.1,
        duration: 0.72,
      })

      animate3DReveal('.promo-content > *', '.promo-section', {
        y: 26,
        rotateX: 6,
        stagger: 0.09,
        duration: 0.75,
      })
      animateSubtleParallax('.promo-image img', '.promo-section', -8)
      animateScrollImageScale('.promo-image img', '.promo-section', 1.06, 1)

      animate3DReveal('.newsletter-content > *', '.newsletter', {
        y: 22,
        rotateX: 6,
        stagger: 0.09,
        duration: 0.7,
      })
    }, homeRef)

    const heroSection = homeEl.querySelector('.hero-section')
    cleanupFns.push(attachHero3DParallax(heroSection))
    cleanupFns.push(attachMagneticButton(homeEl.querySelectorAll('.hero-button, .promo-btn'), 0.22))

    return () => {
      cleanupFns.forEach((fn) => fn())
      ctx.revert()
    }
  }, [currentPath])

  useEffect(() => {
    if (currentPath !== '/' || categoriesLoading || categories.length === 0 || !homeRef.current) {
      return undefined
    }

    const homeEl = homeRef.current
    const ctx = gsap.context(() => {
      animateFadeUp('.category-slider', '.categories', {
        y: 24,
        duration: 0.75,
      })
      animateFadeUp('.category-dots', '.categories', {
        y: 12,
        duration: 0.55,
        delay: 0.15,
      })
    }, homeRef)

    const cleanupCatTilt = attach3DTilt(homeEl.querySelectorAll('.category-image'), {
      maxTilt: 5,
      liftY: -5,
      scale: 1.015,
    })

    return () => {
      cleanupCatTilt()
      ctx.revert()
    }
  }, [currentPath, categoriesLoading, categories.length])

  useEffect(() => {
    if (currentPath !== '/' || productsLoading || products.length === 0 || !homeRef.current) {
      return undefined
    }

    const homeEl = homeRef.current
    const ctx = gsap.context(() => {
      animateCardsStagger('.product-card', '.product-container', {
        y: 34,
        rotateX: 8,
        scale: 0.96,
        stagger: 0.1,
        duration: 0.76,
      })
    }, homeRef)

    const cleanupTilt = attach3DTilt(homeEl.querySelectorAll('.product-card'), {
      maxTilt: 6.5,
      liftY: -7,
      scale: 1.02,
    })

    return () => {
      cleanupTilt()
      ctx.revert()
    }
  }, [currentPath, productsLoading, products.length])

  useEffect(() => {
    if (currentPath !== '/' || categories.length === 0) return undefined

    const interval = setInterval(() => {
      setActiveCategory((previous) => previous + 1)
    }, 4000)

    return () => clearInterval(interval)
  }, [currentPath, categories.length])

  const moveCategory = (direction) => {
    setActiveCategory((previous) => previous + direction)
  }

  const handleCategoryAnimationComplete = () => {
    if (categories.length === 0) return

    if (snapToLoopEdge) {
      setSnapToLoopEdge(false)
      return
    }

    if (activeCategory >= categories.length * 2) {
      setSnapToLoopEdge(true)
      setActiveCategory(categories.length)
    } else if (activeCategory < categories.length) {
      setSnapToLoopEdge(true)
      setActiveCategory(categories.length * 2 - 1)
    }
  }

  const activeDot = ((activeCategory - categories.length) % categories.length + categories.length) % categories.length

  const openProduct = (slug) => navigateTo(`/product/${slug}`)

  const handleAddToCart = async (product, quantity = 1) => {
    const userId = getStoredUserId()
    if (!userId) {
      toast.error('Please log in to add items to your cart.')
      navigateTo('/login')
      return false
    }

    const stock = Number(product.stock)
    const safeQuantity = Number.isFinite(stock) && stock >= 0
      ? Math.min(quantity, stock)
      : quantity

    if (safeQuantity < 1) {
      toast.error('This product is out of stock.')
      return false
    }

    try {
      await addToCart(userId, product._id || product.id, safeQuantity)
      window.dispatchEvent(new Event('shoppix-cart-change'))
      toast.success(`${product.name} added to cart`)
      return true
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to add product to cart.')
      return false
    }
  }

  const handleToggleWishlist = (event, product) => {
    event.stopPropagation()
    const { added } = toggleWishlistItem(product)
    toast.success(added ? `${product.name} saved to wishlist` : `${product.name} removed from wishlist`)
  }

  const handleNewsletterSubmit = (event) => {
    event.preventDefault()
    const email = newsletterEmail.trim()
    if (!email) {
      toast.error('Please enter your email address.')
      return
    }
    toast.success('Thanks for subscribing! Enjoy 10% off your first order.')
    setNewsletterEmail('')
  }

  const productMatch = currentPath.match(/^\/product\/([^/]+)$/)
  const categoryMatch = currentPath.match(/^\/category\/([^/]+)$/)

  const renderPage = () => {
    if (currentPath === '/login') {
      return <LoginPage key="login" onNavigate={navigateTo} />
    }
    if (currentPath === '/register') {
      return <RegisterPage key="register" onNavigate={navigateTo} />
    }
    if (currentPath === '/forgot-password') {
      return <ForgotPasswordPage key="forgot-password" onNavigate={navigateTo} />
    }
    if (currentPath === '/reset-password') {
      return <ResetPasswordPage key="reset-password" onNavigate={navigateTo} />
    }
    if (currentPath === '/shop') {
      return (
        <ShopPage
          key="shop"
          products={products}
          productsLoading={productsLoading}
          productsError={productsError}
          categories={categories}
          wishlistIds={wishlistIds}
          onOpenProduct={openProduct}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onNavigate={navigateTo}
        />
      )
    }
    if (currentPath === '/cart') {
      return <Cart key="cart" onNavigate={navigateTo} />
    }
    if (currentPath === '/wishlist') {
      return <Wishlist key="wishlist" onNavigate={navigateTo} onAddToCart={handleAddToCart} />
    }
    if (currentPath === '/checkout') {
      return <CheckoutPage key="checkout" onNavigate={navigateTo} />
    }
    if (currentPath === '/payment') {
      return <PaymentPage key="payment" onNavigate={navigateTo} />
    }
    if (currentPath === '/order-success') {
      return <OrderSuccessPage key="order-success" onNavigate={navigateTo} />
    }
    if (productMatch) {
      const slug = productMatch[1]
      const isDetailLoading = detailState.slug !== slug
      return (
        <ProductDetail
          key={`product-${slug}-${productsLoading}`}
          product={isDetailLoading ? null : detailState.product}
          products={isDetailLoading ? [] : detailState.related}
          relatedProducts={isDetailLoading ? [] : detailState.related}
          loading={isDetailLoading}
          error={isDetailLoading ? '' : detailState.error}
          onAddToCart={handleAddToCart}
          onNavigate={navigateTo}
        />
      )
    }
    if (categoryMatch) {
      return (
        <CategoryDetailPage
          key={`category-${categoryMatch[1]}`}
          categorySlug={categoryMatch[1]}
          products={products}
          loading={productsLoading}
          error={productsError}
          categories={categories}
          categoriesLoading={categoriesLoading}
          categoriesError={categoriesError}
          onAddToCart={handleAddToCart}
          onNavigate={navigateTo}
        />
      )
    }
    if (currentPath === '/about') {
      return <AboutUs key="about" onNavigate={navigateTo} />
    }
    if (currentPath === '/contact') {
      return <ContactUs key="contact" />
    }
    if (currentPath === '/profile') {
      return <ProfilePage key="profile" onNavigate={navigateTo} />
    }
    if (currentPath !== '/') {
      return <NotFoundPage key={`not-found-${currentPath}`} onNavigate={navigateTo} />
    }

    return (
      <div key="home" ref={homeRef}>
        <section className="hero-section" id="home">
          <motion.div
            className="hero-soft-shape hero-soft-shape--one"
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.75 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.1, ease: 'easeOut' }}
          />
          <motion.div
            className="hero-soft-shape hero-soft-shape--two"
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, delay: 0.15, ease: 'easeOut' }}
          />

          <div className="hero-inner">
            <motion.div
              key={`hero-content-${currentPath}`}
              className="hero-content"
              variants={heroStagger}
              initial="hidden"
              animate="visible"
            >
              <motion.span className="hero-tag" variants={heroReveal}>
                <span className="hero-tag-dot" />
                THE NEW SEASON — 2026
              </motion.span>

              <motion.h1 className="hero-headline" variants={heroReveal}>
                Style that
                <br />
                moves <span>with you.</span>
              </motion.h1>

              <motion.p className="hero-description" variants={heroReveal}>
                Thoughtfully chosen pieces for wherever life takes you.
                Discover your next everyday favorite with SHOPPIX.
              </motion.p>

              <motion.div className="hero-actions" variants={heroActionsStagger}>
                <motion.a
                  className="hero-button hero-button--primary"
                  variants={heroButtonReveal}
                  href="#featured"
                  whileHover={{ y: -3, boxShadow: '0 14px 28px rgba(37, 99, 235, 0.28)' }}
                  whileTap={{ scale: 0.97 }}
                >
                  Shop Now
                  <span aria-hidden="true">→</span>
                </motion.a>
                <motion.a
                  className="hero-button hero-button--secondary"
                  variants={heroButtonReveal}
                  href="#categories"
                  whileHover={{ y: -3, borderColor: '#2563eb', color: '#2563eb' }}
                  whileTap={{ scale: 0.97 }}
                >
                  Explore Collection
                </motion.a>
              </motion.div>

              <motion.div className="hero-trust" variants={heroReveal}>
                <div className="hero-trust-item">
                  <span className="hero-trust-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="M3 7h11v10H3zM14 10h4l3 3v4h-7z" />
                      <circle cx="7.5" cy="18" r="1.5" />
                      <circle cx="17.5" cy="18" r="1.5" />
                    </svg>
                  </span>
                  <span><strong>Free shipping</strong><small>On orders over ₹999</small></span>
                </div>
                <div className="hero-trust-item">
                  <span className="hero-trust-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="m12 3 2.5 5.2 5.7.8-4.1 4 .9 5.7-5-2.7-5 2.7.9-5.7-4.1-4 5.7-.8L12 3Z" />
                    </svg>
                  </span>
                  <span><strong>Premium quality</strong><small>Made to be loved</small></span>
                </div>
                <div className="hero-trust-item">
                  <span className="hero-trust-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="M4 7h16v13H4zM8 7V5a4 4 0 0 1 8 0v2M9 12l2 2 4-4" />
                    </svg>
                  </span>
                  <span><strong>Easy returns</strong><small>Shop with confidence</small></span>
                </div>
              </motion.div>
            </motion.div>

            <motion.div
              key={`hero-visual-${currentPath}`}
              className="hero-visual"
              initial={{ opacity: 0, x: 42, rotateY: -8 }}
              animate={{ opacity: 1, x: 0, rotateY: 0 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="hero-image-backdrop" aria-hidden="true" />
              <motion.div
                className="hero-image-frame"
                animate={{ y: [0, -9, 0], scale: [1, 1.012, 1] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              >
                <img
                  src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1200&auto=format&fit=crop&q=90"
                  alt="Model wearing a contemporary fashion look"
                  fetchPriority="high"
                />
                <div className="hero-image-shade" />
                <div className="hero-image-caption">
                  <span>THE SHOPPIX EDIT</span>
                  <strong>Confidence, styled.</strong>
                </div>
              </motion.div>

              <motion.div
                key={`hero-badge-${currentPath}`}
                className="hero-season-badge"
                initial={{ opacity: 0, scale: 0.7, rotate: 12 }}
                animate={{ opacity: 1, scale: 1, rotate: 7 }}
                transition={{ delay: 0.45, duration: 0.5, ease: 'backOut' }}
              >
                <span>NEW</span>
                <strong>SEASON</strong>
                <small>’26</small>
              </motion.div>

              <motion.div
                key={`hero-floating-${currentPath}`}
                className="hero-floating-card"
                initial={{ opacity: 0, x: -18 }}
                animate={{ opacity: 1, x: 0, y: [0, -7, 0] }}
                transition={{
                  opacity: { delay: 0.55, duration: 0.45 },
                  x: { delay: 0.55, duration: 0.45 },
                  y: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' },
                }}
              >
                <span className="hero-floating-icon" aria-hidden="true">✦</span>
                <span><strong>Curated for you</strong><small>Find your new favorite</small></span>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* PREMIUM ANIMATED CATEGORY SLIDER */}
        <section className="categories" id="categories">
          <div className="category-header">
            <div>
              <span className="category-label">EXPLORE OUR COLLECTION</span>
              <h2>
                Shop By <span>Category</span>
              </h2>
              <p>Find something made for you</p>
            </div>

            <div className="category-controls">
              <button
                type="button"
                aria-label="Previous categories"
                onClick={() => moveCategory(-1)}
              >
                <span aria-hidden="true">←</span>
              </button>
              <button
                type="button"
                aria-label="Next categories"
                onClick={() => moveCategory(1)}
              >
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>

          <div
            className="category-slider"
            aria-roledescription="carousel"
            aria-label="Shop by category"
          >
            {categoriesLoading ? (
              <div className="skeleton-grid skeleton-grid--categories" aria-label="Loading categories">
                {[0, 1, 2, 3].map((slot) => (
                  <div className="skeleton-card skeleton-card--category" key={slot} />
                ))}
              </div>
            ) : categoriesError ? (
              <p className="product-state product-state--error">{categoriesError}</p>
            ) : categories.length === 0 ? (
              <p className="product-state">No categories available.</p>
            ) : (
              <motion.div
                className="category-track"
                animate={{ x: `${-(activeCategory * (100 / categorySlides.length))}%` }}
                transition={snapToLoopEdge
                  ? { duration: 0 }
                  : { duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                onAnimationComplete={handleCategoryAnimationComplete}
              >
                {categorySlides.map((category, index) => (
                  <article
                    className="category-card"
                    key={`${category._id || category.slug}-${index}`}
                    role="link"
                    tabIndex={0}
                    aria-label={`Explore ${category.name} collection`}
                    onClick={() => navigateTo(`/category/${category.slug}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        navigateTo(`/category/${category.slug}`)
                      }
                    }}
                  >
                    <div className="category-image">
                      <img
                        src={category.image || 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=900&q=85'}
                        alt={`${category.name} collection`}
                        loading="lazy"
                      />
                      <div className="category-overlay" />
                      <div className="category-info">
                        <span className="category-description">{category.description || 'Explore the SHOPPIX collection'}</span>
                        <h3>{category.name}</h3>
                        <span className="category-explore">Explore Collection <span aria-hidden="true">→</span></span>
                      </div>
                    </div>
                  </article>
                ))}
              </motion.div>
            )}
          </div>

          <div className="category-dots" aria-label="Choose a category slide">
            {categories.map((category, dot) => (
              <button
                type="button"
                key={category.name}
                className={activeDot === dot ? 'active' : ''}
                aria-label={`Go to ${category.name} slide`}
                aria-current={activeDot === dot ? 'true' : undefined}
                onClick={() => setActiveCategory(categories.length + dot)}
              />
            ))}
          </div>
        </section>

        {/* FEATURED PRODUCTS SECTION */}
        <section className="featured" id="featured">
          <h2>Featured Products</h2>

          <p className="featured-subtitle">
            Check out our best-selling products
          </p>

          {productsLoading ? (
            <div className="skeleton-grid" aria-label="Loading products">
              {[0, 1, 2, 3].map((slot) => (
                <div className="skeleton-card" key={slot} />
              ))}
            </div>
          ) : productsError ? (
            <p className="product-state product-state--error">{productsError}</p>
          ) : products.length === 0 ? (
            <p className="product-state">No products available.</p>
          ) : (
            <div className="product-container">
              {products.slice(0, 4).map((product) => (
                <ProductCard
                  key={product._id || product.id}
                  product={product}
                  isSaved={wishlistIds.has(String(product._id || product.id))}
                  onOpen={openProduct}
                  onToggleWishlist={handleToggleWishlist}
                  onAddToCart={handleAddToCart}
                />
              ))}
            </div>
          )}
        </section>

        {/* PREMIUM PROMOTIONAL BANNER */}
        <section className="promo-section">
          <div className="promo-content">
            <span className="promo-tag">
              ⚡ LIMITED TIME OFFER
            </span>

            <h2>
              Mega Shopping
              <br />
              <span>Festival!</span>
            </h2>

            <p>
              Get amazing deals on your favorite products.
              Shop now and enjoy unbeatable prices.
            </p>

            <div className="promo-discount">
              UP TO <strong>70% OFF</strong>
            </div>

            <button
              type="button"
              className="promo-btn"
              onClick={() => navigateTo('/#featured')}
            >
              Explore Deals <span aria-hidden="true">→</span>
            </button>

            <div className="promo-features">
              <div>🚚 <span>Free Shipping</span></div>
              <div>🛡️ <span>Secure Payments</span></div>
              <div>🎧 <span>24/7 Support</span></div>
            </div>
          </div>

          <motion.div
            className="promo-image"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: [0, -12, 0]
            }}
            transition={{
              opacity: { duration: 1 },
              scale: { duration: 1 },
              y: {
                duration: 3,
                repeat: Infinity,
                ease: 'easeInOut'
              }
            }}
          >
            <img
              src="https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800"
              alt="SHOPPIX Premium Collection"
            />
          </motion.div>
        </section>

        {/* WHY CHOOSE US - GRADIENT CARDS */}
        <WhyChooseUs />

        <section className="newsletter">
          <div className="newsletter-content">
            <span>STAY UPDATED</span>
            <h2>Get 10% Off Your First Order!</h2>
            <p>Subscribe to our newsletter for exclusive offers and latest arrivals.</p>

            <form className="newsletter-form" onSubmit={handleNewsletterSubmit}>
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Email address for newsletter"
              />
              <button type="submit">Subscribe</button>
            </form>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <Navbar
        currentPath={currentPath}
        onNavigate={navigateTo}
        categories={categories}
        categoriesLoading={categoriesLoading}
        products={products}
      />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={currentPath} {...pageTransition}>
          {renderPage()}
        </motion.div>
      </AnimatePresence>

      <Footer onNavigate={navigateTo} />
    </div>
  )
}

function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(() =>
    isAdminPath(window.location.pathname.replace(/\/+$/, '') || '/')
  )

  useEffect(() => {
    const syncRouteMode = () => {
      setIsAdminRoute(isAdminPath(window.location.pathname.replace(/\/+$/, '') || '/'))
    }
    window.addEventListener('popstate', syncRouteMode)
    return () => window.removeEventListener('popstate', syncRouteMode)
  }, [])

  if (isAdminRoute) {
    return (
      <Suspense
        fallback={
          <div
            style={{
              minHeight: '100vh',
              display: 'grid',
              placeItems: 'center',
              background: '#f5f9ff',
              color: '#172554',
              fontFamily: "'Inter', Arial, sans-serif",
              fontSize: 14,
              fontWeight: 700,
            }}
          >
            Loading SHOPPIX Admin Panel...
          </div>
        }
      >
        <AdminApp />
      </Suspense>
    )
  }

  return <CustomerApp />
}

export default App
