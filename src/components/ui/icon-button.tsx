import type { ComponentProps, ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

/** Breakpoint at which the text label appears next to the icon. */
export type LabelFrom = 'sm' | 'md' | 'lg' | 'xl'

// Full class names so Tailwind can see them.
const BUTTON_AT: Record<LabelFrom, string> = {
  sm: 'sm:w-auto sm:gap-2 sm:px-3',
  md: 'md:w-auto md:gap-2 md:px-3',
  lg: 'lg:w-auto lg:gap-2 lg:px-3',
  xl: 'xl:w-auto xl:gap-2 xl:px-3',
}
const TEXT_AT: Record<LabelFrom, string> = {
  sm: 'hidden sm:inline',
  md: 'hidden md:inline',
  lg: 'hidden lg:inline',
  xl: 'hidden xl:inline',
}
const TIP_HIDDEN_AT: Record<LabelFrom, string> = {
  sm: 'sm:hidden',
  md: 'md:hidden',
  lg: 'lg:hidden',
  xl: 'xl:hidden',
}

type IconButtonProps = Omit<ComponentProps<typeof Button>, 'children' | 'aria-label'> & {
  /** Spoken name, hover tooltip, and the visible text once `labelFrom` is reached. */
  label: string
  icon: ReactNode
  /** Shorter visible text when the spoken label is long. Should be the start of `label`. */
  text?: string
  /**
   * Show the label as text beside the icon from this breakpoint up.
   * Below it the button stays icon-only. Omit for always icon-only.
   */
  labelFrom?: LabelFrom
}

export function IconButton({
  label,
  icon,
  text,
  labelFrom,
  size = 'icon',
  variant = 'ghost',
  className,
  ...props
}: IconButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          size={size}
          variant={variant}
          aria-label={label}
          className={cn(labelFrom && BUTTON_AT[labelFrom], className)}
          {...props}
        >
          {icon}
          {labelFrom ? <span className={TEXT_AT[labelFrom]}>{text ?? label}</span> : null}
        </Button>
      </TooltipTrigger>
      <TooltipContent className={labelFrom ? TIP_HIDDEN_AT[labelFrom] : undefined}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
