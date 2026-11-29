interface PremiumModalProps {
  open: boolean
  onClose: () => void
  onActivate: () => void
}

export function PremiumModal({ open, onClose, onActivate }: PremiumModalProps) {
  if (!open) return null

  return (
    <div className="dd-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="dd-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="premium-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="premium-title">Unlock DataDojo Premium</h2>
        <p>
          Free plan includes all <strong>Basic SQL</strong> lessons. Premium unlocks
          Intermediate + Advanced questions, full solutions, and multi-language practice.
        </p>
        <ul>
          <li>All Intermediate & Advanced lessons</li>
          <li>SQL · Pandas · PySpark editors</li>
          <li>Expected output checks & progress tracking</li>
        </ul>
        <div className="dd-modal-actions">
          <button type="button" className="dl-ghost" onClick={onClose}>
            Keep free plan
          </button>
          <button type="button" className="dd-premium-btn" onClick={onActivate}>
            Activate Premium
          </button>
        </div>
        <p className="dd-modal-note">Demo unlock — no payment in this prototype.</p>
      </div>
    </div>
  )
}
