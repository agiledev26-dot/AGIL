'use client'

import { useState } from 'react'

interface AsignarInspectorButtonProps {
  applicationId: string
  inspectors: { id: string; full_name: string | null; email: string }[]
}

export function AsignarInspectorButton({
  applicationId,
  inspectors,
}: AsignarInspectorButtonProps) {
  const [open, setOpen] = useState(false)
  const [inspectorId, setInspectorId] = useState('')
  const [date, setDate] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async () => {
    if (!inspectorId || !date) return
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/inspecciones/asignar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId,
          inspectorId,
          scheduledDate: date,
          attemptNumber: 1,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Error al asignar.')
        return
      }

      setDone(true)
      setTimeout(() => window.location.reload(), 1500)
    } catch {
      setError('Error de red.')
    } finally {
      setLoading(false)
    }
  }

  if (done) return <span className="text-xs text-emerald-400">✓ Asignado</span>

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-xs text-violet-400 cursor-pointer hover:text-violet-300 underline underline-offset-2"
      >
        + Asignar inspector
      </button>
    )
  }

  return (
    <div className="flex flex-col gap-2 bg-white/5 rounded-lg p-3 border border-white/10 min-w-[220px]">
      <select
        value={inspectorId}
        onChange={e => setInspectorId(e.target.value)}
        className="text-xs bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-white"
      >
        <option value="">Seleccionar inspector</option>
        {inspectors.map(i => (
          <option key={i.id} value={i.id}>
            {i.full_name ?? i.email}
          </option>
        ))}
      </select>
      <input
        type="date"
        value={date}
        onChange={e => setDate(e.target.value)}
        min={new Date().toISOString().split('T')[0]}
        className="text-xs bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-white"
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
      <div className="flex gap-1">
        <button
          onClick={handleSubmit}
          disabled={!inspectorId || !date || loading}
          className="text-xs bg-violet-500/20 border border-violet-500/30 text-violet-400 px-3 py-1 rounded-lg hover:bg-violet-500/30 disabled:opacity-50 flex-1"
        >
          {loading ? '...' : 'Asignar'}
        </button>
        <button
          onClick={() => setOpen(false)}
          className="text-xs text-slate-500 hover:text-slate-400 px-2"
        >
          ✕
        </button>
      </div>
    </div>
  )
}
