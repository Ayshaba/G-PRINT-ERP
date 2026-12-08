import { useEffect } from 'react'
import { Icon } from './UI'

export default function Modal({ title, onClose, children, wide = false, footer }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-ink/40 no-print" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`bg-card w-full ${wide ? 'md:max-w-3xl' : 'md:max-w-lg'} max-h-[92dvh] flex flex-col rounded-t-lg md:rounded-lg shadow-xl`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-line shrink-0">
          <h2 className="font-headline font-semibold text-lg">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="w-10 h-10 -mr-2 rounded hover:bg-low text-muted">
            <Icon name="close" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
        {footer && <div className="px-5 py-4 border-t border-line flex flex-wrap justify-end gap-2 pb-safe shrink-0">{footer}</div>}
      </div>
    </div>
  )
}
