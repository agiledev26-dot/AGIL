import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServiceClient } from '@/lib/supabase/server'

/**
 * Procesa un pago con tarjeta recibido desde Checkout Bricks (CardPayment).
 * Recibe el card_token + datos del pagador desde el frontend y crea el pago en MP.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      applicationId,
      token,
      issuer_id,
      payment_method_id,
      transaction_amount,
      installments,
      payer,
    } = body

    if (!applicationId || !token) {
      return NextResponse.json(
        { error: 'applicationId y token son requeridos.' },
        { status: 400 }
      )
    }

    const accessToken = process.env.MP_ACCESS_TOKEN
    if (!accessToken) {
      return NextResponse.json(
        { error: 'MP_ACCESS_TOKEN no configurado.' },
        { status: 500 }
      )
    }

    const supabase = createSupabaseServiceClient()

    // Verificar que la aplicación existe y está en PENDIENTE_PAGO
    const { data: app, error: dbError } = await supabase
      .from('applications')
      .select('id, status, business_name')
      .eq('id', applicationId)
      .single()

    if (dbError || !app) {
      return NextResponse.json(
        { error: 'Solicitud no encontrada.' },
        { status: 404 }
      )
    }

    if (app.status !== 'PENDIENTE_PAGO') {
      return NextResponse.json(
        { error: `La solicitud ya tiene estado: ${app.status}.` },
        { status: 409 }
      )
    }

    // Crear el pago en Mercado Pago con el card token
    const mpRes = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
        'X-Idempotency-Key': `${applicationId}-${Date.now()}`,
      },
      body: JSON.stringify({
        transaction_amount: 0.10, // PRODUCCIÓN: 180.00
        token,
        description: `Licencia de Funcionamiento - ${app.business_name}`,
        installments: installments || 1,
        payment_method_id: payment_method_id || 'visa',
        issuer_id: issuer_id || undefined,
        payer: {
          email: payer?.email || 'contribuyente@mpt.gob.pe',
          identification: payer?.identification || undefined,
        },
        external_reference: applicationId,
      }),
    })

    const payment = await mpRes.json()

    if (!mpRes.ok) {
      console.error('[MP process-payment] Error MP:', JSON.stringify(payment))
      return NextResponse.json(
        {
          error: 'Error al procesar el pago con Mercado Pago.',
          detail: payment?.message || payment?.cause?.[0]?.description || 'Error desconocido',
          mp_status: payment?.status,
        },
        { status: 502 }
      )
    }

    // Actualizar la DB según el resultado
    if (payment.status === 'approved') {
      const { error: updateError } = await supabase
        .from('applications')
        .update({
          status: 'PAGADO',
          mp_payment_id: String(payment.id),
          mp_payment_status: 'approved',
        })
        .eq('id', applicationId)
        .eq('status', 'PENDIENTE_PAGO')

      if (updateError) {
        console.error('[MP process-payment] Error actualizando DB:', updateError)
        throw updateError
      }

      // Recuperar datos actualizados (con tracking_code generado por trigger)
      const { data: updated } = await supabase
        .from('applications')
        .select('id, status, tracking_code, mp_payment_id')
        .eq('id', applicationId)
        .single()

      console.log(`[MP process-payment] ✅ Pago aprobado — ${applicationId} → PAGADO`)

      return NextResponse.json({
        success: true,
        status: 'approved',
        tracking_code: (updated as Record<string, unknown>)?.tracking_code ?? null,
        mp_payment_id: String(payment.id),
      })
    }

    // Pago pendiente
    if (payment.status === 'in_process' || payment.status === 'pending') {
      await supabase
        .from('applications')
        .update({
          mp_payment_id: String(payment.id),
          mp_payment_status: payment.status,
        })
        .eq('id', applicationId)

      return NextResponse.json({
        success: false,
        status: payment.status,
        status_detail: payment.status_detail,
        message: 'El pago está pendiente de aprobación.',
      })
    }

    // Pago rechazado
    await supabase
      .from('applications')
      .update({
        mp_payment_id: String(payment.id),
        mp_payment_status: `${payment.status}:${payment.status_detail}`,
      })
      .eq('id', applicationId)

    const errorMessages: Record<string, string> = {
      cc_rejected_bad_filled_card_number: 'Número de tarjeta incorrecto.',
      cc_rejected_bad_filled_date: 'Fecha de vencimiento incorrecta.',
      cc_rejected_bad_filled_other: 'Datos de tarjeta incorrectos.',
      cc_rejected_bad_filled_security_code: 'Código de seguridad incorrecto.',
      cc_rejected_call_for_authorize: 'Llama a tu banco para autorizar el pago.',
      cc_rejected_card_disabled: 'Tu tarjeta no está habilitada para pagos online.',
      cc_rejected_insufficient_amount: 'Saldo insuficiente.',
      cc_rejected_other_reason: 'Tu tarjeta fue rechazada. Intenta con otra.',
      cc_rejected_max_attempts: 'Demasiados intentos. Intenta con otra tarjeta.',
    }

    return NextResponse.json({
      success: false,
      status: payment.status,
      status_detail: payment.status_detail,
      message: errorMessages[payment.status_detail] || `Pago rechazado: ${payment.status_detail}`,
    })
  } catch (error) {
    console.error('[MP process-payment] Error:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor al procesar el pago.' },
      { status: 500 }
    )
  }
}
