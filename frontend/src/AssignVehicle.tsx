import { useState, type FormEvent } from 'react'
import { assignVehicle, type Vehicle } from './api'
import { defaultVehicle, VehicleSelect } from './VehicleSelect'

interface Props {
  count: number // charges without a vehicle
  vehicles: Vehicle[]
  onAssigned: () => void
}

/** For the charges registered before there were vehicles. */
export function AssignVehicle({ count, vehicles, onAssigned }: Props) {
  const [vehicle, setVehicle] = useState(defaultVehicle(vehicles))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await assignVehicle(Number(vehicle))
      onAssigned()
    } catch {
      setError('Não foi possível associar o veículo.')
    }
    setBusy(false)
  }

  return (
    <form className="card assign" onSubmit={submit}>
      <h2>
        {count === 1
          ? '1 carregamento sem veículo'
          : `${count.toLocaleString('pt-PT')} carregamentos sem veículo`}
      </h2>
      <VehicleSelect
        label="Veículo a associar"
        vehicles={vehicles}
        value={vehicle}
        required
        onChange={setVehicle}
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button className="primary" disabled={busy}>
          Associar a todos
        </button>
      </div>
      <p className="hint">Se foram de veículos diferentes, edita antes cada carregamento.</p>
    </form>
  )
}
