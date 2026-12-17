import { motion } from 'framer-motion'
import './ShoppingFlow.css'

const checkoutItems = [
  {
    name: 'Premium Casual Jacket',
    variant: 'Fashion • Medium',
    quantity: 1,
    price: 2499,
    image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=500&q=85',
  },
  {
    name: 'Classic Digital Watch',
    variant: 'Accessories • Black',
    quantity: 1,
    price: 3999,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=500&q=85',
  },
]

function CheckoutPage({ onNavigate }) {
  const subtotal = checkoutItems.reduce((total, item) => total + item.price * item.quantity, 0)
  const shipping = 0
  const total = subtotal + shipping

  return (
    <main className="shopping-flow-page">
      <div className="shopping-flow-container">
        <div className="shopping-flow-heading">
          <span className="shopping-flow-eyebrow">SECURE CHECKOUT</span>
          <h1>Checkout</h1>
          <p>Review your delivery details and order summary.</p>
        </div>

        <div className="checkout-progress" aria-label="Checkout progress">
          <div className="checkout-progress-step is-active">
            <span>1</span>
            <strong>Shipping</strong>
          </div>
          <div className="checkout-progress-line" />
          <div className="checkout-progress-step">
            <span>2</span>
            <strong>Payment</strong>
          </div>
          <div className="checkout-progress-line" />
          <div className="checkout-progress-step">
            <span>3</span>
            <strong>Confirmation</strong>
          </div>
        </div>

        <div className="shopping-flow-layout">
          <div className="shopping-flow-main">
            <motion.section
              className="shopping-flow-card"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              <div className="shopping-flow-card-heading">
                <span>01</span>
                <div>
                  <h2>Contact Information</h2>
                  <p>We’ll use these details for delivery updates.</p>
                </div>
              </div>
              <div className="shopping-flow-form-grid">
                <label className="shopping-flow-field">
                  <span>Full name</span>
                  <input type="text" placeholder="Enter your full name" />
                </label>
                <label className="shopping-flow-field">
                  <span>Email address</span>
                  <input type="email" placeholder="you@example.com" />
                </label>
                <label className="shopping-flow-field">
                  <span>Phone number</span>
                  <input type="tel" placeholder="+91 98765 43210" />
                </label>
              </div>
            </motion.section>

            <motion.section
              className="shopping-flow-card"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.08 }}
            >
              <div className="shopping-flow-card-heading">
                <span>02</span>
                <div>
                  <h2>Shipping Address</h2>
                  <p>Add the address where you want this order delivered.</p>
                </div>
              </div>
              <div className="shopping-flow-form-grid">
                <label className="shopping-flow-field shopping-flow-field--full">
                  <span>Street address</span>
                  <input type="text" placeholder="House number, street, area" />
                </label>
                <label className="shopping-flow-field">
                  <span>City</span>
                  <input type="text" placeholder="City" />
                </label>
                <label className="shopping-flow-field">
                  <span>State</span>
                  <input type="text" placeholder="State" />
                </label>
                <label className="shopping-flow-field">
                  <span>PIN code</span>
                  <input type="text" inputMode="numeric" placeholder="PIN code" />
                </label>
                <label className="shopping-flow-field">
                  <span>Country</span>
                  <input type="text" value="India" readOnly />
                </label>
              </div>
            </motion.section>

            <motion.section
              className="shopping-flow-card"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.16 }}
            >
              <div className="shopping-flow-card-heading">
                <span>03</span>
                <div>
                  <h2>Delivery Method</h2>
                  <p>Choose how you would like to receive your order.</p>
                </div>
              </div>
              <div className="shopping-flow-options">
                <label className="shopping-flow-option is-selected">
                  <input type="radio" name="delivery" defaultChecked />
                  <span className="shopping-flow-option-icon">🚚</span>
                  <span>
                    <strong>Standard Delivery</strong>
                    <small>3–5 business days</small>
                  </span>
                  <b>Free</b>
                </label>
                <label className="shopping-flow-option">
                  <input type="radio" name="delivery" />
                  <span className="shopping-flow-option-icon">⚡</span>
                  <span>
                    <strong>Express Delivery</strong>
                    <small>1–2 business days</small>
                  </span>
                  <b>₹199</b>
                </label>
              </div>
            </motion.section>
          </div>

          <aside className="shopping-flow-summary">
            <h2>Order Summary</h2>
            <div className="shopping-flow-items">
              {checkoutItems.map((item) => (
                <article className="shopping-flow-item" key={item.name}>
                  <div className="shopping-flow-item-image">
                    <img src={item.image} alt={item.name} />
                    <span>{item.quantity}</span>
                  </div>
                  <div>
                    <h3>{item.name}</h3>
                    <p>{item.variant}</p>
                  </div>
                  <strong>₹{item.price.toLocaleString('en-IN')}</strong>
                </article>
              ))}
            </div>
            <div className="shopping-flow-totals">
              <div><span>Subtotal</span><strong>₹{subtotal.toLocaleString('en-IN')}</strong></div>
              <div><span>Shipping</span><strong>{shipping === 0 ? 'Free' : `₹${shipping}`}</strong></div>
              <div className="shopping-flow-total"><span>Total</span><strong>₹{total.toLocaleString('en-IN')}</strong></div>
            </div>
            <button
              type="button"
              className="shopping-flow-primary"
              onClick={() => onNavigate('/payment')}
            >
              Continue to Payment <span aria-hidden="true">→</span>
            </button>
            <button
              type="button"
              className="shopping-flow-secondary"
              onClick={() => onNavigate('/cart')}
            >
              Return to Cart
            </button>
          </aside>
        </div>
      </div>
    </main>
  )
}

export default CheckoutPage
