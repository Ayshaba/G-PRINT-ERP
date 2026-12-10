import { useState } from 'react'
import { useAuth } from '../lib/AuthContext'
import { Button, ErrorBox, Field, Icon, Input } from '../components/UI'

export default function Login() {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setErr('')
    const { error } = await signIn(email.trim(), password)
    if (error) setErr('Email ou mot de passe incorrect.')
    setBusy(false)
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-4 pt-safe pb-safe">
      <div className="w-full max-w-sm bg-card border border-line rounded-md p-6 flex flex-col gap-5">
        <div className="flex flex-col items-center gap-3 text-center">
          <img src="/logo.png" alt="G PRINT" className="h-14 w-auto bg-white rounded-md px-2 py-1" />
          <div>
            <h1 className="font-headline font-semibold text-xl">Connexion à votre espace</h1>
            <p className="text-[13px] text-muted mt-1">Pilotage atelier, devis, caisse et stocks en FCFA</p>
          </div>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field label="Adresse email professionnelle">
            <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Mot de passe">
            <div className="relative">
              <Input type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="pr-12" />
              <button type="button" onClick={() => setShow(!show)} aria-label="Afficher le mot de passe" className="absolute right-1 top-0 w-11 h-11 text-muted"><Icon name={show ? 'visibility_off' : 'visibility'} /></button>
            </div>
          </Field>
          <ErrorBox>{err}</ErrorBox>
          <Button type="submit" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter à G PRINT'}</Button>
        </form>
        <p className="text-xs text-center text-outline">Besoin d'un accès ? Contactez l'administrateur.</p>
      </div>
    </div>
  )
}
