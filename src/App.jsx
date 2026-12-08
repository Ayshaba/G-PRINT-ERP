import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/AuthContext'
import { configured } from './lib/supabase'
import { allowedModules, MODULES } from './lib/roles'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Clients from './pages/Clients'
import Devis from './pages/Devis'
import Commandes from './pages/Commandes'
import Production from './pages/Production'
import Caisse from './pages/Caisse'
import Stocks from './pages/Stocks'
import Depenses from './pages/Depenses'
import Documents from './pages/Documents'
import Equipe from './pages/Equipe'

const PAGES = {
  dashboard: Dashboard, clients: Clients, devis: Devis, commandes: Commandes, production: Production,
  caisse: Caisse, stocks: Stocks, depenses: Depenses, documents: Documents, equipe: Equipe
}

function Screen({ children }) {
  return <div className="min-h-[100dvh] flex items-center justify-center p-6 text-center text-muted">{children}</div>
}

export default function App() {
  const { session, profile, role, loading, signOut } = useAuth()

  if (!configured) {
    return (
      <Screen>
        <div className="max-w-md">
          <h1 className="font-headline font-semibold text-xl text-ink mb-2">Configuration manquante</h1>
          <p>Définissez <code>VITE_SUPABASE_URL</code> et <code>VITE_SUPABASE_ANON_KEY</code> (fichier <code>.env</code> en local, Site settings → Environment variables sur Netlify).</p>
        </div>
      </Screen>
    )
  }
  if (loading) return <Screen>Chargement…</Screen>
  if (!session) return <Login />
  if (!profile || !role) {
    return (
      <Screen>
        <div className="max-w-md flex flex-col gap-3 items-center">
          <h1 className="font-headline font-semibold text-xl text-ink">Accès non activé</h1>
          <p>Votre compte n'est pas encore actif. Contactez l'administrateur.</p>
          <button type="button" onClick={signOut} className="px-4 min-h-[44px] rounded border border-line bg-card text-ink font-semibold text-sm">Se déconnecter</button>
        </div>
      </Screen>
    )
  }

  const mods = allowedModules(role)
  const home = mods[0]?.path || '/'
  return (
    <Routes>
      <Route element={<Layout />}>
        {MODULES.map((m) => {
          const Page = PAGES[m.key]
          return (
            <Route
              key={m.key}
              path={m.path}
              element={m.roles.includes(role) ? <Page /> : <Navigate to={home} replace />}
            />
          )
        })}
        <Route path="*" element={<Navigate to={home} replace />} />
      </Route>
    </Routes>
  )
}
