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

export function PremiumModal({ open, onClose, onActivate }: PremiumModalProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose() }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Unlock DataDojo Premium</DialogTitle>
          <DialogDescription>
            Free plan includes all Basic SQL lessons. Premium unlocks Intermediate + Advanced
            questions, full solutions, and multi-language practice.
          </DialogDescription>
        </DialogHeader>
        <ul className="grid gap-1.5 pl-4 text-sm">
          <li>All Intermediate & Advanced lessons</li>
          <li>SQL · Pandas · PySpark editors</li>
          <li>Expected output checks & progress tracking</li>
        </ul>
        <DialogFooter className="border-0 bg-transparent sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose}>
            Keep free plan
          </Button>
          <Button
            type="button"
            className="bg-[#e11d48] text-white hover:bg-[#be123c]"
            onClick={onActivate}
          >
            Activate Premium
          </Button>
        </DialogFooter>
        <p className="text-xs text-muted-foreground">Demo unlock — no payment in this prototype.</p>
      </DialogContent>
    </Dialog>
  )
}
