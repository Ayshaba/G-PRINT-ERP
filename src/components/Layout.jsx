import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import { ROLES, allowedModules } from '../lib/roles'
import { Icon } from './UI'

function useInstall() {
  const [evt, setEvt] = useState(null)
  useEffect(() => {
    const h = (e) => { e.preventDefault(); setEvt(e) }
    window.addEventListener('beforeinstallprompt', h)
    return () => window.removeEventListener('beforeinstallprompt', h)
  }, [])
  const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  return { standalone, ios, canPrompt: Boolean(evt), prompt: () => evt?.prompt() }
}

function useTheme() {
  const [dark, setDark] = useState(document.documentElement.classList.contains('dark'))
  const toggle = () => {
    const next = !dark
    document.documentElement.classList.toggle('dark', next)
    try { localStorage.setItem('theme', next ? 'dark' : 'light') } catch (e) { /* ignore */ }
    setDark(next)
  }
  return { dark, toggle }
}

export default function Layout() {
  const theme = useTheme()
  const { profile, role, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  const install = useInstall()
  const mods = allowedModules(role)
  const current = mods.find((m) => (m.path === '/' ? loc.pathname === '/' : loc.pathname.startsWith(m.path)))
  const bottom = mods.slice(0, 4)
  const initials = (profile?.nom || '?').split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase()

  useEffect(() => setOpen(false), [loc.pathname])

  return (
    <div className="min-h-[100dvh] flex">
      {open && <div className="fixed inset-0 z-30 bg-ink/40 lg:hidden" onClick={() => setOpen(false)} />}

      <aside className={`fixed lg:sticky top-0 left-0 z-40 w-64 h-[100dvh] bg-card border-r border-line flex flex-col justify-between shrink-0 transition-transform duration-200 pt-safe ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        <div className="flex flex-col gap-5 p-4 overflow-y-auto">
          <div className="flex items-center justify-between px-2 pt-1">
            <div className="flex items-center gap-2.5">
              <img src="/logo.png" alt="G PRINT" className="h-9 w-auto bg-white rounded px-1.5 py-1" />
            </div>
            <button type="button" className="lg:hidden w-10 h-10 rounded hover:bg-low text-muted" onClick={() => setOpen(false)} aria-label="Fermer le menu"><Icon name="close" /></button>
          </div>
          <nav className="flex flex-col gap-1" aria-label="Navigation principale">
            {mods.map((m) => (
              <div key={m.key}>
                {m.divider && <div className="my-2 border-t border-line" />}
                <NavLink
                  to={m.path}
                  end={m.path === '/'}
                  className={({ isActive }) => `flex items-center gap-2.5 px-3 min-h-[44px] rounded text-sm transition-colors ${isActive ? 'bg-low text-primary font-semibold' : 'text-muted hover:bg-low hover:text-ink font-medium'}`}
                >
                  {({ isActive }) => (<><Icon name={m.icon} fill={isActive} /><span>{m.label}</span></>)}
                </NavLink>
              </div>
            ))}
          </nav>
        </div>
        <div className="p-4 border-t border-line flex flex-col gap-2">
          {!install.standalone && install.canPrompt && (
            <button type="button" onClick={install.prompt} className="flex items-center gap-2 px-3 min-h-[44px] rounded bg-primary text-on-primary text-sm font-semibold">
              <Icon name="install_mobile" size={18} /> Installer l'application
            </button>
          )}
          {!install.standalone && install.ios && (
            <p className="text-xs text-muted px-1">Sur iPhone : Partager <Icon name="ios_share" size={14} /> puis « Sur l'écran d'accueil ».</p>
          )}
          <button type="button" onClick={theme.toggle} className="flex items-center gap-2 px-3 min-h-[44px] rounded text-sm font-medium text-muted hover:bg-low hover:text-ink">
            <Icon name={theme.dark ? 'light_mode' : 'dark_mode'} size={18} /> {theme.dark ? 'Mode clair' : 'Mode sombre'}
          </button>
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded bg-low">
            <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center text-[13px] font-semibold shrink-0">{initials}</div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium truncate">{profile?.nom || profile?.email}</p>
              <p className="text-xs text-muted truncate">{ROLES[role]}</p>
            </div>
            <button type="button" onClick={signOut} aria-label="Se déconnecter" className="w-10 h-10 rounded hover:bg-card text-muted"><Icon name="logout" /></button>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-20 bg-card border-b border-line px-3 flex items-center gap-2 min-h-[56px] pt-safe">
          <button type="button" onClick={() => setOpen(true)} aria-label="Ouvrir le menu" className="w-11 h-11 rounded hover:bg-low"><Icon name="menu" /></button>
          <span className="font-headline font-semibold truncate">{current?.label || 'G PRINT'}</span>
        </header>
        <main className="flex-1 p-4 lg:p-8 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-card border-t border-line grid grid-cols-5 pb-safe" aria-label="Navigation rapide">
          {bottom.map((m) => (
            <NavLink key={m.key} to={m.path} end={m.path === '/'} className={({ isActive }) => `flex flex-col items-center justify-center gap-0.5 min-h-[56px] text-[11px] font-medium ${isActive ? 'text-primary' : 'text-muted'}`}>
              {({ isActive }) => (<><Icon name={m.icon} fill={isActive} /><span>{m.short}</span></>)}
            </NavLink>
          ))}
          <button type="button" onClick={() => setOpen(true)} className="flex flex-col items-center justify-center gap-0.5 min-h-[56px] text-[11px] font-medium text-muted">
            <Icon name="apps" /><span>Plus</span>
          </button>
        </nav>
      </div>
    </div>
  )
}
