import { flushSync } from 'react-dom'
import { Progress as ProgressPrimitive } from '@base-ui/react/progress'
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

export function mountCardAccess(host: HTMLElement, onChange: (enabled: boolean) => void) {
  const root = createRoot(host)
  return (checked: boolean, disabled: boolean) => {
    root.render(<label className="study-sound-label">
      <span>Liberar todos os cartões</span>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} aria-label="Liberar todos os cartões" />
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

export function mountStudyProgress(host: HTMLElement) {
  const root = createRoot(host)
  return (answered: number, total: number) => {
    root.render(<ProgressPrimitive.Root
      data-slot="progress"
      className="study-progress"
      value={answered}
      max={total}
      aria-label="Progresso da lição"
      getAriaValueText={() => `${answered} de ${total} respondidas`}
    >
      <ProgressPrimitive.Track data-slot="progress-track" className="study-progress-track">
        <ProgressPrimitive.Indicator data-slot="progress-indicator" className="study-progress-indicator" />
      </ProgressPrimitive.Track>
      <span aria-hidden="true" className="study-progress-count">{answered}/{total}</span>
    </ProgressPrimitive.Root>)
  }
}

export function mountStudyChoices(
  host: HTMLElement,
  options: string[],
  multiple: boolean,
  onSelect: (index: number, control: HTMLButtonElement) => void,
) {
  const root = createRoot(host)
  flushSync(() => root.render(options.map((option, index) => (
    <Button
      key={index}
      type="button"
      variant="outline"
      className="study-ui-button study-choice"
      data-option={index}
      aria-pressed={multiple ? false : undefined}
      onClick={event => onSelect(index, event.currentTarget)}
    >
      <span className="study-choice-key" aria-hidden="true">{String.fromCharCode(65 + index)}</span>
      <span>{option}</span>
    </Button>
  ))))
  return () => root.unmount()
}
