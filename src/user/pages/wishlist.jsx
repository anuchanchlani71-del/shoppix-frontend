import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { formatPrice } from '../data/products'
import { getWishlistItems, removeWishlistItem } from '../services/wishlistService'
import { animateCardsStagger, attach3DTilt, gsap } from '../utils/gsapSetup'
import './wishlist.css'

function Wishlist({ onNavigate, onAddToCart }) {
  const [items, setItems] = useState(() => getWishlistItems())
  const gridRef = useRef(null)

  useEffect(() => {
    const syncWishlist = () => setItems(getWishlistItems())
    window.addEventListener('shoppix-wishlist-change', syncWishlist)
    window.addEventListener('storage', syncWishlist)
    return () => {
      window.removeEventListener('shoppix-wishlist-change', syncWishlist)
      window.removeEventListener('storage', syncWishlist)
    }
  }, [])

  useEffect(() => {
    const gridEl = gridRef.current
    if (!gridEl || items.length === 0) return undefined

    const ctx = gsap.context(() => {
      animateCardsStagger('.wishlist-card', gridEl, {
        y: 26,
        rotateX: 7,
        scale: 0.97,
        stagger: 0.08,
        duration: 0.68,
      })
    }, gridRef)

    const cleanupTilt = attach3DTilt(gridEl.querySelectorAll('.wishlist-card'), {
      maxTilt: 6,
      liftY: -6,
      scale: 1.02,
    })

    return () => {
      cleanupTilt()
      ctx.revert()
    }
  }, [items.length])

  const handleNavigateHome = (event) => {
    if (onNavigate) {
      event.preventDefault()
      onNavigate('/')
    }
  }

  const handleRemove = (product) => {
    const next = removeWishlistItem(product._id || product.id)
    setItems(next)
    toast.success(`${product.name} removed from wishlist`)
  }

  return (
    <div className="wishlist-page">
      <div className="wishlist-header">
        <span className="wishlist-tag">YOUR PERSONAL COLLECTION</span>
        <h1>My <span>Wishlist</span> ♡</h1>
        <p>All the things you love, saved in one place.</p>
      </div>

      {items.length === 0 ? (
        <div className="wishlist-empty">
          <div className="wishlist-heart">
            ♡
          </div>

          <h2>Your wishlist is waiting for love!</h2>

          <p>
            You haven&apos;t saved any products yet.
            Explore our collection and save your favorites here.
          </p>

          <a href="/" className="wishlist-shop-btn" onClick={handleNavigateHome}>
            Explore Products <span>→</span>
          </a>
        </div>
      ) : (
        <div className="wishlist-grid" ref={gridRef}>
          {items.map((product) => (
            <article
              key={product._id || product.id}
              className="wishlist-card"
              onClick={() => onNavigate?.(`/product/${product.slug || product._id}`)}
            >
              <div className="wishlist-card-media">
                <img src={product.image} alt={product.name} loading="lazy" />
                {product.discountPercent > 0 && (
                  <span className="wishlist-discount">-{product.discountPercent}%</span>
                )}
                <button
                  type="button"
                  className="wishlist-remove-icon"
                  aria-label={`Remove ${product.name} from wishlist`}
                  onClick={(e) => {
                    e.stopPropagation()
                    handleRemove(product)
                  }}
                >
                  ✕
                </button>
              </div>
              <div className="wishlist-card-body">
                {product.category && <small>{product.category}</small>}
                <h3>{product.name}</h3>
                <div className="wishlist-card-price">
                  <strong>{formatPrice(product.price)}</strong>
                  {product.originalPrice > product.price && (
                    <del>{formatPrice(product.originalPrice)}</del>
                  )}
                </div>
                <button
                  type="button"
                  className="wishlist-cart-btn"
                  disabled={Number(product.stock) === 0}
                  onClick={(e) => {
                    e.stopPropagation()
                    onAddToCart?.(product, 1)
                  }}
                >
                  {Number(product.stock) === 0 ? 'Out of Stock' : 'Add to Cart'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="wishlist-footer-text">
        <span>♡</span> Made for your favorites.
      </div>
    </div>
  )
}

export default Wishlist
