
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  clearCart,
  getCart,
  getStoredUserId,
  removeFromCart,
  updateCartQuantity,
} from '../services/cartService';
import { formatPrice } from '../data/products';
import './cart.css';

const Cart = ({ onNavigate }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState('');

  useEffect(() => {
    let isActive = true;

    const loadCart = async () => {
      const userId = getStoredUserId();
      if (!userId) {
        await Promise.resolve();
        if (isActive) {
          setItems([]);
          setError('Please log in to view your cart.');
          setLoading(false);
        }
        return;
      }

      try {
        const response = await getCart(userId);
        if (isActive) setItems(response?.cart?.items || []);
      } catch (requestError) {
        if (!isActive) return;
        if (requestError.response?.status === 404) {
          setItems([]);
        } else {
          setError(requestError.response?.data?.message || 'Unable to load your cart.');
        }
      } finally {
        if (isActive) setLoading(false);
      }
    };

    loadCart();
    return () => {
      isActive = false;
    };
  }, []);

  const applyCartResponse = (response) => {
    setItems(response?.cart?.items || []);
    window.dispatchEvent(new Event('shoppix-cart-change'));
  };

  const handleQuantityChange = async (productId, quantity, stock) => {
    const userId = getStoredUserId();
    if (!userId) return;
    const nextQuantity = Math.max(1, Math.min(quantity, Number(stock) || quantity));
    setActionLoading(productId);
    try {
      const response = await updateCartQuantity(userId, productId, nextQuantity);
      applyCartResponse(response);
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Unable to update quantity.');
    } finally {
      setActionLoading('');
    }
  };

  const handleRemove = async (productId) => {
    const userId = getStoredUserId();
    if (!userId) return;
    setActionLoading(productId);
    try {
      const response = await removeFromCart(userId, productId);
      applyCartResponse(response);
      toast.success('Product removed from cart');
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Unable to remove product.');
    } finally {
      setActionLoading('');
    }
  };

  const handleClearCart = async () => {
    const userId = getStoredUserId();
    if (!userId) return;
    setActionLoading('clear');
    try {
      const response = await clearCart(userId);
      applyCartResponse(response);
      toast.success('Cart cleared');
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Unable to clear cart.');
    } finally {
      setActionLoading('');
    }
  };

  const handleCheckoutClick = () => {
    if (onNavigate) {
      onNavigate('/checkout');
      return;
    }
    window.history.pushState({}, '', '/checkout');
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const totalItems = items.reduce((total, item) => total + Number(item.quantity || 0), 0);
  const subtotal = items.reduce((total, item) => {
    const product = item.product;
    return total + Number(product?.price || 0) * Number(item.quantity || 0);
  }, 0);

  return (
    <div className="cart-page">
      <div className="cart-header">
        <h1>Shopping Cart</h1>
        <p>Review your items before checkout.</p>
      </div>

      {loading ? (
        <p className="cart-state">Loading your cart...</p>
      ) : error ? (
        <p className="cart-state cart-state--error">{error}</p>
      ) : (
        <div className="cart-container">
          <div className="cart-items">
            <div className="cart-items-heading">
              <h2>Your Items ({totalItems})</h2>
              {items.length > 0 && (
                <button
                  type="button"
                  className="cart-clear-btn"
                  disabled={actionLoading === 'clear'}
                  onClick={handleClearCart}
                >
                  Clear Cart
                </button>
              )}
            </div>

            {items.length === 0 ? (
              <div className="empty-cart">
                <div className="empty-icon">🛒</div>
                <h3>Your cart is empty!</h3>
                <p>Looks like you haven't added anything yet.</p>
                <button type="button" onClick={() => onNavigate?.('/')}>
                  Continue Shopping
                </button>
              </div>
            ) : (
              <div className="cart-item-list">
                {items.map((item) => {
                  const product = item.product;
                  if (!product) return null;
                  const productId = product._id || product.id;
                  const stock = Number(product.stock) || 0;
                  return (
                    <article className="cart-item" key={productId}>
                      <img src={product.image} alt={product.name} />
                      <div className="cart-item-details">
                        <h3>{product.name}</h3>
                        <p>{formatPrice(product.price)}</p>
                        <div className="cart-item-actions">
                          <div className="cart-quantity">
                            <button
                              type="button"
                              aria-label={`Decrease ${product.name} quantity`}
                              disabled={item.quantity <= 1 || actionLoading === productId}
                              onClick={() => handleQuantityChange(productId, item.quantity - 1, stock)}
                            >
                              −
                            </button>
                            <span>{item.quantity}</span>
                            <button
                              type="button"
                              aria-label={`Increase ${product.name} quantity`}
                              disabled={stock > 0 && item.quantity >= stock || actionLoading === productId}
                              onClick={() => handleQuantityChange(productId, item.quantity + 1, stock)}
                            >
                              +
                            </button>
                          </div>
                          <button
                            type="button"
                            className="cart-remove-btn"
                            disabled={actionLoading === productId}
                            onClick={() => handleRemove(productId)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          <div className="cart-summary">
            <h2>Order Summary</h2>
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Shipping</span>
              <span>Free</span>
            </div>
            <div className="summary-total">
              <span>Total</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <button
              type="button"
              className="checkout-btn"
              onClick={handleCheckoutClick}
            >
              Proceed to Checkout
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;
