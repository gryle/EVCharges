import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  ApiError,
  deleteVehicle,
  listVehicles,
  saveVehicle,
  type Vehicle,
  type VehicleInput,
} from './api'
import { useI18n, type ErrorKey } from './i18n'

const isConflict = (failure: unknown) => failure instanceof ApiError && failure.status === 409

export function Vehicles() {
  const { t } = useI18n()
  const [vehicles, setVehicles] = useState<Vehicle[] | null>(null)
  const [editing, setEditing] = useState<Vehicle | null>(null)
  const [error, setError] = useState<ErrorKey | null>(null)

  const load = useCallback(
    () => listVehicles().then(setVehicles, () => setError('loadVehicles')),
    [],
  )

  useEffect(() => {
    void load()
  }, [load])

  async function save(vehicle: VehicleInput) {
    setError(null)
    try {
      await saveVehicle(vehicle, editing?.id)
    } catch (failure) {
      setError(isConflict(failure) ? 'plateTaken' : 'saveVehicle')
      return false
    }
    setEditing(null)
    await load()
    return true
  }

  async function remove(vehicle: Vehicle) {
    if (!window.confirm(t.vehicles.confirmRemove(vehicle.plate))) return
    setError(null)
    try {
      await deleteVehicle(vehicle.id)
    } catch (failure) {
      setError(isConflict(failure) ? 'vehicleInUse' : 'removeVehicle')
      return
    }
    if (editing?.id === vehicle.id) setEditing(null)
    await load()
  }

  return (
    <main>
      <h1>{t.pages.vehicles}</h1>
      <VehicleForm
        key={editing?.id ?? 'new'}
        editing={editing}
        onSave={save}
        onCancel={() => setEditing(null)}
      />
      {error && (
        <p className="error" role="alert">
          {t.errors[error]}
        </p>
      )}
      {vehicles?.length === 0 && <p className="empty">{t.vehicles.empty}</p>}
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
                {t.edit}
              </button>
              <button onClick={() => remove(vehicle)}>{t.remove}</button>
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
  const { t } = useI18n()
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
      <h2>{editing ? t.vehicles.editTitle : t.vehicles.newTitle}</h2>
      <div className="fields">
        {field('brand', t.vehicles.brand, 100)}
        {field('model', t.vehicles.model, 100)}
        {field('plate', t.vehicles.plate, 20)}
      </div>
      <div className="actions">
        <button className="primary" disabled={saving}>
          {editing ? t.saveChanges : t.add}
        </button>
        {editing && (
          <button type="button" onClick={onCancel}>
            {t.cancel}
          </button>
        )}
      </div>
    </form>
  )
}
