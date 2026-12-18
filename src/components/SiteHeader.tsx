import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
          <Button type="button" variant="ghost" className="dd-brand h-auto px-1" onClick={onLearn}>
            <span className="dd-mark" aria-hidden="true">
              <svg className="size-7" viewBox="0 0 32 32" width="28" height="28">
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
          </Button>

          <nav className="dd-links" aria-label="Main">
            {onLearn ? (
              <Button
                type="button"
                variant="ghost"
                className={active === 'learn' ? 'bg-muted' : ''}
                aria-current={active === 'learn' ? 'page' : undefined}
                onClick={onLearn}
              >
                Lessons
              </Button>
            ) : null}
            {onProgress ? (
              <Button
                type="button"
                variant="ghost"
                className={active === 'progress' ? 'bg-muted' : ''}
                aria-current={active === 'progress' ? 'page' : undefined}
                onClick={onProgress}
              >
                Progress
              </Button>
            ) : null}
            {session.isAdmin && onAdmin ? (
              <Button
                type="button"
                variant="ghost"
                className={active === 'admin' ? 'bg-muted' : ''}
                aria-current={active === 'admin' ? 'page' : undefined}
                onClick={onAdmin}
              >
                Admin
              </Button>
            ) : null}
          </nav>
        </div>

        <div className="dd-topnav-right">
          <div className="dd-profile" title={session.email}>
            <span className="dd-avatar">{userInitials(session.name)}</span>
            <span className="dd-profile-name">{session.name}</span>
          </div>

          {isPremium ? (
            <Badge className="h-auto bg-[#ffe4e8] px-3 py-1.5 text-[#be123c]">Premium</Badge>
          ) : (
            <Button
              type="button"
              className="bg-[#e11d48] text-white hover:bg-[#be123c]"
              onClick={onPremium}
            >
              Unlock Premium
            </Button>
          )}

          <Button type="button" variant="ghost" onClick={onLogout}>
            Log out
          </Button>
        </div>
      </div>
    </header>
  )
}
