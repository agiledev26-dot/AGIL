import { Document, Page, View, Text, StyleSheet, Font } from '@react-pdf/renderer'

Font.register({
  family: 'Helvetica',
  fonts: [
    { src: 'Helvetica', fontWeight: 'normal' },
    { src: 'Helvetica-Bold', fontWeight: 'bold' },
  ],
})

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'Helvetica',
    fontSize: 9,
    color: '#1a1a2e',
  },
  borderBox: {
    border: '2px solid #1a3a6e',
    padding: 24,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 2,
    borderBottomColor: '#1a3a6e',
    paddingBottom: 12,
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'column',
  },
  headerRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  titleMain: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a3a6e',
    marginBottom: 2,
  },
  subtitleMain: {
    fontSize: 8,
    color: '#666',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  rucLabel: {
    fontSize: 8,
    color: '#666',
  },
  rucValue: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#1a1a2e',
  },
  receiptType: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1a3a6e',
    textAlign: 'center',
    marginBottom: 4,
  },
  receiptSubtype: {
    fontSize: 8,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  infoLabel: {
    width: 100,
    fontSize: 8,
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoValue: {
    flex: 1,
    fontSize: 9,
    fontWeight: 'bold',
    color: '#1a1a2e',
  },
  sectionDivider: {
    borderTopWidth: 1,
    borderTopColor: '#ccc',
    marginVertical: 12,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#1a3a6e',
    padding: 6,
    marginTop: 8,
  },
  tableHeaderCell: {
    fontSize: 7,
    fontWeight: 'bold',
    color: '#fff',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  tableCell: {
    fontSize: 8,
    color: '#1a1a2e',
  },
  colDesc: { width: '40%' },
  colQty: { width: '15%', textAlign: 'center' },
  colUnit: { width: '22%', textAlign: 'right' },
  colTotal: { width: '23%', textAlign: 'right' },
  totalsSection: {
    marginTop: 12,
    alignItems: 'flex-end',
  },
  totalRow: {
    flexDirection: 'row',
    width: '50%',
    paddingVertical: 2,
  },
  totalLabel: {
    width: '50%',
    fontSize: 9,
    color: '#666',
    textAlign: 'right',
    paddingRight: 8,
  },
  totalValue: {
    width: '50%',
    fontSize: 9,
    fontWeight: 'bold',
    color: '#1a1a2e',
    textAlign: 'right',
  },
  totalFinalLabel: {
    width: '50%',
    fontSize: 11,
    fontWeight: 'bold',
    color: '#1a1a2e',
    textAlign: 'right',
    paddingRight: 8,
  },
  totalFinalValue: {
    width: '50%',
    fontSize: 11,
    fontWeight: 'bold',
    color: '#1a3a6e',
    textAlign: 'right',
  },
  footer: {
    marginTop: 24,
    borderTopWidth: 1,
    borderTopColor: '#ccc',
    paddingTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  footerLeft: {
    flex: 1,
  },
  footerRight: {
    width: 120,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 6,
    color: '#999',
    marginBottom: 2,
  },
  qrPlaceholder: {
    width: 60,
    height: 60,
    borderWidth: 1,
    borderColor: '#ccc',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  qrText: {
    fontSize: 5,
    color: '#999',
    textAlign: 'center',
  },
  signatureLine: {
    borderTopWidth: 1,
    borderTopColor: '#333',
    width: 160,
    paddingTop: 4,
    marginTop: 20,
    alignItems: 'center',
  },
  signatureText: {
    fontSize: 7,
    color: '#666',
    textAlign: 'center',
  },
  watermark: {
    position: 'absolute',
    top: '35%',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 48,
    color: '#f0f0f0',
    transform: 'rotate(-30)',
    fontFamily: 'Helvetica',
    fontWeight: 'bold',
  },
})

interface BoletaElectronicaProps {
  numeroBoleta: string
  fechaEmision: string
  rucEmpresa: string
  razonSocial: string
  direccion: string
  trackingCode: string
  verifyUrl: string
  montoTotal: number
}

function formatCurrency(amount: number): string {
  return `S/ ${amount.toFixed(2)}`
}

export function BoletaElectronica({
  numeroBoleta,
  fechaEmision,
  rucEmpresa,
  razonSocial,
  direccion,
  trackingCode,
  verifyUrl,
  montoTotal,
}: BoletaElectronicaProps) {
  const base = montoTotal / 1.18
  const igv = montoTotal - base

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.borderBox}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <Text style={styles.titleMain}>MUNICIPALIDAD PROVINCIAL DE TRUJILLO</Text>
              <Text style={styles.subtitleMain}>Gerencia de Desarrollo Económico Local</Text>
            </View>
            <View style={styles.headerRight}>
              <Text style={styles.rucLabel}>R.U.C.</Text>
              <Text style={styles.rucValue}>20170012345</Text>
            </View>
          </View>

          {/* Receipt Type */}
          <Text style={styles.receiptType}>BOLETA DE VENTA ELECTRÓNICA</Text>
          <Text style={styles.receiptSubtype}>DERECHO DE TRÁMITE — LICENCIA DE FUNCIONAMIENTO</Text>

          {/* Number */}
          <View style={{ alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#c8a84b', letterSpacing: 3 }}>
              {numeroBoleta}
            </Text>
          </View>

          {/* Client Data */}
          <View style={styles.sectionDivider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Fecha de Emisión</Text>
            <Text style={styles.infoValue}>{fechaEmision}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>R.U.C.</Text>
            <Text style={styles.infoValue}>{rucEmpresa}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Razón Social</Text>
            <Text style={styles.infoValue}>{razonSocial}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Dirección</Text>
            <Text style={styles.infoValue}>{direccion}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Código Seguimiento</Text>
            <Text style={styles.infoValue}>{trackingCode}</Text>
          </View>

          {/* Table */}
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCell, styles.colDesc]}>Descripción</Text>
            <Text style={[styles.tableHeaderCell, styles.colQty]}>Cant.</Text>
            <Text style={[styles.tableHeaderCell, styles.colUnit]}>P. Unitario</Text>
            <Text style={[styles.tableHeaderCell, styles.colTotal]}>Importe</Text>
          </View>

          <View style={styles.tableRow}>
            <Text style={[styles.tableCell, styles.colDesc]}>
              Derecho de Trámite de Licencia de Funcionamiento Municipal
            </Text>
            <Text style={[styles.tableCell, styles.colQty]}>1.00</Text>
            <Text style={[styles.tableCell, styles.colUnit]}>{formatCurrency(base)}</Text>
            <Text style={[styles.tableCell, styles.colTotal]}>{formatCurrency(base)}</Text>
          </View>

          {/* Totals */}
          <View style={styles.totalsSection}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Op. Gravada</Text>
              <Text style={styles.totalValue}>{formatCurrency(base)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>I.G.V. (18%)</Text>
              <Text style={styles.totalValue}>{formatCurrency(igv)}</Text>
            </View>
            <View style={[styles.totalRow, { borderTopWidth: 1, borderTopColor: '#ccc', paddingTop: 4 }]}>
              <Text style={styles.totalFinalLabel}>Total</Text>
              <Text style={styles.totalFinalValue}>{formatCurrency(montoTotal)}</Text>
            </View>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <View style={styles.footerLeft}>
              <Text style={styles.footerText}>Municipalidad Provincial de Trujillo</Text>
              <Text style={styles.footerText}>Jr. Independencia 123 - Trujillo - La Libertad</Text>
              <Text style={styles.footerText}>RUC: 20170012345</Text>
              <Text style={styles.footerText}>licencias@mpt.gob.pe</Text>
              <View style={styles.signatureLine}>
                <Text style={styles.signatureText}>Gerente de Desarrollo Económico Local</Text>
                <Text style={[styles.signatureText, { fontSize: 6, marginTop: 2 }]}>
                  Municipalidad Provincial de Trujillo
                </Text>
              </View>
            </View>
            <View style={styles.footerRight}>
              <View style={styles.qrPlaceholder}>
                <Text style={styles.qrText}>QR</Text>
                <Text style={[styles.qrText, { fontSize: 4, marginTop: 2 }]}>Verificar</Text>
              </View>
              <Text style={{ fontSize: 5, color: '#999', textAlign: 'center', marginTop: 4 }}>
                {verifyUrl}
              </Text>
              <Text style={{ fontSize: 5, color: '#999', marginTop: 2 }}>
                Código: {trackingCode}
              </Text>
            </View>
          </View>

          <Text style={{ fontSize: 5, color: '#ccc', textAlign: 'center', marginTop: 16 }}>
            Este documento es una boleta de venta electrónica generada automáticamente por el Sistema de
            Licencias Municipales de la Municipalidad Provincial de Trujillo. Verifique su autenticidad en
            {verifyUrl}
          </Text>
        </View>
      </Page>
    </Document>
  )
}
