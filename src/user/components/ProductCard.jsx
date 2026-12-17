import { formatPrice } from '../data/products'

function ProductCard({
  product,
  isSaved = false,
  onOpen,
  onToggleWishlist,
  onAddToCart,
}) {
  const handleKeyDown = (event) => {
    if (event.target !== event.currentTarget) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onOpen?.(product.slug)
    }
  }

  return (
    <article
      className="product-card"
      role="link"
      tabIndex={0}
      aria-label={`View ${product.name}`}
      onClick={() => onOpen?.(product.slug)}
      onKeyDown={handleKeyDown}
    >
      <span className="discount-badge">-{product.discountPercent}%</span>
      <button
        type="button"
        className={`wishlist-btn ${isSaved ? 'is-saved' : ''}`}
        aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
        aria-pressed={isSaved}
        onClick={(event) => onToggleWishlist?.(event, product)}
      >
        {isSaved ? '♥' : '♡'}
      </button>

      <img src={product.image} alt={product.name} loading="lazy" />

      <div className="product-info">
        <h3>{product.name}</h3>
        <div className="product-rating">
          ★★★★★ <span>({product.reviewCount})</span>
        </div>
        <p>{formatPrice(product.price)} <del>{formatPrice(product.originalPrice)}</del></p>
        <button
          type="button"
          className="add-cart-btn"
          disabled={Number(product.stock) === 0}
          onClick={(event) => {
            event.stopPropagation()
            onAddToCart?.(product, 1)
          }}
        >
          {Number(product.stock) === 0 ? 'Out of Stock' : 'Add to Cart'}
        </button>
      </div>
    </article>
  )
}

export default ProductCard
