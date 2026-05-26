'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react'
import Link from 'next/link'

export default function RecuperarPage() {
  const [email, setEmail]     = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent]       = useState(false)
  const [error, setError]     = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const supabase = createSupabaseBrowserClient()
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/login`,
    })

    if (resetError) {
      setError('Error al enviar el correo. Intenta nuevamente.')
    } else {
      setSent(true)
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen gradient-brand flex items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-6">
        {/* Logo */}
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/20 border border-amber-500/30 text-3xl">
            🏛️
          </div>
          <h1 className="text-2xl font-bold text-white">Recuperar contraseña</h1>
          <p className="text-sm text-slate-400">Municipalidad Provincial de Trujillo</p>
        </div>

        {sent ? (
          <Card className="text-center space-y-4">
            <CheckCircle size={40} className="text-emerald-400 mx-auto" />
            <h2 className="text-lg font-semibold text-white">¡Correo enviado!</h2>
            <p className="text-sm text-slate-400">
              Hemos enviado un enlace de recuperación a <strong className="text-white">{email}</strong>.
              Revisa tu bandeja de entrada (y la carpeta de spam).
            </p>
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-2 text-sm text-amber-400 hover:text-amber-300 transition-colors"
            >
              <ArrowLeft size={14} />
              Volver al inicio de sesión
            </Link>
          </Card>
        ) : (
          <Card>
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-sm text-slate-400">
                Ingresa tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña.
              </p>

              <Input
                id="recover-email"
                label="Correo electrónico"
                type="email"
                autoComplete="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                icon={<Mail size={16} />}
                placeholder="nombre@empresa.com"
                required
              />

              {error && (
                <p className="text-sm text-red-400 text-center">⚠ {error}</p>
              )}

              <Button
                type="submit"
                loading={loading}
                size="lg"
                className="w-full"
                id="btn-recuperar"
              >
                {loading ? 'Enviando...' : 'Enviar enlace de recuperación'}
              </Button>
            </form>
          </Card>
        )}

        <div className="text-center space-y-2">
          <Link
            href="/auth/login"
            className="text-sm text-slate-400 hover:text-slate-300 transition-colors flex items-center gap-1 justify-center"
          >
            <ArrowLeft size={14} />
            Volver al inicio de sesión
          </Link>
          <p className="text-xs text-slate-600">
            ¿No puedes recuperar tu cuenta?{' '}
            <a
              href="mailto:licencias@mpt.gob.pe"
              className="text-amber-400 hover:text-amber-300 underline underline-offset-2"
            >
              Contacta a soporte
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
