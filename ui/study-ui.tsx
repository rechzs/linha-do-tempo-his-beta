import { createRoot } from 'react-dom/client'
import { IconMicrophone, IconUser } from '@tabler/icons-react'
import icons from '../dist/study-icons.js'
import { Button, buttonVariants } from './components/button'
import { Switch } from './components/switch'

export function icon(name: keyof typeof icons) {
  const node = document.createElement('span')
  node.className = 'timeline-icon'
  node.setAttribute('aria-hidden', 'true')
  node.innerHTML = icons[name]
  return node
}

export function styleStudyButton(node: HTMLButtonElement, variant: 'default' | 'outline' | 'destructive' = 'default') {
  node.dataset.slot = 'button'
  node.classList.add('study-ui-button', ...buttonVariants({ variant }).split(' '))
}

export function mountSound(host: HTMLElement, onChange: (enabled: boolean) => void) {
  const root = createRoot(host)
  return (checked: boolean) => {
    root.render(<label className="study-sound-label">
      <IconMicrophone size={18} aria-hidden="true" />
      <span>Som</span>
      <Switch id="sound" checked={checked} onCheckedChange={onChange} aria-label="Som" />
    </label>)
  }
}

export function mountAccountButton(host: HTMLElement, open: () => void) {
  const root = createRoot(host)
  return (signedIn: boolean) => {
    root.render(<Button type="button" className="study-ui-button" variant="outline" onClick={open}>
      <IconUser aria-hidden="true" data-icon="inline-start" />
      {signedIn ? 'Conta' : 'Entrar'}
    </Button>)
  }
}
