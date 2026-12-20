import { Flash, Leaf, Rocket } from 'iconoir-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

export type DifficultyKey = 'easy' | 'intermediate' | 'hard'

const META: Record<DifficultyKey, { label: string; Icon: typeof Leaf; className: string }> = {
  easy: { label: 'Easy', Icon: Leaf, className: 'bg-emerald-100 text-emerald-700' },
  intermediate: { label: 'Intermediate', Icon: Flash, className: 'bg-amber-100 text-amber-700' },
  hard: { label: 'Hard', Icon: Rocket, className: 'bg-rose-100 text-rose-700' },
}

/** Accepts curriculum levels or the question bank's difficulty names. */
export function toDifficultyKey(value: string): DifficultyKey {
  const v = value.toLowerCase()
  if (v === 'basic' || v === 'beginner' || v === 'easy') return 'easy'
  if (v === 'intermediate') return 'intermediate'
  return 'hard'
}

export function DifficultyIcon({ level }: { level: string }) {
  const { label, Icon, className } = META[toDifficultyKey(level)]
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          role="img"
          aria-label={label}
          className={`inline-flex h-6 min-w-6 items-center justify-center gap-1 rounded-full px-1 text-xs font-semibold sm:px-2 ${className}`}
        >
          <Icon width="0.95em" height="0.95em" />
          <span className="hidden sm:inline">{label}</span>
        </span>
      </TooltipTrigger>
      <TooltipContent className="sm:hidden">{label}</TooltipContent>
    </Tooltip>
  )
}
