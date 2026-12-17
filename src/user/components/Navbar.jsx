import { useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import { AnimatePresence, motion } from 'framer-motion'
import toast, { Toaster } from 'react-hot-toast'
import { getCart, getStoredUserId } from '../services/cartService'
import { getAllCategories } from '../services/categoryService'
import { getAllProducts } from '../services/productService'
import { getWishlistItems } from '../services/wishlistService'
import { formatPrice, mapBackendProduct } from '../data/products'
import './Navbar.css'

const PROFILE_URL = 'http://localhost:5000/api/users/profile'

const toCategorySlug = (value) =>
  String(value || 'other')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'other'

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem('user')
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

const getInitials = (name) => {
  if (!name || typeof name !== 'string') return 'U'
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase() || 'U'
}

const dropdownMotion = {
  initial: { opacity: 0, y: 10, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 8, scale: 0.97 },
  transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] },
}

function CategoryIcon({ name = '', slug = '' }) {
  const key = `${name} ${slug}`.toLowerCase()

  if (/(fashion|cloth|apparel|wear|dress|shirt|men|women)/.test(key)) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8.5 4.5 12 6.5l3.5-2 4 3-2 4-2-1v9h-7v-9l-2 1-2-4 4-3Z" />
      </svg>
    )
  }

  if (/(shoe|foot|sneaker|boot|heel)/.test(key)) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 14.5V17a2 2 0 0 0 2 2h13a1.5 1.5 0 0 0 1.5-1.5c0-1.2-.8-2-2.2-2.3l-3.8-.8-3.6-4.4-2.4 1.5a3 3 0 0 1-3.5-.3L4 14.5Z" />
      </svg>
    )
  }

  if (/(electr|tech|gadget|phone|laptop|audio|headphone|camera)/.test(key)) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="5" width="16" height="11" rx="2" />
        <path d="M9 19h6M12 16v3" />
      </svg>
    )
  }

  if (/(access|watch|bag|jewel|sunglass|belt|wallet)/.test(key)) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="5" />
        <path d="M10 4h4l.5 3h-5L10 4ZM9.5 17h5l-.5 3h-4l-.5-3ZM12 10v2.5l1.5 1" />
      </svg>
    )
  }

  if (/(home|living|decor|furniture|kitchen)/.test(key)) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m4 10.5 8-6 8 6V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8.5Z" />
        <path d="M9.5 20v-6h5v6" />
      </svg>
    )
  }

  if (/(beauty|skin|care|cosmetic|fragrance)/.test(key)) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m12 3 1.8 4.4L18 9.2l-4.2 1.8L12 15.5l-1.8-4.5L6 9.2l4.2-1.8L12 3Z" />
        <path d="M18.5 15.5 19.5 18l2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1 1-2.5Z" />
      </svg>
    )
  }

  if (/(sport|fit|gym|outdoor)/.test(key)) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6.5 9v6M17.5 9v6M4 10.5v3M20 10.5v3M6.5 12h11" />
      </svg>
    )
  }

  if (/(book|stationery|office)/.test(key)) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v16H7.5A2.5 2.5 0 0 0 5 21V5.5Z" />
        <path d="M5 18.5A2.5 2.5 0 0 1 7.5 16H19" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="4" width="7" height="7" rx="1.8" />
      <rect x="13" y="4" width="7" height="7" rx="1.8" />
      <rect x="4" y="13" width="7" height="7" rx="1.8" />
      <rect x="13" y="13" width="7" height="7" rx="1.8" />
    </svg>
  )
}

function Navbar({
  currentPath = '/',
  onNavigate,
  categories: categoriesProp,
  categoriesLoading: categoriesLoadingProp,
  products: productsProp,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false)
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false)
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)

  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(localStorage.getItem('token')))
  const [user, setUser] = useState(() => readStoredUser())
  const [cartItemCount, setCartItemCount] = useState(0)
  const [wishlistCount, setWishlistCount] = useState(() => getWishlistItems().length)

  const [localCategories, setLocalCategories] = useState([])
  const [localCategoriesLoading, setLocalCategoriesLoading] = useState(true)
  const [localProducts, setLocalProducts] = useState([])

  const categoriesRef = useRef(null)
  const accountRef = useRef(null)
  const moreRef = useRef(null)
  const searchRef = useRef(null)

  const closeAllMenus = () => {
    setCategoriesOpen(false)
    setAccountOpen(false)
    setMoreOpen(false)
    setSearchFocused(false)
    setMenuOpen(false)
  }

  const navigate = (path, event) => {
    if (event) event.preventDefault()
    closeAllMenus()

    if (onNavigate) {
      onNavigate(path)
      return
    }

    const [rawPath, hashPart] = path.split('#')
    const nextPath = (rawPath || '/').replace(/\/+$/, '') || '/'
    const current = window.location.pathname.replace(/\/+$/, '') || '/'
    if (nextPath !== current) {
      window.history.pushState({}, '', path)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }
    if (hashPart) {
      setTimeout(() => {
        document.getElementById(hashPart)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 80)
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const syncAuth = () => {
      const token = localStorage.getItem('token')
      setIsAuthenticated(Boolean(token))
      setUser(token ? readStoredUser() : null)
    }

    const syncWishlist = () => {
      setWishlistCount(getWishlistItems().length)
    }

    const closeOnOutsideClick = (event) => {
      if (!categoriesRef.current?.contains(event.target)) setCategoriesOpen(false)
      if (!accountRef.current?.contains(event.target)) setAccountOpen(false)
      if (!moreRef.current?.contains(event.target)) setMoreOpen(false)
      if (!searchRef.current?.contains(event.target)) setSearchFocused(false)
    }

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        closeAllMenus()
      }
    }

    window.addEventListener('storage', syncAuth)
    window.addEventListener('shoppix-auth-change', syncAuth)
    window.addEventListener('shoppix-wishlist-change', syncWishlist)
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)

    return () => {
      window.removeEventListener('storage', syncAuth)
      window.removeEventListener('shoppix-auth-change', syncAuth)
      window.removeEventListener('shoppix-wishlist-change', syncWishlist)
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [])

  // Fetch user profile if authenticated but local user details aren't stored yet
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token || user?.name) return undefined

    let isActive = true
    axios
      .get(PROFILE_URL, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then(({ data }) => {
        if (!isActive || !data?.user) return
        localStorage.setItem('user', JSON.stringify(data.user))
        setUser(data.user)
      })
      .catch(() => {
        // Ignore silent profile fetch error in navbar
      })

    return () => {
      isActive = false
    }
  }, [isAuthenticated, user?.name])

  // Fetch categories/products as fallback when Navbar is rendered without props
  useEffect(() => {
    if (Array.isArray(categoriesProp) && Array.isArray(productsProp)) {
      return undefined
    }

    let isActive = true
    if (!Array.isArray(categoriesProp)) {
      getAllCategories()
        .then((response) => {
          if (!isActive) return
          const list = Array.isArray(response?.categories)
            ? response.categories
            : Array.isArray(response?.data)
              ? response.data
              : Array.isArray(response)
                ? response
                : []
          setLocalCategories(list.filter((cat) => cat.isActive !== false))
        })
        .catch(() => {})
        .finally(() => {
          if (isActive) setLocalCategoriesLoading(false)
        })
    }

    if (!Array.isArray(productsProp)) {
      getAllProducts()
        .then((response) => {
          if (!isActive) return
          const list = Array.isArray(response?.products)
            ? response.products
            : Array.isArray(response)
              ? response
              : []
          setLocalProducts(list.map(mapBackendProduct).filter((p) => p._id))
        })
        .catch(() => {})
    }

    return () => {
      isActive = false
    }
  }, [categoriesProp, productsProp])

  useEffect(() => {
    let isActive = true

    const fetchCartCount = async () => {
      const userId = getStoredUserId()
      if (!userId) {
        if (isActive) setCartItemCount(0)
        return
      }

      try {
        const response = await getCart(userId)
        const items = response?.cart?.items || []
        if (isActive) {
          setCartItemCount(items.reduce((total, item) => total + Number(item.quantity || 0), 0))
        }
      } catch {
        if (isActive) setCartItemCount(0)
      }
    }

    fetchCartCount()
    window.addEventListener('shoppix-cart-change', fetchCartCount)
    window.addEventListener('shoppix-auth-change', fetchCartCount)

    return () => {
      isActive = false
      window.removeEventListener('shoppix-cart-change', fetchCartCount)
      window.removeEventListener('shoppix-auth-change', fetchCartCount)
    }
  }, [])

  const sourceCategories = Array.isArray(categoriesProp) ? categoriesProp : localCategories
  const sourceProducts = Array.isArray(productsProp) ? productsProp : localProducts
  const isCategoriesLoading = categoriesLoadingProp ?? localCategoriesLoading

  // Merge API categories with unique categories derived from products so NO category is ever missed
  const allCategories = useMemo(() => {
    const map = new Map()

    sourceCategories.forEach((cat) => {
      if (!cat || cat.isActive === false) return
      const name = String(cat.name || '').trim()
      if (!name) return
      const slug = toCategorySlug(cat.slug || name)
      map.set(slug, {
        _id: cat._id || cat.id || null,
        name,
        slug,
        description: cat.description || '',
        image: cat.image || '',
        productCount: 0,
      })
    })

    sourceProducts.forEach((product) => {
      const rawCat = String(product.category || '').trim()
      if (!rawCat) return
      const slug = product.categorySlug || toCategorySlug(rawCat)
      if (map.has(slug)) {
        const existing = map.get(slug)
        existing.productCount += 1
      } else {
        map.set(slug, {
          _id: null,
          name: rawCat,
          slug,
          description: '',
          image: product.image || '',
          productCount: 1,
        })
      }
    })

    return Array.from(map.values())
  }, [sourceCategories, sourceProducts])

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return { categories: [], products: [] }

    const matchedCategories = allCategories
      .filter((cat) => cat.name.toLowerCase().includes(q))
      .slice(0, 3)

    const matchedProducts = sourceProducts
      .filter(
        (product) =>
          product.name?.toLowerCase().includes(q) ||
          product.category?.toLowerCase().includes(q)
      )
      .slice(0, 5)

    return { categories: matchedCategories, products: matchedProducts }
  }, [searchQuery, allCategories, sourceProducts])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setIsAuthenticated(false)
    setUser(null)
    setCartItemCount(0)
    closeAllMenus()
    window.dispatchEvent(new Event('shoppix-auth-change'))
    window.dispatchEvent(new Event('shoppix-cart-change'))
    toast.success('Logged out successfully')
    navigate('/login')
  }

  const handleSearchSubmit = (event) => {
    event.preventDefault()
    if (searchResults.products.length > 0) {
      navigate(`/product/${searchResults.products[0].slug}`)
      setSearchQuery('')
    } else if (searchResults.categories.length > 0) {
      navigate(`/category/${searchResults.categories[0].slug}`)
      setSearchQuery('')
    }
  }

  const userName = user?.name?.trim() || ''
  const firstName = userName ? userName.split(/\s+/)[0] : ''
  const userInitials = getInitials(userName)
  const hasSearchQuery = searchQuery.trim().length > 0
  const hasSearchMatches =
    searchResults.categories.length > 0 || searchResults.products.length > 0

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            borderRadius: '14px',
            background: '#ffffff',
            color: '#172554',
            border: '1px solid rgba(148, 163, 184, 0.35)',
            boxShadow: '0 16px 36px rgba(15, 23, 42, 0.14)',
            padding: '12px 16px',
            fontSize: '13px',
            fontWeight: 600,
          },
          success: {
            iconTheme: { primary: '#2563eb', secondary: '#ffffff' },
          },
          error: {
            iconTheme: { primary: '#ef4444', secondary: '#ffffff' },
          },
        }}
      />

      <header className={`navbar-shell ${scrolled ? 'is-scrolled' : ''}`}>
        <nav className="navbar" aria-label="Main navigation">
          {/* BRAND LOGO */}
          <a
            href="/"
            className="logo"
            onClick={(e) => navigate('/', e)}
            aria-label="SHOPPIX Home"
          >
            <span className="logo-mark" aria-hidden="true">
              <svg viewBox="0 0 28 28">
                <path d="M7.5 10.5V8a6.5 6.5 0 0 1 13 0v2.5" />
                <path d="M5 10.5h18l-1.4 13a2 2 0 0 1-2 1.8H8.4a2 2 0 0 1-2-1.8L5 10.5Z" />
                <path d="M11 16.5c.8 1 2 1.5 3 1.5s2.2-.5 3-1.5" />
              </svg>
            </span>
            <span className="logo-wordmark">
              SHOP<span>PIX.</span>
            </span>
          </a>

          {/* SEARCH BAR */}
          <div className="nav-search-wrap" ref={searchRef}>
            <form className="nav-search" onSubmit={handleSearchSubmit} role="search">
              <svg className="nav-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.8-3.8" />
              </svg>
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setSearchFocused(true)
                }}
                placeholder="Search products, categories..."
                aria-label="Search products and categories"
              />
              {hasSearchQuery && (
                <button
                  type="button"
                  className="nav-search-clear"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                >
                  ✕
                </button>
              )}
            </form>

            <AnimatePresence>
              {searchFocused && hasSearchQuery && (
                <motion.div
                  className="nav-search-results"
                  {...dropdownMotion}
                  role="listbox"
                  aria-label="Search suggestions"
                >
                  {!hasSearchMatches ? (
                    <div className="nav-search-empty">
                      No matching items for “{searchQuery.trim()}”
                    </div>
                  ) : (
                    <>
                      {searchResults.categories.length > 0 && (
                        <div className="nav-search-group">
                          <span className="nav-dropdown-label">Categories</span>
                          {searchResults.categories.map((cat) => (
                            <button
                              type="button"
                              key={cat.slug}
                              className="nav-search-item"
                              onClick={() => {
                                setSearchQuery('')
                                navigate(`/category/${cat.slug}`)
                              }}
                            >
                              <span className="nav-search-item-icon">
                                <CategoryIcon name={cat.name} slug={cat.slug} />
                              </span>
                              <span className="nav-search-item-text">
                                <strong>{cat.name}</strong>
                                <small>Browse category</small>
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.products.length > 0 && (
                        <div className="nav-search-group">
                          <span className="nav-dropdown-label">Products</span>
                          {searchResults.products.map((product) => (
                            <button
                              type="button"
                              key={product._id || product.id}
                              className="nav-search-item"
                              onClick={() => {
                                setSearchQuery('')
                                navigate(`/product/${product.slug}`)
                              }}
                            >
                              <img
                                src={product.image}
                                alt=""
                                className="nav-search-thumb"
                              />
                              <span className="nav-search-item-text">
                                <strong>{product.name}</strong>
                                <small>
                                  {product.category} · {formatPrice(product.price)}
                                </small>
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* DESKTOP NAVIGATION LINKS */}
          <div className="nav-links">
            <a
              href="/"
              className={`nav-link ${currentPath === '/' ? 'is-active' : ''}`}
              onClick={(e) => navigate('/', e)}
            >
              Home
            </a>

            <a
              href="/shop"
              className={`nav-link ${currentPath === '/shop' ? 'is-active' : ''}`}
              onClick={(e) => navigate('/shop', e)}
            >
              Products
            </a>

            {/* CATEGORIES DROPDOWN */}
            <div className="nav-dropdown-wrap" ref={categoriesRef}>
              <button
                type="button"
                className={`nav-link nav-dropdown-toggle ${categoriesOpen || currentPath.startsWith('/category/') ? 'is-active' : ''}`}
                aria-expanded={categoriesOpen}
                aria-controls="nav-categories-menu"
                aria-haspopup="true"
                onClick={() => {
                  setMoreOpen(false)
                  setAccountOpen(false)
                  setCategoriesOpen((open) => !open)
                }}
              >
                <span>Categories</span>
                <svg
                  className={`nav-chevron ${categoriesOpen ? 'is-rotated' : ''}`}
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                >
                  <path d="m5.5 7.5 4.5 5 4.5-5" />
                </svg>
              </button>

              <AnimatePresence>
                {categoriesOpen && (
                  <motion.div
                    id="nav-categories-menu"
                    className="nav-dropdown-panel nav-categories-panel"
                    {...dropdownMotion}
                  >
                    <div className="nav-dropdown-header">
                      <div>
                        <span className="nav-dropdown-label">SHOP BY CATEGORY</span>
                        <strong>All Collections ({allCategories.length})</strong>
                      </div>
                      <a
                        href="/#categories"
                        className="nav-dropdown-viewall"
                        onClick={(e) => navigate('/#categories', e)}
                      >
                        View Slider →
                      </a>
                    </div>

                    <div className="nav-categories-scroll">
                      {isCategoriesLoading && allCategories.length === 0 ? (
                        <div className="nav-dropdown-empty">Loading categories...</div>
                      ) : allCategories.length === 0 ? (
                        <div className="nav-dropdown-empty">No categories available right now.</div>
                      ) : (
                        <div className="nav-categories-grid">
                          {allCategories.map((category) => (
                            <a
                              key={category.slug}
                              href={`/category/${category.slug}`}
                              className={`nav-category-item ${currentPath === `/category/${category.slug}` ? 'is-current' : ''}`}
                              onClick={(e) => navigate(`/category/${category.slug}`, e)}
                            >
                              <span className="nav-category-icon">
                                <CategoryIcon name={category.name} slug={category.slug} />
                              </span>
                              <span className="nav-category-meta">
                                <strong>{category.name}</strong>
                                <small>
                                  {category.productCount > 0
                                    ? `${category.productCount} ${category.productCount === 1 ? 'item' : 'items'}`
                                    : category.description || 'Explore collection'}
                                </small>
                              </span>
                              <span className="nav-item-arrow" aria-hidden="true">→</span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* MORE DROPDOWN */}
            <div className="nav-dropdown-wrap" ref={moreRef}>
              <button
                type="button"
                className={`nav-link nav-dropdown-toggle ${moreOpen || currentPath === '/about' || currentPath === '/contact' ? 'is-active' : ''}`}
                aria-expanded={moreOpen}
                aria-controls="nav-more-menu"
                aria-haspopup="true"
                onClick={() => {
                  setCategoriesOpen(false)
                  setAccountOpen(false)
                  setMoreOpen((open) => !open)
                }}
              >
                <span>More</span>
                <svg
                  className={`nav-chevron ${moreOpen ? 'is-rotated' : ''}`}
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                >
                  <path d="m5.5 7.5 4.5 5 4.5-5" />
                </svg>
              </button>

              <AnimatePresence>
                {moreOpen && (
                  <motion.div
                    id="nav-more-menu"
                    className="nav-dropdown-panel nav-more-panel"
                    {...dropdownMotion}
                  >
                    <div className="nav-dropdown-list">
                      <a
                        href="/about"
                        className="nav-dropdown-item"
                        onClick={(e) => navigate('/about', e)}
                      >
                        <span className="nav-item-icon">
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 16v-4M12 8h.01" />
                          </svg>
                        </span>
                        <span className="nav-item-text">
                          <strong>About Us</strong>
                          <small>Our story, mission & values</small>
                        </span>
                      </a>

                      <a
                        href="/contact"
                        className="nav-dropdown-item"
                        onClick={(e) => navigate('/contact', e)}
                      >
                        <span className="nav-item-icon">
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M4 6h16v12H4z" />
                            <path d="m4 7 8 6 8-6" />
                          </svg>
                        </span>
                        <span className="nav-item-text">
                          <strong>Contact Us</strong>
                          <small>Send us a message anytime</small>
                        </span>
                      </a>

                      <a
                        href="/contact#faqs"
                        className="nav-dropdown-item"
                        onClick={(e) => navigate('/contact#faqs', e)}
                      >
                        <span className="nav-item-icon">
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2.1-2.3 3.7M12 17.5h.01" />
                          </svg>
                        </span>
                        <span className="nav-item-text">
                          <strong>FAQs</strong>
                          <small>Shipping, returns & sizing</small>
                        </span>
                      </a>

                      <a
                        href="/contact#support"
                        className="nav-dropdown-item"
                        onClick={(e) => navigate('/contact#support', e)}
                      >
                        <span className="nav-item-icon">
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M4 13a8 8 0 0 1 16 0" />
                            <rect x="3" y="13" width="3.5" height="6" rx="1.5" />
                            <rect x="17.5" y="13" width="3.5" height="6" rx="1.5" />
                            <path d="M17.5 19a3.5 3.5 0 0 1-3.5 2h-2" />
                          </svg>
                        </span>
                        <span className="nav-item-text">
                          <strong>Help &amp; Support</strong>
                          <small>24/7 customer care</small>
                        </span>
                      </a>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* MY ACCOUNT DROPDOWN */}
            <div className="nav-dropdown-wrap" ref={accountRef}>
              <button
                type="button"
                className={`nav-account-pill ${accountOpen || currentPath === '/profile' ? 'is-active' : ''}`}
                aria-expanded={accountOpen}
                aria-controls="nav-account-menu"
                aria-haspopup="true"
                onClick={() => {
                  const token = localStorage.getItem('token')
                  setIsAuthenticated(Boolean(token))
                  setUser(token ? readStoredUser() : null)
                  setCategoriesOpen(false)
                  setMoreOpen(false)
                  setAccountOpen((open) => !open)
                }}
              >
                <span className="nav-avatar" aria-hidden="true">
                  {isAuthenticated && userName ? (
                    userInitials
                  ) : (
                    <svg viewBox="0 0 24 24">
                      <circle cx="12" cy="8.5" r="3.5" />
                      <path d="M5 19.5a7 7 0 0 1 14 0" />
                    </svg>
                  )}
                </span>
                <span className="nav-account-label">
                  {isAuthenticated && firstName ? firstName : 'My Account'}
                </span>
                <svg
                  className={`nav-chevron ${accountOpen ? 'is-rotated' : ''}`}
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                >
                  <path d="m5.5 7.5 4.5 5 4.5-5" />
                </svg>
              </button>

              <AnimatePresence>
                {accountOpen && (
                  <motion.div
                    id="nav-account-menu"
                    className="nav-dropdown-panel nav-account-panel"
                    {...dropdownMotion}
                  >
                    {isAuthenticated ? (
                      <>
                        <div className="nav-account-header">
                          <span className="nav-avatar nav-avatar--lg" aria-hidden="true">
                            {userInitials}
                          </span>
                          <div className="nav-account-identity">
                            <strong>{userName || 'SHOPPIX Member'}</strong>
                            <small>{user?.email || 'Signed in account'}</small>
                          </div>
                        </div>

                        <div className="nav-dropdown-list">
                          <a
                            href="/profile"
                            className="nav-dropdown-item"
                            onClick={(e) => navigate('/profile', e)}
                          >
                            <span className="nav-item-icon">
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <circle cx="12" cy="8.5" r="3.5" />
                                <path d="M5 19.5a7 7 0 0 1 14 0" />
                              </svg>
                            </span>
                            <span className="nav-item-text">
                              <strong>My Profile</strong>
                            </span>
                          </a>

                          <a
                            href="/profile#orders"
                            className="nav-dropdown-item"
                            onClick={(e) => navigate('/profile#orders', e)}
                          >
                            <span className="nav-item-icon">
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M6 7h12l1 13H5L6 7Z" />
                                <path d="M9 7V5.5a3 3 0 0 1 6 0V7" />
                              </svg>
                            </span>
                            <span className="nav-item-text">
                              <strong>My Orders</strong>
                            </span>
                          </a>

                          <a
                            href="/wishlist"
                            className="nav-dropdown-item"
                            onClick={(e) => navigate('/wishlist', e)}
                          >
                            <span className="nav-item-icon">
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M12 20s-7-4.4-9-8.5C1.6 8.6 3.5 5.5 6.8 5.5c1.9 0 3.6 1 5.2 2.9 1.6-1.9 3.3-2.9 5.2-2.9 3.3 0 5.2 3.1 3.8 6-2 4.1-9 8.5-9 8.5Z" />
                              </svg>
                            </span>
                            <span className="nav-item-text">
                              <strong>My Wishlist</strong>
                            </span>
                            {wishlistCount > 0 && (
                              <span className="nav-menu-badge">{wishlistCount}</span>
                            )}
                          </a>

                          <a
                            href="/cart"
                            className="nav-dropdown-item"
                            onClick={(e) => navigate('/cart', e)}
                          >
                            <span className="nav-item-icon">
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M4 5h2.2l2.1 10.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L21 8H7" />
                                <circle cx="10" cy="20" r="1.4" />
                                <circle cx="18" cy="20" r="1.4" />
                              </svg>
                            </span>
                            <span className="nav-item-text">
                              <strong>My Cart</strong>
                            </span>
                            {cartItemCount > 0 && (
                              <span className="nav-menu-badge">{cartItemCount}</span>
                            )}
                          </a>

                          <a
                            href="/profile#settings"
                            className="nav-dropdown-item"
                            onClick={(e) => navigate('/profile#settings', e)}
                          >
                            <span className="nav-item-icon">
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <circle cx="12" cy="12" r="3" />
                                <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.4 1Z" />
                              </svg>
                            </span>
                            <span className="nav-item-text">
                              <strong>Account Settings</strong>
                            </span>
                          </a>

                          <div className="nav-dropdown-divider" />

                          <button
                            type="button"
                            className="nav-dropdown-item nav-dropdown-item--danger"
                            onClick={handleLogout}
                          >
                            <span className="nav-item-icon">
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M10 17l5-5-5-5M15 12H3M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5" />
                              </svg>
                            </span>
                            <span className="nav-item-text">
                              <strong>Logout</strong>
                            </span>
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="nav-account-header nav-account-header--guest">
                          <strong>Welcome to SHOPPIX</strong>
                          <small>Sign in for faster checkout &amp; saved items.</small>
                        </div>
                        <div className="nav-dropdown-list">
                          <a
                            href="/login"
                            className="nav-dropdown-item"
                            onClick={(e) => navigate('/login', e)}
                          >
                            <span className="nav-item-icon">
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M14 17l5-5-5-5M19 12H7M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5" />
                              </svg>
                            </span>
                            <span className="nav-item-text">
                              <strong>Login</strong>
                              <small>Access your SHOPPIX account</small>
                            </span>
                          </a>

                          <a
                            href="/register"
                            className="nav-dropdown-item"
                            onClick={(e) => navigate('/register', e)}
                          >
                            <span className="nav-item-icon">
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <circle cx="10" cy="8.5" r="3.5" />
                                <path d="M3.5 19.5a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6" />
                              </svg>
                            </span>
                            <span className="nav-item-text">
                              <strong>Register</strong>
                              <small>Create a free account</small>
                            </span>
                          </a>
                        </div>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* RIGHT ACTION ICONS + HAMBURGER */}
          <div className="nav-actions">
            <a
              href="/wishlist"
              className={`nav-action-btn ${currentPath === '/wishlist' ? 'is-active' : ''}`}
              aria-label="Wishlist"
              onClick={(e) => navigate('/wishlist', e)}
            >
              <span className="nav-action-icon-wrap">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 20s-7-4.4-9-8.5C1.6 8.6 3.5 5.5 6.8 5.5c1.9 0 3.6 1 5.2 2.9 1.6-1.9 3.3-2.9 5.2-2.9 3.3 0 5.2 3.1 3.8 6-2 4.1-9 8.5-9 8.5Z" />
                </svg>
                {wishlistCount > 0 && <b className="nav-badge">{wishlistCount}</b>}
              </span>
              <span className="nav-action-label">Wishlist</span>
            </a>

            <a
              href="/cart"
              className={`nav-action-btn ${currentPath === '/cart' ? 'is-active' : ''}`}
              aria-label="Shopping Cart"
              onClick={(e) => navigate('/cart', e)}
            >
              <span className="nav-action-icon-wrap">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 7h12l1.2 13H4.8L6 7Z" />
                  <path d="M9 7V5.5a3 3 0 0 1 6 0V7" />
                </svg>
                {cartItemCount > 0 && <b className="nav-badge">{cartItemCount}</b>}
              </span>
              <span className="nav-action-label">Cart</span>
            </a>

            <button
              type="button"
              className={`menu-toggle ${menuOpen ? 'is-open' : ''}`}
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
            >
              <span className="hamburger-line" />
              <span className="hamburger-line" />
              <span className="hamburger-line" />
            </button>
          </div>
        </nav>

        {/* MOBILE ANIMATED DRAWER */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              id="mobile-nav-drawer"
              className="mobile-drawer"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="mobile-drawer-inner">
                <div className="mobile-primary-links">
                  <a
                    href="/"
                    className={`mobile-link ${currentPath === '/' ? 'is-active' : ''}`}
                    onClick={(e) => navigate('/', e)}
                  >
                    Home
                  </a>
                  <a
                    href="/shop"
                    className={`mobile-link ${currentPath === '/shop' ? 'is-active' : ''}`}
                    onClick={(e) => navigate('/shop', e)}
                  >
                    Products
                  </a>
                </div>

                {/* Mobile Categories Accordion */}
                <div className="mobile-accordion">
                  <button
                    type="button"
                    className="mobile-accordion-trigger"
                    aria-expanded={mobileCategoriesOpen}
                    onClick={() => setMobileCategoriesOpen((o) => !o)}
                  >
                    <span>Categories ({allCategories.length})</span>
                    <svg
                      className={`nav-chevron ${mobileCategoriesOpen ? 'is-rotated' : ''}`}
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                    >
                      <path d="m5.5 7.5 4.5 5 4.5-5" />
                    </svg>
                  </button>
                  <AnimatePresence>
                    {mobileCategoriesOpen && (
                      <motion.div
                        className="mobile-accordion-body"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className="mobile-category-list">
                          {isCategoriesLoading && allCategories.length === 0 ? (
                            <p className="mobile-empty">Loading categories...</p>
                          ) : allCategories.length === 0 ? (
                            <p className="mobile-empty">No categories available.</p>
                          ) : (
                            allCategories.map((category) => (
                              <a
                                key={category.slug}
                                href={`/category/${category.slug}`}
                                className="mobile-subitem"
                                onClick={(e) => navigate(`/category/${category.slug}`, e)}
                              >
                                <span className="nav-category-icon nav-category-icon--sm">
                                  <CategoryIcon name={category.name} slug={category.slug} />
                                </span>
                                <span>{category.name}</span>
                                {category.productCount > 0 && (
                                  <small className="mobile-count">{category.productCount}</small>
                                )}
                              </a>
                            ))
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Mobile More Accordion */}
                <div className="mobile-accordion">
                  <button
                    type="button"
                    className="mobile-accordion-trigger"
                    aria-expanded={mobileMoreOpen}
                    onClick={() => setMobileMoreOpen((o) => !o)}
                  >
                    <span>More</span>
                    <svg
                      className={`nav-chevron ${mobileMoreOpen ? 'is-rotated' : ''}`}
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                    >
                      <path d="m5.5 7.5 4.5 5 4.5-5" />
                    </svg>
                  </button>
                  <AnimatePresence>
                    {mobileMoreOpen && (
                      <motion.div
                        className="mobile-accordion-body"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className="mobile-sublinks">
                          <a href="/about" className="mobile-subitem" onClick={(e) => navigate('/about', e)}>
                            About Us
                          </a>
                          <a href="/contact" className="mobile-subitem" onClick={(e) => navigate('/contact', e)}>
                            Contact Us
                          </a>
                         
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Mobile My Account Accordion */}
                <div className="mobile-accordion">
                  <button
                    type="button"
                    className="mobile-accordion-trigger"
                    aria-expanded={mobileAccountOpen}
                    onClick={() => setMobileAccountOpen((o) => !o)}
                  >
                    <span>
                      {isAuthenticated && userName ? `Account (${firstName})` : 'My Account'}
                    </span>
                    <svg
                      className={`nav-chevron ${mobileAccountOpen ? 'is-rotated' : ''}`}
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                    >
                      <path d="m5.5 7.5 4.5 5 4.5-5" />
                    </svg>
                  </button>
                  <AnimatePresence>
                    {mobileAccountOpen && (
                      <motion.div
                        className="mobile-accordion-body"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        {isAuthenticated ? (
                          <div className="mobile-sublinks">
                            <a href="/profile" className="mobile-subitem" onClick={(e) => navigate('/profile', e)}>
                              My Profile
                            </a>
                            <a href="/profile#orders" className="mobile-subitem" onClick={(e) => navigate('/profile#orders', e)}>
                              My Orders
                            </a>
                            <a href="/wishlist" className="mobile-subitem" onClick={(e) => navigate('/wishlist', e)}>
                              My Wishlist
                            </a>
                            <a href="/cart" className="mobile-subitem" onClick={(e) => navigate('/cart', e)}>
                              My Cart {cartItemCount > 0 ? `(${cartItemCount})` : ''}
                            </a>
                           
                            <button
                              type="button"
                              className="mobile-subitem mobile-subitem--danger"
                              onClick={handleLogout}
                            >
                              Logout
                            </button>
                          </div>
                        ) : (
                          <div className="mobile-sublinks">
                            <a href="/login" className="mobile-subitem" onClick={(e) => navigate('/login', e)}>
                              Login
                            </a>
                            <a href="/register" className="mobile-subitem" onClick={(e) => navigate('/register', e)}>
                              Register
                            </a>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  )
}

export default Navbar
