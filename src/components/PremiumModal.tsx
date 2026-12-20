import { BookStack, Check, Code, Crown, StatsReport } from 'iconoir-react'
import { IconButton } from '@/components/ui/icon-button'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface PremiumModalProps {
  open: boolean
  onClose: () => void
  onActivate: () => void
}

const PERKS = [
  { Icon: BookStack, label: 'All Intermediate and Advanced lessons' },
  { Icon: Code, label: 'SQL, Pandas, and PySpark editors' },
  { Icon: StatsReport, label: 'Expected output checks and progress tracking' },
]

export function PremiumModal({ open, onClose, onActivate }: PremiumModalProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose() }}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crown className="text-[#e11d48]" aria-hidden="true" />
            DataDojo Premium
          </DialogTitle>
          <DialogDescription className="sr-only">
            Free plan includes Basic SQL lessons. Premium unlocks the rest.
          </DialogDescription>
        </DialogHeader>
        <ul className="grid gap-3 p-0">
          {PERKS.map(({ Icon, label }) => (
            <li key={label} className="flex list-none items-center gap-3 text-sm">
              <span className="grid size-8 place-items-center rounded-full bg-[#ffe4e8] text-[#be123c]">
                <Icon aria-hidden="true" />
              </span>
              {label}
            </li>
          ))}
        </ul>
        <DialogFooter className="border-0 bg-transparent sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose}>
            Keep free
          </Button>
          <IconButton
            label="Activate Premium"
            text="Activate"
            labelFrom="sm"
            icon={<Check />}
            variant="default"
            className="bg-[#e11d48] text-white hover:bg-[#be123c]"
            onClick={onActivate}
          />
        </DialogFooter>
        <p className="text-xs text-muted-foreground">Demo unlock — no payment in this prototype.</p>
      </DialogContent>
    </Dialog>
  )
}
