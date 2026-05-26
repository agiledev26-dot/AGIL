import { NextRequest, NextResponse } from 'next/server'
import { renderToStream } from '@react-pdf/renderer'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { BoletaElectronica } from '@/components/recibo/BoletaElectronica'
import { formatDate } from '@/lib/utils/formatters'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ applicationId: string }> }
) {
  try {
    const { applicationId } = await params

    const supabase = createSupabaseServiceClient()
    const { data: app, error } = await supabase
      .from('applications')
      .select('*')
      .eq('id', applicationId)
      .single()

    if (error || !app) {
      return NextResponse.json(
        { error: 'Solicitud no encontrada.' },
        { status: 404 }
      )
    }

    if (app.status !== 'PAGADO' && app.status !== 'APROBADO') {
      return NextResponse.json(
        { error: 'El pago aún no ha sido confirmado.' },
        { status: 400 }
      )
    }

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'
    const trackingCode = app.tracking_code ?? 'PENDIENTE'
    const verifyUrl = `${baseUrl}/verificar/${trackingCode}`

    const boletaNumero = `B${trackingCode.replace('TRU-', '')}`

    const pdfStream = await renderToStream(
      <BoletaElectronica
        numeroBoleta={boletaNumero}
        fechaEmision={formatDate(app.paid_at ?? app.updated_at)}
        rucEmpresa={app.ruc}
        razonSocial={app.business_name}
        direccion={app.fiscal_address}
        trackingCode={trackingCode}
        verifyUrl={verifyUrl}
        montoTotal={Number(app.payment_amount ?? 180.00)}
      />
    )

    const chunks: Uint8Array[] = []
    for await (const chunk of pdfStream as unknown as AsyncIterable<Uint8Array>) {
      chunks.push(chunk)
    }
    const pdfBuffer = Buffer.concat(chunks)

    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="boleta-${trackingCode}.pdf"`,
        'Cache-Control': 'private, no-cache',
      },
    })
  } catch (error) {
    console.error('[Recibo PDF] Error generando recibo:', error)
    return NextResponse.json(
      { error: 'Error al generar el recibo.' },
      { status: 500 }
    )
  }
}
