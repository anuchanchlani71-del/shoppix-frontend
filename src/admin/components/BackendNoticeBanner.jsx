import { Info } from 'lucide-react'

function BackendNoticeBanner({ title, description, endpoints = [], action }) {
  return (
    <div className="adm-notice-banner" role="status">
      <div className="adm-notice-banner-left">
        <span className="adm-notice-icon" aria-hidden="true">
          <Info size={18} />
        </span>
        <div>
          <h4>{title}</h4>
          <p>{description}</p>
          {endpoints.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {endpoints.map((ep) => (
                <span className="adm-code-pill" key={ep}>
                  {ep}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      {action && <div style={{ flexShrink: 0 }}>{action}</div>}
    </div>
  )
}

export default BackendNoticeBanner
