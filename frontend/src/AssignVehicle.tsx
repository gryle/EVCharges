import { useState, type FormEvent } from 'react'
import { assignVehicle, type Vehicle } from './api'
import { useI18n, type ErrorKey } from './i18n'
import { defaultVehicle, VehicleSelect } from './VehicleSelect'

interface Props {
  count: number // charges without a vehicle
  vehicles: Vehicle[]
  onAssigned: () => void
}

/** For the charges registered before there were vehicles. */
export function AssignVehicle({ count, vehicles, onAssigned }: Props) {
  const { t } = useI18n()
  const [vehicle, setVehicle] = useState(defaultVehicle(vehicles))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ErrorKey | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await assignVehicle(Number(vehicle))
      onAssigned()
    } catch {
      setError('assignVehicle')
    }
    setBusy(false)
  }

  return (
    <form className="card assign" onSubmit={submit}>
      <h2>{t.assign.title(count)}</h2>
      <VehicleSelect
        label={t.assign.vehicle}
        vehicles={vehicles}
        value={vehicle}
        required
        onChange={setVehicle}
      />
      {error && (
        <p className="error" role="alert">
          {t.errors[error]}
        </p>
      )}
      <div className="actions">
        <button className="primary" disabled={busy}>
          {t.assign.submit}
        </button>
      </div>
      <p className="hint">{t.assign.hint}</p>
    </form>
  )
}
