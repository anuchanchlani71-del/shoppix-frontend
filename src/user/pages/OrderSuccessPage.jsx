import { motion } from 'framer-motion'
import './ShoppingFlow.css'

function OrderSuccessPage({ onNavigate }) {
  return (
    <main className="shopping-flow-page order-success-page">
      <div className="shopping-flow-container shopping-flow-container--narrow">
        <motion.section
          className="order-success-card"
          initial={{ opacity: 0, scale: 0.96, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
        >
          <motion.div
            className="order-success-icon"
            initial={{ scale: 0.5, rotate: -8 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.18, duration: 0.45, type: 'spring', stiffness: 240 }}
            aria-hidden="true"
          >
            ✓
          </motion.div>

          <span className="shopping-flow-eyebrow">PREVIEW CONFIRMATION</span>
          <h1>Order Flow Completed</h1>
          <p className="order-success-message">
            This success page is a frontend preview only. No payment or order has been created.
          </p>

          <div className="order-success-details">
            <div><span>Order reference</span><strong>SPX-PREVIEW</strong></div>
            <div><span>Estimated delivery</span><strong>3–5 business days</strong></div>
            <div><span>Payment method</span><strong>Preview only</strong></div>
            <div><span>Total</span><strong>₹6,498</strong></div>
          </div>

          <div className="order-success-actions">
            <button type="button" className="shopping-flow-primary" onClick={() => onNavigate('/')}>
              Continue Shopping
            </button>
            <button type="button" className="shopping-flow-secondary" onClick={() => onNavigate('/profile#orders')}>
              View Orders
            </button>
          </div>
        </motion.section>
      </div>
    </main>
  )
}

export default OrderSuccessPage
