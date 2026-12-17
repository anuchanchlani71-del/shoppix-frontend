import { useState } from 'react'
import { motion } from 'framer-motion'
import './ShoppingFlow.css'

function PaymentPage({ onNavigate }) {
  const [paymentMethod, setPaymentMethod] = useState('card')

  return (
    <main className="shopping-flow-page">
      <div className="shopping-flow-container">
        <div className="shopping-flow-heading">
          <span className="shopping-flow-eyebrow">SECURE CHECKOUT</span>
          <h1>Payment</h1>
          <p>Select a payment method for this preview checkout.</p>
        </div>

        <div className="checkout-progress" aria-label="Checkout progress">
          <div className="checkout-progress-step is-complete"><span>✓</span><strong>Shipping</strong></div>
          <div className="checkout-progress-line is-complete" />
          <div className="checkout-progress-step is-active"><span>2</span><strong>Payment</strong></div>
          <div className="checkout-progress-line" />
          <div className="checkout-progress-step"><span>3</span><strong>Confirmation</strong></div>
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
                  <h2>Payment Method</h2>
                  <p>This page is a UI preview only.</p>
                </div>
              </div>

              <div className="payment-method-list">
                <label className={`payment-method ${paymentMethod === 'card' ? 'is-selected' : ''}`}>
                  <input type="radio" name="payment" checked={paymentMethod === 'card'} onChange={() => setPaymentMethod('card')} />
                  <span className="payment-method-icon">💳</span>
                  <span><strong>Credit / Debit Card</strong><small>Visa, Mastercard and RuPay</small></span>
                </label>
                <label className={`payment-method ${paymentMethod === 'upi' ? 'is-selected' : ''}`}>
                  <input type="radio" name="payment" checked={paymentMethod === 'upi'} onChange={() => setPaymentMethod('upi')} />
                  <span className="payment-method-icon">UPI</span>
                  <span><strong>UPI</strong><small>Scan or enter a UPI ID</small></span>
                </label>
                <label className={`payment-method ${paymentMethod === 'cod' ? 'is-selected' : ''}`}>
                  <input type="radio" name="payment" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                  <span className="payment-method-icon">₹</span>
                  <span><strong>Cash on Delivery</strong><small>Pay when your order arrives</small></span>
                </label>
              </div>
            </motion.section>

            {paymentMethod === 'card' && (
              <motion.section className="shopping-flow-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <div className="shopping-flow-card-heading">
                  <span>02</span>
                  <div><h2>Card Details</h2><p>Enter your card information.</p></div>
                </div>
                <div className="shopping-flow-form-grid">
                  <label className="shopping-flow-field shopping-flow-field--full">
                    <span>Card holder name</span>
                    <input type="text" placeholder="Name on card" />
                  </label>
                  <label className="shopping-flow-field shopping-flow-field--full">
                    <span>Card number</span>
                    <input type="text" inputMode="numeric" placeholder="0000 0000 0000 0000" />
                  </label>
                  <label className="shopping-flow-field">
                    <span>Expiry date</span>
                    <input type="text" placeholder="MM / YY" />
                  </label>
                  <label className="shopping-flow-field">
                    <span>CVV</span>
                    <input type="password" inputMode="numeric" placeholder="•••" />
                  </label>
                </div>
              </motion.section>
            )}

            {paymentMethod === 'upi' && (
              <motion.section className="shopping-flow-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <div className="shopping-flow-card-heading">
                  <span>02</span>
                  <div><h2>UPI Details</h2><p>Enter or select a UPI option.</p></div>
                </div>
                <label className="shopping-flow-field">
                  <span>UPI ID</span>
                  <input type="text" placeholder="name@bank" />
                </label>
              </motion.section>
            )}

            {paymentMethod === 'cod' && (
              <motion.section className="payment-note" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <span>₹</span>
                <div><strong>Cash on Delivery selected</strong><p>Payment would be collected when the order is delivered.</p></div>
              </motion.section>
            )}
          </div>

          <aside className="shopping-flow-summary">
            <h2>Billing Summary</h2>
            <div className="shopping-flow-totals">
              <div><span>Subtotal</span><strong>₹6,498</strong></div>
              <div><span>Shipping</span><strong>Free</strong></div>
              <div className="shopping-flow-total"><span>Total</span><strong>₹6,498</strong></div>
            </div>
            <button type="button" className="shopping-flow-primary" onClick={() => onNavigate('/order-success')}>
              Place Order <span aria-hidden="true">→</span>
            </button>
            <button type="button" className="shopping-flow-secondary" onClick={() => onNavigate('/checkout')}>
              Back to Checkout
            </button>
          </aside>
        </div>
      </div>
    </main>
  )
}

export default PaymentPage
