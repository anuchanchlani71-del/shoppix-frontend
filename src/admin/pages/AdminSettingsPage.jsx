import { useEffect, useState } from 'react'
import {
  Activity,
  Building2,
  Database,
  RefreshCw,
  RotateCcw,
  Save,
  Settings,
  Sliders,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAdminUI } from '../context/adminContexts'
import { ADMIN_API_BASE_URL, extractApiError } from '../services/adminApi'
import { checkBackendHealth } from '../services/adminAuthService'
import { fetchAdminSettings, updateAdminSettings } from '../services/adminSettingsService'

function AdminSettingsPage() {
  const { prefs, updatePref, resetPrefs, catalogSnapshot, refreshCatalogSnapshot } = useAdminUI()

  const [activeTab, setActiveTab] = useState('store')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [saveError, setSaveError] = useState('')

  const [settingsForm, setSettingsForm] = useState({
    store: {
      storeName: 'SHOPPIX',
      tagline: '',
      storeEmail: '',
      storePhone: '',
      storeAddress: '',
      storeLogoUrl: '',
    },
    commerce: {
      currency: 'INR',
      currencySymbol: '₹',
      taxPercentage: 0,
      defaultShippingCharge: 50,
      freeShippingThreshold: 0,
      minimumOrderAmount: 0,
    },
    order: {
      returnWindowDays: 14,
      codAvailable: true,
      minOrderQuantity: 1,
      maxOrderQuantity: 20,
    },
    inventory: {
      lowStockThreshold: 10,
      showOutOfStockProducts: true,
    },
    website: {
      maintenanceMode: false,
      announcementBanner: '',
      showAnnouncementBanner: false,
      featuredProductsLimit: 8,
    },
    legal: {
      supportEmail: '',
      supportPhone: '',
      supportHours: '',
      privacyPolicySlug: 'privacy-policy',
      termsSlug: 'terms-and-conditions',
      shippingPolicySlug: 'shipping-policy',
      returnPolicySlug: 'return-policy',
    },
  })

  const [pinging, setPinging] = useState(false)
  const [pingResult, setPingResult] = useState(null)

  useEffect(() => {
    let active = true
    fetchAdminSettings()
      .then((data) => {
        if (!active || !data.settings) return
        setSettingsForm((prev) => ({
          store: { ...prev.store, ...(data.settings.store || {}) },
          commerce: { ...prev.commerce, ...(data.settings.commerce || {}) },
          order: { ...prev.order, ...(data.settings.order || {}) },
          inventory: { ...prev.inventory, ...(data.settings.inventory || {}) },
          website: { ...prev.website, ...(data.settings.website || {}) },
          legal: { ...prev.legal, ...(data.settings.legal || {}) },
        }))
        setLoadError('')
      })
      .catch((err) => {
        if (active) setLoadError(extractApiError(err, 'Unable to load settings from MongoDB.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const updateSection = (section, field, value) => {
    setSettingsForm((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }))
  }

  const handleSaveSettings = async (e) => {
    e.preventDefault()
    setSaveError('')
    setSaving(true)
    try {
      const data = await updateAdminSettings({
        store: settingsForm.store,
        commerce: {
          ...settingsForm.commerce,
          taxPercentage: Number(settingsForm.commerce.taxPercentage),
          defaultShippingCharge: Number(settingsForm.commerce.defaultShippingCharge),
          freeShippingThreshold: Number(settingsForm.commerce.freeShippingThreshold),
          minimumOrderAmount: Number(settingsForm.commerce.minimumOrderAmount),
        },
        order: {
          ...settingsForm.order,
          returnWindowDays: Number(settingsForm.order.returnWindowDays),
          minOrderQuantity: Number(settingsForm.order.minOrderQuantity),
          maxOrderQuantity: Number(settingsForm.order.maxOrderQuantity),
        },
        inventory: {
          ...settingsForm.inventory,
          lowStockThreshold: Number(settingsForm.inventory.lowStockThreshold),
        },
        website: {
          ...settingsForm.website,
          featuredProductsLimit: Number(settingsForm.website.featuredProductsLimit),
        },
        legal: settingsForm.legal,
      })
      if (data.settings) {
        setSettingsForm((prev) => ({
          store: { ...prev.store, ...(data.settings.store || {}) },
          commerce: { ...prev.commerce, ...(data.settings.commerce || {}) },
          order: { ...prev.order, ...(data.settings.order || {}) },
          inventory: { ...prev.inventory, ...(data.settings.inventory || {}) },
          website: { ...prev.website, ...(data.settings.website || {}) },
          legal: { ...prev.legal, ...(data.settings.legal || {}) },
        }))
      }
      toast.success(data.message || 'Settings saved to MongoDB')
    } catch (err) {
      setSaveError(extractApiError(err, 'Failed to save settings'))
    } finally {
      setSaving(false)
    }
  }

  const handlePing = async () => {
    setPinging(true)
    try {
      const res = await checkBackendHealth()
      setPingResult({ ok: true, message: res.message, latencyMs: res.latencyMs })
      toast.success(`Backend responded in ${res.latencyMs}ms`)
    } catch {
      setPingResult({ ok: false, message: 'Unable to reach backend server' })
      toast.error('Backend health check failed')
    } finally {
      setPinging(false)
    }
  }

  return (
    <div>
      <header className="adm-page-head">
        <div>
          <span className="adm-eyebrow">
            <Settings size={13} /> PLATFORM CONFIGURATION
          </span>
          <h1 className="adm-page-title">Admin Settings</h1>
          <p className="adm-page-subtitle">
            Configure live store rules (shipping, COD, return window, low-stock threshold) and local workspace UI preferences.
          </p>
        </div>
        <div className="adm-head-actions">
          <span className="adm-badge adm-badge--success">
            <Database size={12} /> Live MongoDB Settings
          </span>
        </div>
      </header>

      <div className="adm-tabs" role="tablist" aria-label="Settings sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'store'}
          className={`adm-tab-btn ${activeTab === 'store' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('store')}
        >
          <Building2 size={15} /> Store & Commerce Rules
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'workspace'}
          className={`adm-tab-btn ${activeTab === 'workspace' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('workspace')}
        >
          <Sliders size={15} /> Local UI & Diagnostics
        </button>
      </div>

      {activeTab === 'store' && (
        <section className="adm-card adm-card--glass">
          {loading ? (
            <div className="adm-skeleton" style={{ height: 280 }} />
          ) : loadError ? (
            <div className="adm-login-error">{loadError}</div>
          ) : (
            <form onSubmit={handleSaveSettings} className="adm-form-stack">
              <div className="adm-form-grid-2">
                <label className="adm-field">
                  <span>Store Name *</span>
                  <input
                    type="text"
                    className="adm-input"
                    value={settingsForm.store.storeName}
                    onChange={(e) => updateSection('store', 'storeName', e.target.value)}
                    required
                  />
                </label>
                <label className="adm-field">
                  <span>Tagline</span>
                  <input
                    type="text"
                    className="adm-input"
                    value={settingsForm.store.tagline}
                    onChange={(e) => updateSection('store', 'tagline', e.target.value)}
                  />
                </label>
              </div>

              <div className="adm-form-grid-2">
                <label className="adm-field">
                  <span>Store Email *</span>
                  <input
                    type="email"
                    className="adm-input"
                    value={settingsForm.store.storeEmail}
                    onChange={(e) => updateSection('store', 'storeEmail', e.target.value)}
                    required
                  />
                </label>
                <label className="adm-field">
                  <span>Store Phone *</span>
                  <input
                    type="text"
                    className="adm-input"
                    value={settingsForm.store.storePhone}
                    onChange={(e) => updateSection('store', 'storePhone', e.target.value)}
                    required
                  />
                </label>
              </div>

              <div className="adm-form-grid-2">
                <label className="adm-field">
                  <span>Store Logo URL (optional)</span>
                  <input
                    type="url"
                    className="adm-input"
                    value={settingsForm.store.storeLogoUrl}
                    onChange={(e) => updateSection('store', 'storeLogoUrl', e.target.value)}
                  />
                </label>
                <label className="adm-field">
                  <span>Store Address</span>
                  <input
                    type="text"
                    className="adm-input"
                    value={settingsForm.store.storeAddress}
                    onChange={(e) => updateSection('store', 'storeAddress', e.target.value)}
                  />
                </label>
              </div>

              <hr style={{ border: 0, borderTop: '1px solid #e2e8f0' }} />

              <div className="adm-form-grid-2">
                <label className="adm-field">
                  <span>Tax Percentage (%, 0–50, applied after discount)</span>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    step="0.1"
                    className="adm-input"
                    value={settingsForm.commerce.taxPercentage}
                    onChange={(e) => updateSection('commerce', 'taxPercentage', e.target.value)}
                  />
                </label>
                <label className="adm-field">
                  <span>Minimum Order Amount ({settingsForm.commerce.currencySymbol}, 0 = disabled)</span>
                  <input
                    type="number"
                    min="0"
                    max="1000000"
                    className="adm-input"
                    value={settingsForm.commerce.minimumOrderAmount}
                    onChange={(e) => updateSection('commerce', 'minimumOrderAmount', e.target.value)}
                  />
                </label>
              </div>

              <div className="adm-form-grid-2">
                <label className="adm-field">
                  <span>Default Shipping Charge ({settingsForm.commerce.currencySymbol})</span>
                  <input
                    type="number"
                    min="0"
                    max="10000"
                    className="adm-input"
                    value={settingsForm.commerce.defaultShippingCharge}
                    onChange={(e) =>
                      updateSection('commerce', 'defaultShippingCharge', e.target.value)
                    }
                  />
                </label>
                <label className="adm-field">
                  <span>Free Shipping Threshold (0 = disabled)</span>
                  <input
                    type="number"
                    min="0"
                    className="adm-input"
                    value={settingsForm.commerce.freeShippingThreshold}
                    onChange={(e) =>
                      updateSection('commerce', 'freeShippingThreshold', e.target.value)
                    }
                  />
                </label>
              </div>

              <div className="adm-form-grid-2">
                <label className="adm-field">
                  <span>Return Window (Days, 1–90)</span>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    className="adm-input"
                    value={settingsForm.order.returnWindowDays}
                    onChange={(e) => updateSection('order', 'returnWindowDays', e.target.value)}
                  />
                </label>
                <label className="adm-field">
                  <span>Low Stock Alert Threshold (1–1000)</span>
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    className="adm-input"
                    value={settingsForm.inventory.lowStockThreshold}
                    onChange={(e) =>
                      updateSection('inventory', 'lowStockThreshold', e.target.value)
                    }
                  />
                </label>
              </div>

              <div className="adm-form-grid-2">
                <label className="adm-field">
                  <span>Announcement Banner</span>
                  <input
                    type="text"
                    className="adm-input"
                    value={settingsForm.website.announcementBanner}
                    onChange={(e) => updateSection('website', 'announcementBanner', e.target.value)}
                  />
                </label>
                <label className="adm-field">
                  <span>Support Hours</span>
                  <input
                    type="text"
                    className="adm-input"
                    value={settingsForm.legal.supportHours}
                    onChange={(e) => updateSection('legal', 'supportHours', e.target.value)}
                  />
                </label>
              </div>

              <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={settingsForm.order.codAvailable}
                    onChange={(e) => updateSection('order', 'codAvailable', e.target.checked)}
                  />
                  Cash on Delivery (COD) Enabled
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={settingsForm.website.showAnnouncementBanner}
                    onChange={(e) =>
                      updateSection('website', 'showAnnouncementBanner', e.target.checked)
                    }
                  />
                  Show Announcement Banner
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={settingsForm.website.maintenanceMode}
                    onChange={(e) =>
                      updateSection('website', 'maintenanceMode', e.target.checked)
                    }
                  />
                  Storefront Maintenance Notice
                </label>
              </div>

              {saveError && <div className="adm-login-error">{saveError}</div>}

              <div>
                <button type="submit" className="adm-btn adm-btn--primary" disabled={saving}>
                  <Save size={15} /> {saving ? 'Saving Settings...' : 'Save Platform Settings'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {activeTab === 'workspace' && (
        <section className="adm-dash-grid">
          <div className="adm-card adm-card--glass">
            <div className="adm-card-head">
              <div>
                <h2 className="adm-card-title">Browser Workspace Preferences</h2>
                <p className="adm-card-desc">Saved locally in your browser (localStorage)</p>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn--secondary adm-btn--sm"
                onClick={() => {
                  resetPrefs()
                  toast.success('Workspace preferences reset')
                }}
              >
                <RotateCcw size={14} /> Reset
              </button>
            </div>
            <div className="adm-form-stack">
              <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                <span>Smooth Scroll (Lenis)</span>
                <input
                  type="checkbox"
                  checked={prefs.smoothScroll}
                  onChange={(e) => updatePref('smoothScroll', e.target.checked)}
                />
              </label>
              <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                <span>3D Shopping Bag Visual (Three.js)</span>
                <input
                  type="checkbox"
                  checked={prefs.enable3D}
                  onChange={(e) => updatePref('enable3D', e.target.checked)}
                />
              </label>
              <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                <span>Compact Sidebar Default</span>
                <input
                  type="checkbox"
                  checked={prefs.compactSidebar}
                  onChange={(e) => updatePref('compactSidebar', e.target.checked)}
                />
              </label>
            </div>
          </div>

          <div className="adm-card">
            <div className="adm-card-head">
              <div>
                <h2 className="adm-card-title">API & Connection Diagnostics</h2>
                <p className="adm-card-desc">Endpoint: {ADMIN_API_BASE_URL}</p>
              </div>
            </div>
            <div className="adm-form-stack">
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="adm-btn adm-btn--primary adm-btn--sm"
                  onClick={handlePing}
                  disabled={pinging}
                >
                  <Activity size={14} /> {pinging ? 'Pinging...' : 'Test API Health'}
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn--secondary adm-btn--sm"
                  onClick={refreshCatalogSnapshot}
                  disabled={catalogSnapshot.loading}
                >
                  <RefreshCw size={14} /> Sync Catalog
                </button>
              </div>
              {pingResult && (
                <div className={pingResult.ok ? 'adm-badge adm-badge--success' : 'adm-login-error'}>
                  {pingResult.message} {pingResult.latencyMs ? `(${pingResult.latencyMs}ms)` : ''}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

export default AdminSettingsPage
