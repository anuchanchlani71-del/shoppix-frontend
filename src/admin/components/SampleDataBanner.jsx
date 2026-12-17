import { FlaskConical } from 'lucide-react'

function SampleDataBanner({
  title = 'Frontend Sample Data Preview',
  description,
  badgeText = 'Sample UI Mode',
  action,
}) {
  return (
    <div className="adm-notice-banner" role="note" style={{ marginBottom: 20 }}>
      <div className="adm-notice-banner-left">
        <span className="adm-notice-icon" aria-hidden="true">
          <FlaskConical size={18} />
        </span>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 3 }}>
            <h4 style={{ marginBottom: 0 }}>{title}</h4>
            <span className="adm-badge adm-badge--warning">{badgeText}</span>
          </div>
          <p>{description}</p>
        </div>
      </div>
      {action && <div style={{ flexShrink: 0 }}>{action}</div>}
    </div>
  )
}

export default SampleDataBanner
