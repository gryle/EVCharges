import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  ApiError,
  deleteVehicle,
  listVehicles,
  saveVehicle,
  type Vehicle,
  type VehicleInput,
} from './api'

const isConflict = (failure: unknown) => failure instanceof ApiError && failure.status === 409

export function Vehicles() {
  const [vehicles, setVehicles] = useState<Vehicle[] | null>(null)
  const [editing, setEditing] = useState<Vehicle | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(
    () =>
      listVehicles().then(setVehicles, () => setError('Não foi possível carregar os veículos.')),
    [],
  )

  useEffect(() => {
    void load()
  }, [load])

  async function save(vehicle: VehicleInput) {
    setError('')
    try {
      await saveVehicle(vehicle, editing?.id)
    } catch (failure) {
      setError(
        isConflict(failure)
          ? 'Já existe um veículo com esta matrícula.'
          : 'Não foi possível guardar o veículo.',
      )
      return false
    }
    setEditing(null)
    await load()
    return true
  }

  async function remove(vehicle: Vehicle) {
    if (!window.confirm(`Apagar o veículo ${vehicle.plate}?`)) return
    setError('')
    try {
      await deleteVehicle(vehicle.id)
    } catch (failure) {
      setError(
        isConflict(failure)
          ? 'Este veículo tem carregamentos registados, por isso não pode ser apagado.'
          : 'Não foi possível apagar o veículo.',
      )
      return
    }
    if (editing?.id === vehicle.id) setEditing(null)
    await load()
  }

  return (
    <main>
      <h1>Veículos</h1>
      <VehicleForm
        key={editing?.id ?? 'new'}
        editing={editing}
        onSave={save}
        onCancel={() => setEditing(null)}
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {vehicles?.length === 0 && <p className="empty">Ainda não há veículos registados.</p>}
      <ul className="charges">
        {vehicles?.map((vehicle) => (
          <li key={vehicle.id} className="card">
            <div className="details">
              <strong>
                {vehicle.brand} {vehicle.model}
              </strong>
              <span>{vehicle.plate}</span>
            </div>
            <div className="actions">
              <button
                onClick={() => {
                  setEditing(vehicle)
                  window.scrollTo({ top: 0 })
                }}
              >
                Editar
              </button>
              <button onClick={() => remove(vehicle)}>Apagar</button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}

const NEW: VehicleInput = { brand: '', model: '', plate: '' }

interface FormProps {
  editing: Vehicle | null
  onSave: (vehicle: VehicleInput) => Promise<boolean>
  onCancel: () => void
}

function VehicleForm({ editing, onSave, onCancel }: FormProps) {
  const [values, setValues] = useState<VehicleInput>(
    editing ? { brand: editing.brand, model: editing.model, plate: editing.plate } : NEW,
  )
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    const saved = await onSave(values)
    setSaving(false)
    if (saved) setValues(NEW)
  }

  const field = (name: keyof VehicleInput, label: string, maxLength: number) => (
    <label>
      {label}
      <input
        required
        pattern=".*\S.*"
        maxLength={maxLength}
        value={values[name]}
        onChange={(event) => setValues({ ...values, [name]: event.target.value })}
      />
    </label>
  )

  return (
    <form className="card" onSubmit={submit}>
      <h2>{editing ? 'Editar veículo' : 'Novo veículo'}</h2>
      <div className="fields">
        {field('brand', 'Marca', 100)}
        {field('model', 'Modelo', 100)}
        {field('plate', 'Matrícula', 20)}
      </div>
      <div className="actions">
        <button className="primary" disabled={saving}>
          {editing ? 'Guardar alterações' : 'Adicionar'}
        </button>
        {editing && (
          <button type="button" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  )
}
