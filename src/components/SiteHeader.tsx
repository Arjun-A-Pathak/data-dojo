import { userInitials } from '../lib/premium'
import type { SessionUser } from '../types'

interface SiteHeaderProps {
  session: SessionUser
  isPremium: boolean
  active?: 'learn' | 'progress' | 'admin'
  onLearn?: () => void
  onProgress?: () => void
  onAdmin?: () => void
  onPremium: () => void
  onLogout: () => void
}

export function SiteHeader({
  session,
  isPremium,
  active = 'learn',
  onLearn,
  onProgress,
  onAdmin,
  onPremium,
  onLogout,
}: SiteHeaderProps) {
  return (
    <header className="dd-topnav">
      <div className="dd-topnav-inner">
        <div className="dd-topnav-left">
          <button type="button" className="dd-brand" onClick={onLearn}>
            <span className="dd-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" width="28" height="28">
                <circle cx="16" cy="16" r="16" fill="#e11d48" />
                <path
                  d="M10 13.5c0-1.2.9-2 2-2s2 .8 2 2-.9 2-2 2-2-.8-2-2zm8 0c0-1.2.9-2 2-2s2 .8 2 2-.9 2-2 2-2-.8-2-2zM11.5 20c1.2 1.4 2.7 2.2 4.5 2.2s3.3-.8 4.5-2.2"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <circle cx="12" cy="13.5" r="1" fill="#fff" />
                <circle cx="20" cy="13.5" r="1" fill="#fff" />
              </svg>
            </span>
            <span className="dd-brand-name">DataDojo</span>
          </button>

          <nav className="dd-links" aria-label="Main">
            {onLearn ? (
              <button
                type="button"
                className={active === 'learn' ? 'active' : ''}
                aria-current={active === 'learn' ? 'page' : undefined}
                onClick={onLearn}
              >
                Lessons
              </button>
            ) : null}
            {onProgress ? (
              <button
                type="button"
                className={active === 'progress' ? 'active' : ''}
                aria-current={active === 'progress' ? 'page' : undefined}
                onClick={onProgress}
              >
                Progress
              </button>
            ) : null}
            {session.isAdmin && onAdmin ? (
              <button
                type="button"
                className={active === 'admin' ? 'active' : ''}
                aria-current={active === 'admin' ? 'page' : undefined}
                onClick={onAdmin}
              >
                Admin
              </button>
            ) : null}
          </nav>
        </div>

        <div className="dd-topnav-right">
          <div className="dd-profile" title={session.email}>
            <span className="dd-avatar">{userInitials(session.name)}</span>
            <span className="dd-profile-name">{session.name}</span>
          </div>

          {isPremium ? (
            <span className="dd-premium-badge">Premium</span>
          ) : (
            <button type="button" className="dd-premium-btn" onClick={onPremium}>
              Unlock Premium
            </button>
          )}

          <button type="button" className="dd-logout" onClick={onLogout}>
            Log out
          </button>
        </div>
      </div>
    </header>
  )
}
