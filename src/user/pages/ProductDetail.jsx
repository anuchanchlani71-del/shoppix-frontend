import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { formatPrice } from '../data/products'
import { isProductWishlisted, toggleWishlistItem } from '../services/wishlistService'
import { attach3DTilt, attachMagneticButton } from '../utils/gsapSetup'
import './ProductDetail.css'

const sampleReviews = [
  {
    name: 'Aarav M.',
    title: 'Just what I was looking for',
    text: 'The quality and finish feel great. It looks even better in person and is easy to style every day.',
    rating: 5,
  },
  {
    name: 'Meera S.',
    title: 'Lovely everyday pick',
    text: 'Thoughtful details, comfortable to use, and the delivery was quick. I would recommend it.',
    rating: 5,
  },
]

function ProductDetail({ product, relatedProducts = [], loading = false, error = '', onAddToCart, onNavigate }) {
  const [activeImage, setActiveImage] = useState(0)
  const [selectedColor, setSelectedColor] = useState(product?.colors?.[0]?.name || '')
  const [selectedSize, setSelectedSize] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [wishlisted, setWishlisted] = useState(() =>
    isProductWishlisted(product?._id || product?.id)
  )
  const pageRef = useRef(null)

  useEffect(() => {
    const scope = pageRef.current
    if (!scope || loading || !product) return undefined

    const cleanups = [
      attach3DTilt(scope.querySelectorAll('.product-gallery-main'), {
        maxTilt: 4,
        liftY: -4,
        scale: 1.01,
      }),
      attach3DTilt(scope.querySelectorAll('.product-related-card'), {
        maxTilt: 6,
        liftY: -6,
        scale: 1.02,
      }),
      attachMagneticButton(
        scope.querySelectorAll('.product-detail-add-cart, .product-detail-buy-now'),
        0.18
      ),
    ]

    return () => {
      cleanups.forEach((fn) => fn())
    }
  }, [loading, product, relatedProducts.length])

  useEffect(() => {
    const syncWishlist = () => {
      setWishlisted(isProductWishlisted(product?._id || product?.id))
    }
    syncWishlist()
    window.addEventListener('shoppix-wishlist-change', syncWishlist)
    return () => window.removeEventListener('shoppix-wishlist-change', syncWishlist)
  }, [product])

  if (loading) {
    return (
      <main className="product-detail-page">
        <div className="product-detail-empty">
          <h1>Loading product...</h1>
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main className="product-detail-page">
        <div className="product-detail-empty">
          <h1>{error}</h1>
          <button type="button" className="product-back-button" onClick={() => onNavigate('/')}>
            ← Back to Products
          </button>
        </div>
      </main>
    )
  }

  if (!product) {
    return (
      <main className="product-detail-page">
        <div className="product-detail-empty">
          <h1>Product not found</h1>
          <button type="button" className="product-back-button" onClick={() => onNavigate('/')}>
            ← Back to Products
          </button>
        </div>
      </main>
    )
  }

  const openProduct = (slug) => onNavigate(`/product/${slug}`)

  return (
    <main className="product-detail-page" ref={pageRef}>
      <div className="product-detail-container">
        <button
          type="button"
          className="product-back-button"
          onClick={() => onNavigate(`/category/${product.categorySlug}`)}
        >
          <span aria-hidden="true">←</span> Back to Products
        </button>

        <section className="product-detail-main">
          <div className="product-gallery">
            <motion.div
              className="product-gallery-main"
              key={product.gallery[activeImage]}
              initial={{ opacity: 0.75 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
            >
              <img src={product.gallery[activeImage]} alt={`${product.name} view ${activeImage + 1}`} />
              <span className="product-gallery-discount">{product.discountPercent}% OFF</span>
            </motion.div>
            {product.gallery.length > 1 && (
            <div className="product-gallery-thumbnails" aria-label="Product images">
              {product.gallery.map((image, index) => (
                <button
                  type="button"
                  className={`product-gallery-thumbnail ${activeImage === index ? 'is-active' : ''}`}
                  key={image}
                  aria-label={`Show product image ${index + 1}`}
                  aria-pressed={activeImage === index}
                  onClick={() => setActiveImage(index)}
                >
                  <img src={image} alt="" />
                </button>
              ))}
            </div>
            )}
          </div>

          <div className="product-detail-info">
            <span className="product-detail-category">{product.category}</span>
            <h1>{product.name}</h1>
            <div className="product-detail-rating">
              <span aria-label={`${product.rating} out of 5 stars`}>★★★★★</span>
              <strong>{product.rating}</strong>
              <a href="#product-reviews">({product.reviewCount} reviews)</a>
            </div>

            <div className="product-detail-price">
              <strong>{formatPrice(product.price)}</strong>
              <del>{formatPrice(product.originalPrice)}</del>
              <span>{product.discountPercent}% OFF</span>
            </div>
            <p className="product-detail-short-description">{product.shortDescription}</p>

            <div className="product-detail-divider" />

            <div className="product-option">
              <div className="product-option-heading">
                <strong>Color</strong>
                <span>{selectedColor}</span>
              </div>
              <div className="product-color-options">
                {product.colors.map((color) => (
                  <button
                    type="button"
                    key={color.name}
                    className={`product-color-swatch ${selectedColor === color.name ? 'is-selected' : ''}`}
                    style={{ '--swatch-color': color.hex }}
                    aria-label={`Select ${color.name} color`}
                    aria-pressed={selectedColor === color.name}
                    onClick={() => setSelectedColor(color.name)}
                  />
                ))}
              </div>
            </div>

            {product.sizes.length > 0 && (
              <div className="product-option">
                <div className="product-option-heading">
                  <strong>Choose size</strong>
                  {selectedSize && <span>Selected: {selectedSize}</span>}
                </div>
                <div className="product-size-options">
                  {product.sizes.map((size) => (
                    <button
                      type="button"
                      key={size}
                      className={`product-size-button ${selectedSize === size ? 'is-selected' : ''}`}
                      aria-pressed={selectedSize === size}
                      onClick={() => setSelectedSize(size)}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="product-detail-purchase-row">
              <div className="product-quantity" aria-label="Quantity">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                >
                  −
                </button>
                <span aria-live="polite">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={Number(product.stock) > 0 && quantity >= Number(product.stock)}
                  onClick={() => setQuantity((current) =>
                    Number(product.stock) > 0
                      ? Math.min(current + 1, Number(product.stock))
                      : current + 1
                  )}
                >
                  +
                </button>
              </div>
              <button
                type="button"
                className={`product-detail-wishlist ${wishlisted ? 'is-saved' : ''}`}
                aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                aria-pressed={wishlisted}
                onClick={() => {
                  const { added } = toggleWishlistItem(product)
                  setWishlisted(added)
                  toast.success(added ? `${product.name} saved to wishlist` : `${product.name} removed from wishlist`)
                }}
              >
                {wishlisted ? '♥' : '♡'}
              </button>
            </div>

            <div className="product-detail-actions">
              <button
                type="button"
                className="product-detail-add-cart"
                disabled={Number(product.stock) === 0}
                onClick={() => onAddToCart?.(product, quantity)}
              >
                {Number(product.stock) === 0 ? 'Out of Stock' : 'Add to Cart'}
              </button>
              <button
                type="button"
                className="product-detail-buy-now"
                disabled={Number(product.stock) === 0}
                onClick={async () => {
                  if (onAddToCart) {
                    const added = await onAddToCart(product, quantity)
                    if (added) onNavigate('/cart')
                  }
                }}
              >
                Buy Now
              </button>
            </div>
            <p className="product-detail-shipping">Free shipping · Easy returns · Secure checkout</p>
          </div>
        </section>

        <section className="product-detail-information">
          <article className="product-information-card">
            <span className="product-detail-eyebrow">ABOUT THIS PICK</span>
            <h2>Product Description</h2>
            <p>{product.description}</p>
          </article>

          <article className="product-information-card">
            <span className="product-detail-eyebrow">AT A GLANCE</span>
            <h2>Product Specifications</h2>
            <dl className="product-specification-list">
              {product.specifications.map((specification) => (
                <div key={specification.label}>
                  <dt>{specification.label}</dt>
                  <dd>{specification.value}</dd>
                </div>
              ))}
            </dl>
          </article>

          <article className="product-information-card">
            <span className="product-detail-eyebrow">THE DETAILS</span>
            <h2>Product Details</h2>
            <ul className="product-detail-list">
              {product.details.map((detail) => <li key={detail}>{detail}</li>)}
            </ul>
          </article>
        </section>

        <section className="product-reviews-section" id="product-reviews">
          <div className="product-section-heading">
            <div>
              <span className="product-detail-eyebrow">REAL WORDS, REAL STYLE</span>
              <h2>Customer Reviews</h2>
            </div>
            <div className="product-review-summary">
              <strong>{product.rating}</strong>
              <span aria-label={`${product.rating} out of 5 stars`}>★★★★★</span>
              <small>{product.reviewCount} reviews</small>
            </div>
          </div>
          <div className="product-review-grid">
            {sampleReviews.map((review) => (
              <article className="product-review-card" key={review.name}>
                <div className="product-review-stars" aria-label={`${review.rating} out of 5 stars`}>★★★★★</div>
                <h3>{review.title}</h3>
                <p>{review.text}</p>
                <strong>{review.name}</strong>
              </article>
            ))}
          </div>
        </section>

        <section className="product-related-section">
          <div className="product-section-heading">
            <div>
              <span className="product-detail-eyebrow">HANDPICKED FOR YOU</span>
              <h2>You May Also Like</h2>
            </div>
          </div>
          <div className="product-related-grid">
            {relatedProducts.map((relatedProduct) => (
              <article
                className="product-related-card"
                key={relatedProduct._id || relatedProduct.id}
                role="link"
                tabIndex={0}
                aria-label={`View ${relatedProduct.name}`}
                onClick={() => openProduct(relatedProduct.slug)}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget) return
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    openProduct(relatedProduct.slug)
                  }
                }}
              >
                <div className="product-related-image">
                  <img src={relatedProduct.image} alt={relatedProduct.name} loading="lazy" />
                  <span>{relatedProduct.discountPercent}% OFF</span>
                </div>
                <div className="product-related-info">
                  <small>{relatedProduct.category}</small>
                  <h3>{relatedProduct.name}</h3>
                  <div>
                    <strong>{formatPrice(relatedProduct.price)}</strong>
                    <del>{formatPrice(relatedProduct.originalPrice)}</del>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}

export default ProductDetail
