function Footer({ onNavigate }) {
  const handleLink = (path, event) => {
    if (!onNavigate) return
    event.preventDefault()
    onNavigate(path)
  }

  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-brand">
          <h2>SHOP<span>PIX.</span></h2>
          <p>Your style, your choice. Discover premium fashion and lifestyle products at the best prices.</p>
        </div>

        <div className="footer-links">
          <h3>Quick Links</h3>
          <a href="/" onClick={(e) => handleLink('/', e)}>Home</a>
          <a href="/shop" onClick={(e) => handleLink('/shop', e)}>Shop</a>
          <a href="/about" onClick={(e) => handleLink('/about', e)}>About Us</a>
          <a href="/contact" onClick={(e) => handleLink('/contact', e)}>Contact</a>
        </div>

        <div className="footer-links">
          <h3>Customer Service</h3>
          <a href="/contact#faqs" onClick={(e) => handleLink('/contact#faqs', e)}>FAQs</a>
          <a href="/about#about-why-choose-us" onClick={(e) => handleLink('/about#about-why-choose-us', e)}>Shipping Policy</a>
          <a href="/about#about-why-choose-us" onClick={(e) => handleLink('/about#about-why-choose-us', e)}>Easy Returns</a>
          <a href="/contact#support" onClick={(e) => handleLink('/contact#support', e)}>Help &amp; Support</a>
        </div>

        <div className="footer-contact">
          <h3>Contact Us</h3>
          <p>Email: support@shoppix.com</p>
          <p>Available 24/7</p>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© 2026 SHOPPIX. All Rights Reserved.</p>
      </div>
    </footer>
  )
}

export default Footer
