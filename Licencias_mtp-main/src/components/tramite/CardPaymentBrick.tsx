'use client'

import { useState, useCallback, useEffect } from 'react'
import { initMercadoPago, CardPayment } from '@mercadopago/sdk-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { formatSoles } from '@/lib/utils/formatters'
import { LICENCIA_AMOUNT } from '@/lib/utils/stateMachine'
import { CheckCircle, Loader2, AlertTriangle, CreditCard, ChevronLeft } from 'lucide-react'

interface CardPaymentBrickProps {
  applicationId: string
  businessName: string
  onSuccess: (trackingCode: string) => void
  onBack?: () => void
}

export function CardPaymentBrick({
  applicationId,
  businessName,
  onSuccess,
  onBack,
}: CardPaymentBrickProps) {
  const [step, setStep] = useState<'loading' | 'form' | 'processing' | 'done' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)
  const [trackingCode, setTrackingCode] = useState<string | null>(null)
  const [sdkReady, setSdkReady] = useState(false)

  // Inicializar el SDK de Mercado Pago
  useEffect(() => {
    const publicKey = process.env.NEXT_PUBLIC_MP_PUBLIC_KEY
    if (publicKey) {
      initMercadoPago(publicKey, { locale: 'es-PE' })
      setSdkReady(true)
      setStep('form')
    } else {
      setError('La clave pública de Mercado Pago no está configurada.')
      setStep('error')
    }
  }, [])

  const onSubmit = useCallback(
    async (formData: {
      token: string
      issuer_id: string
      payment_method_id: string
      transaction_amount: number
      installments: number
      payer: { email?: string; identification?: { type?: string; number?: string } }
    }) => {
      setStep('processing')
      setError(null)

      try {
        const res = await fetch('/api/mercadopago/process-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            applicationId,
            token: formData.token,
            issuer_id: formData.issuer_id,
            payment_method_id: formData.payment_method_id,
            transaction_amount: formData.transaction_amount,
            installments: formData.installments,
            payer: formData.payer,
          }),
        })

        const data = await res.json()

        if (data.success && data.tracking_code) {
          setTrackingCode(data.tracking_code)
          setStep('done')
          onSuccess(data.tracking_code)
          return
        }

        if (data.success && data.status === 'approved') {
          // Pago aprobado pero sin tracking code aún (trigger puede tardar)
          // Intentar polling
          let attempts = 0
          const poll = async () => {
            attempts++
            const pollRes = await fetch('/api/mercadopago/confirmar-pago', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ applicationId }),
            })
            const pollData = await pollRes.json()
            if (pollData.tracking_code) {
              setTrackingCode(pollData.tracking_code)
              setStep('done')
              onSuccess(pollData.tracking_code)
              return
            }
            if (attempts < 10) {
              setTimeout(poll, 1500)
            }
          }
          setTimeout(poll, 1000)
          return
        }

        // Error o rechazo
        setError(data.message || data.error || 'Error procesando el pago.')
        setStep('error')
      } catch {
        setError('Error de red. Por favor intenta nuevamente.')
        setStep('error')
      }
    },
    [applicationId, onSuccess]
  )

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const onError = useCallback((err: any) => {
    console.error('[CardPayment Brick Error]', err)
    // Don't set error state for minor SDK errors — they're usually validation
  }, [])

  const onReady = useCallback(() => {
    // Brick is rendered and ready
  }, [])

  // ── Estado: Completado ──────────────────────────────────────
  if (step === 'done') {
    return (
      <Card gold className="text-center space-y-4">
        <div className="mx-auto w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
          <CheckCircle size={32} className="text-emerald-400" />
        </div>
        <h3 className="text-lg font-semibold text-white">¡Pago confirmado!</h3>
        <p className="text-sm text-slate-400">
          Pago por {businessName} procesado correctamente.
        </p>
        {trackingCode && (
          <div className="bg-white/5 rounded-lg p-3">
            <p className="text-xs text-slate-400 mb-1">Código de seguimiento</p>
            <p className="text-xl font-bold tracking-widest gradient-text">{trackingCode}</p>
          </div>
        )}
        <p className="text-xs text-slate-500">
          Serás redirigido automáticamente...
        </p>
      </Card>
    )
  }

  // ── Estado: Procesando ──────────────────────────────────────
  if (step === 'processing') {
    return (
      <Card className="text-center space-y-4">
        <Loader2 size={40} className="animate-spin text-amber-400 mx-auto" />
        <h3 className="text-lg font-semibold text-white">Procesando pago...</h3>
        <p className="text-sm text-slate-400">
          Estamos procesando tu pago con Mercado Pago. No cierres esta ventana.
        </p>
      </Card>
    )
  }

  // ── Estado: Error ───────────────────────────────────────────
  if (step === 'error') {
    return (
      <Card className="space-y-4">
        <div className="text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-full bg-red-500/20 border border-red-500/40 flex items-center justify-center">
            <AlertTriangle size={24} className="text-red-400" />
          </div>
          <h3 className="text-lg font-semibold text-red-300">Error en el pago</h3>
          <p className="text-sm text-red-400/80">{error || 'Ocurrió un error inesperado.'}</p>
        </div>
        <div className="flex gap-2 justify-center">
          <Button
            variant="secondary"
            onClick={() => { setStep('form'); setError(null) }}
            icon={<CreditCard size={14} />}
          >
            Reintentar
          </Button>
          {onBack && (
            <Button variant="ghost" onClick={onBack}>
              Volver
            </Button>
          )}
        </div>
      </Card>
    )
  }

  // ── Estado: Cargando SDK ────────────────────────────────────
  if (step === 'loading' || !sdkReady) {
    return (
      <Card className="text-center space-y-4">
        <Loader2 size={32} className="animate-spin text-amber-400 mx-auto" />
        <p className="text-sm text-slate-400">Cargando formulario de pago seguro...</p>
      </Card>
    )
  }

  // ── Estado: Formulario ──────────────────────────────────────
  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
            <CreditCard size={20} className="text-blue-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white">Pagar con tarjeta</h3>
            <p className="text-xs text-slate-400">
              Ingresa los datos de tu tarjeta de crédito o débito
            </p>
          </div>
        </div>

        <div className="bg-white/5 rounded-lg p-3 text-center">
          <p className="text-sm text-slate-400">
            Total a pagar: <strong className="text-white">{formatSoles(LICENCIA_AMOUNT)}</strong>
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Licencia de Funcionamiento — {businessName}
          </p>
        </div>

        {/* Mercado Pago CardPayment Brick */}
        <div
          className="mp-brick-container"
          style={{
            // Override MP Brick's default white background to match dark theme
            // The Brick injects its own styles, but we wrap it for spacing
          }}
        >
          <CardPayment
            initialization={{
              amount: LICENCIA_AMOUNT,
            }}
            customization={{
              paymentMethods: {
                maxInstallments: 1,
                minInstallments: 1,
              },
              visual: {
                style: {
                  theme: 'dark',
                },
                hideFormTitle: true,
                hidePaymentButton: false,
              },
            }}
            onSubmit={onSubmit}
            onReady={onReady}
            onError={onError}
          />
        </div>
      </Card>

      {onBack && (
        <Button
          variant="ghost"
          onClick={onBack}
          icon={<ChevronLeft size={14} />}
        >
          Volver a métodos de pago
        </Button>
      )}
    </div>
  )
}
