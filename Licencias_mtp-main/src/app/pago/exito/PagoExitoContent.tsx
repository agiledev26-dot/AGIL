'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { CheckCircle, Loader2, Copy, ExternalLink, Mail, Lock, UserPlus, FileText } from 'lucide-react'
import { type Application } from '@/types/database.types'

export default function PagoExitoContent() {
  const searchParams                          = useSearchParams()
  const router                                = useRouter()
  const [application, setApplication]        = useState<Application | null>(null)
  const [loading, setLoading]                = useState(true)
  const [copied, setCopied]                  = useState(false)

  // ── Registro post-pago ──────────────────────────────────────
  const [showRegister, setShowRegister] = useState(false)
  const [regEmail, setRegEmail]         = useState('')
  const [regPassword, setRegPassword]   = useState('')
  const [regLoading, setRegLoading]     = useState(false)
  const [regDone, setRegDone]           = useState(false)
  const [regError, setRegError]         = useState<string | null>(null)

  useEffect(() => {
    const appId = sessionStorage.getItem('mpt_application_id')
    const trackingCodeParam = searchParams.get('tracking_code')

    if (!appId && !trackingCodeParam) { router.replace('/tramite'); return }

    // Leer parámetros que Mercado Pago pasa en la redirect URL
    const paymentId = searchParams.get('payment_id') || searchParams.get('collection_id')

    const confirmPayment = async () => {
      // Si vinimos con tracking_code directo (desde Bricks), buscar la app
      if (trackingCodeParam) {
        const supabase = createSupabaseBrowserClient()
        const { data: app } = await supabase
          .from('applications')
          .select('*')
          .eq('tracking_code', trackingCodeParam)
          .single()

        if (app) {
          setApplication(app as Application)
          setLoading(false)
          setShowRegister(true)
          sessionStorage.removeItem('mpt_application_id')
          sessionStorage.removeItem('mpt_sunat_data')
          sessionStorage.removeItem('mpt_doc_url')
          return
        }
      }

      const currentAppId = appId || ''
      if (!currentAppId) { setLoading(false); return }

      if (paymentId) {
        // Llamar al backend para verificar el pago contra MP y actualizar DB
        const res = await fetch('/api/mercadopago/confirmar-pago', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ applicationId: currentAppId, paymentId }),
        })
        const data = await res.json()
        if (data.confirmed && data.tracking_code) {
          const supabase = createSupabaseBrowserClient()
          const { data: app } = await supabase
            .from('applications')
            .select('*')
            .eq('id', currentAppId)
            .single()
          setApplication(app as Application | null)
          setLoading(false)
          setShowRegister(true)
          sessionStorage.removeItem('mpt_application_id')
          sessionStorage.removeItem('mpt_sunat_data')
          sessionStorage.removeItem('mpt_doc_url')
          return
        }
      }

      // Polling por si el webhook ya actualizó
      let attempts = 0
      const MAX_ATTEMPTS = 15

      const poll = async () => {
        attempts++
        const supabase = createSupabaseBrowserClient()
        const { data } = await supabase
          .from('applications')
          .select('*')
          .eq('id', currentAppId)
          .single()

        const app = data as Application | null

        if (app?.status === 'PAGADO' || app?.tracking_code) {
          setApplication(app)
          setLoading(false)
          setShowRegister(true)
          sessionStorage.removeItem('mpt_application_id')
          sessionStorage.removeItem('mpt_sunat_data')
          sessionStorage.removeItem('mpt_doc_url')
        } else if (attempts < MAX_ATTEMPTS) {
          setTimeout(poll, 2000)
        } else {
          // Timeout: intentar confirmación forzada
          if (!paymentId) {
            const res = await fetch('/api/mercadopago/confirmar-pago', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ applicationId: currentAppId }),
            })
            const data = await res.json()
            if (data.confirmed && data.tracking_code) {
              const supabase = createSupabaseBrowserClient()
              const { data: app } = await supabase
                .from('applications')
                .select('*')
                .eq('id', currentAppId)
                .single()
              setApplication(app as Application | null)
              setShowRegister(true)
            } else {
              setApplication(null)
            }
          } else {
            setApplication(null)
          }
          setLoading(false)
        }
      }

      setTimeout(poll, 2000)
    }

    confirmPayment()
  }, [router, searchParams])

  const copyCode = () => {
    if (application?.tracking_code) {
      navigator.clipboard.writeText(application.tracking_code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  // ── Registro de cuenta ──────────────────────────────────────
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setRegLoading(true)
    setRegError(null)

    try {
      const supabase = createSupabaseBrowserClient()

      // 1. Crear usuario en Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: regEmail,
        password: regPassword,
        options: {
          data: {
            role: 'contribuyente',
          },
        },
      })

      if (authError) {
        if (authError.message.includes('already registered')) {
          setRegError('Este correo ya está registrado. Intenta iniciar sesión.')
        } else {
          setRegError(authError.message)
        }
        return
      }

      // 2. Asociar la solicitud al usuario recién creado
      if (authData.user && application) {
        const { error: updateError } = await supabase
          .from('applications')
          .update({ user_id: authData.user.id })
          .eq('id', application.id)

        if (updateError) {
          console.error('Error vinculando solicitud:', updateError)
          // No bloqueamos — el admin puede vincular manualmente
        }

        // 3. Actualizar el profile con el RUC
        await supabase
          .from('profiles')
          .update({
            ruc: application.ruc,
            full_name: application.business_name,
          })
          .eq('id', authData.user.id)
      }

      setRegDone(true)
    } catch {
      setRegError('Error al registrar la cuenta. Intenta nuevamente.')
    } finally {
      setRegLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen gradient-brand flex items-center justify-center">
        <Card className="max-w-md w-full mx-4 text-center space-y-4">
          <Loader2 size={40} className="animate-spin text-amber-400 mx-auto" />
          <h2 className="text-lg font-semibold text-white">Confirmando tu pago...</h2>
          <p className="text-sm text-slate-400">
            Estamos esperando la confirmación de Mercado Pago. Esto puede tardar unos segundos.
          </p>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen gradient-brand flex items-center justify-center px-4 py-12">
      <div className="max-w-lg w-full space-y-6">
        {/* Éxito */}
        <div className="text-center space-y-3">
          <div className="animate-float">
            <div className="mx-auto w-20 h-20 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center animate-glow">
              <CheckCircle size={40} className="text-emerald-400" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white">¡Pago exitoso!</h1>
          <p className="text-slate-400">
            Tu solicitud de licencia ha sido registrada y está siendo procesada.
          </p>
        </div>

        {/* Código de seguimiento */}
        {application?.tracking_code && (
          <Card gold className="text-center space-y-3">
            <p className="text-sm text-slate-400">Tu código de seguimiento</p>
            <div className="text-3xl font-bold tracking-widest gradient-text">
              {application.tracking_code}
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={copyCode}
              icon={<Copy size={14} />}
              id="btn-copiar-codigo"
            >
              {copied ? '¡Copiado!' : 'Copiar código'}
            </Button>
            <p className="text-xs text-slate-500">
              Guarda este código. Con él podrás consultar el estado de tu licencia.
            </p>
          </Card>
        )}

        {/* Info de negocio */}
        {application && (
          <Card>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Negocio</span>
                <span className="text-white font-medium">{application.business_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">RUC</span>
                <span className="text-white">{application.ruc}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Estado</span>
                <span className="text-blue-400 font-medium">Pago confirmado — en cola de inspección</span>
              </div>
            </div>
          </Card>
        )}

        {/* ── Descargar Boleta de Venta ──────────────────────── */}
        {application && (
          <Card>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
                <FileText size={20} className="text-blue-400" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-white">Boleta de Venta Electrónica</h3>
                <p className="text-xs text-slate-400">Descarga tu comprobante de pago</p>
              </div>
              <a
                href={`/api/recibo/${application.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500/20 border border-amber-500/30 text-amber-400 hover:bg-amber-500/30 transition-colors text-sm font-medium"
              >
                <FileText size={16} />
                Descargar PDF
              </a>
            </div>
          </Card>
        )}

        {/* ── Registro post-pago ───────────────────────────────── */}
        {showRegister && !regDone && (
          <Card className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
                <UserPlus size={20} className="text-amber-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Crea tu cuenta</h3>
                <p className="text-xs text-slate-400">
                  Para dar seguimiento a tu trámite y descargar tu licencia
                </p>
              </div>
            </div>

            <form onSubmit={handleRegister} className="space-y-3">
              <Input
                id="reg-email"
                label="Correo electrónico"
                type="email"
                autoComplete="email"
                value={regEmail}
                onChange={e => setRegEmail(e.target.value)}
                icon={<Mail size={14} />}
                placeholder="tu@empresa.com"
                required
              />
              <Input
                id="reg-password"
                label="Crea una contraseña"
                type="password"
                autoComplete="new-password"
                value={regPassword}
                onChange={e => setRegPassword(e.target.value)}
                icon={<Lock size={14} />}
                placeholder="Mínimo 6 caracteres"
                hint="Esta contraseña te servirá para ingresar al sistema y ver tu trámite."
                required
              />

              {regError && (
                <p className="text-sm text-red-400">⚠ {regError}</p>
              )}

              <Button
                type="submit"
                loading={regLoading}
                size="lg"
                className="w-full"
                id="btn-registrar-cuenta"
              >
                {regLoading ? 'Creando cuenta...' : 'Crear cuenta y continuar'}
              </Button>
            </form>

            <p className="text-xs text-slate-500 text-center">
              Si pierdes el acceso a tu correo, contacta a soporte: <br />
              <a
                href="mailto:licencias@mpt.gob.pe"
                className="text-amber-400 hover:text-amber-300 underline underline-offset-2"
              >
                licencias@mpt.gob.pe
              </a>
            </p>
          </Card>
        )}

        {/* Registro exitoso */}
        {regDone && (
          <Card className="border-emerald-500/30 bg-emerald-500/10 text-center space-y-3">
            <CheckCircle size={28} className="text-emerald-400 mx-auto" />
            <h3 className="font-semibold text-emerald-300">¡Cuenta creada exitosamente!</h3>
            <p className="text-sm text-slate-400">
              Ahora puedes ingresar con tu correo y contraseña para dar seguimiento a tu trámite.
            </p>
          </Card>
        )}

        {/* Próximos pasos */}
        <Card>
          <h3 className="text-sm font-semibold text-slate-300 mb-3">¿Qué sigue?</h3>
          <ol className="space-y-2 text-sm text-slate-400">
            <li className="flex gap-2"><span className="text-amber-400 font-bold">1.</span> Un inspector municipal será asignado a tu solicitud.</li>
            <li className="flex gap-2"><span className="text-amber-400 font-bold">2.</span> Recibirás la fecha de la visita de inspección al local.</li>
            <li className="flex gap-2"><span className="text-amber-400 font-bold">3.</span> Si todo está en orden, se emite tu licencia digital con QR.</li>
          </ol>
        </Card>

        <div className="flex gap-3">
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => router.push(`/verificar/${application?.tracking_code}`)}
            icon={<ExternalLink size={16} />}
            id="btn-ver-estado"
          >
            Ver estado público
          </Button>
          <Button
            className="flex-1"
            onClick={() => router.push('/auth/login')}
            id="btn-ingresar-dashboard"
          >
            Ingresar a mi panel
          </Button>
        </div>
      </div>
    </div>
  )
}
