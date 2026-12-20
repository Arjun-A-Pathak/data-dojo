import { BookStack, Crown, LogOut, Settings, StatsReport } from 'iconoir-react'
import { IconButton } from '@/components/ui/icon-button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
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
          </button>

          <nav className="dd-links" aria-label="Main">
            {onLearn ? (
              <IconButton
                label="Lessons"
                labelFrom="md"
                icon={<BookStack />}
                className={active === 'learn' ? 'bg-muted text-primary' : ''}
                aria-current={active === 'learn' ? 'page' : undefined}
                onClick={onLearn}
              />
            ) : null}
            {onProgress ? (
              <IconButton
                label="Progress"
                labelFrom="md"
                icon={<StatsReport />}
                className={active === 'progress' ? 'bg-muted text-primary' : ''}
                aria-current={active === 'progress' ? 'page' : undefined}
                onClick={onProgress}
              />
            ) : null}
            {session.isAdmin && onAdmin ? (
              <IconButton
                label="Admin"
                labelFrom="md"
                icon={<Settings />}
                className={active === 'admin' ? 'bg-muted text-primary' : ''}
                aria-current={active === 'admin' ? 'page' : undefined}
                onClick={onAdmin}
              />
            ) : null}
          </nav>
        </div>

        <div className="dd-topnav-right">
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="dd-avatar" aria-label={`${session.name}, ${session.email}`} role="img">
                {userInitials(session.name)}
              </span>
            </TooltipTrigger>
            <TooltipContent className="lg:hidden">{session.name}</TooltipContent>
          </Tooltip>
          <span className="hidden text-sm font-medium lg:inline">{session.name}</span>

          {isPremium ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <span
                  role="img"
                  aria-label="Premium member"
                  className="inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-full bg-[#ffe4e8] px-1 text-sm font-medium text-[#be123c] md:px-3"
                >
                  <Crown />
                  <span className="hidden md:inline">Premium</span>
                </span>
              </TooltipTrigger>
              <TooltipContent className="md:hidden">Premium</TooltipContent>
            </Tooltip>
          ) : (
            <IconButton
              label="Premium"
              labelFrom="md"
              icon={<Crown />}
              variant="default"
              className="bg-[#e11d48] text-white hover:bg-[#be123c]"
              onClick={onPremium}
            />
          )}

          <IconButton label="Log out" labelFrom="lg" icon={<LogOut />} onClick={onLogout} />
        </div>
      </div>
    </header>
  )
}
