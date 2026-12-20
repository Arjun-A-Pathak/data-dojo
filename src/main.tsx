import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { NuqsAdapter } from 'nuqs/adapters/react'
import { IconoirProvider } from 'iconoir-react'
import { TooltipProvider } from '@/components/ui/tooltip'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <IconoirProvider iconProps={{ width: '1.25em', height: '1.25em', strokeWidth: 1.75 }}>
      <TooltipProvider delayDuration={200}>
        <NuqsAdapter>
          <App />
        </NuqsAdapter>
      </TooltipProvider>
    </IconoirProvider>
  </StrictMode>,
)
