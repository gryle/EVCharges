import type { Vehicle } from './api'
import { useI18n } from './i18n'

export const describeVehicle = ({ brand, model, plate }: Vehicle) => `${brand} ${model} · ${plate}`

/** The only vehicle, or none when there is a choice to make. */
export const defaultVehicle = (vehicles: Vehicle[]) =>
  vehicles.length === 1 ? String(vehicles[0]!.id) : ''

interface Props {
  label: string
  vehicles: Vehicle[]
  value: string // the id, or empty when none is chosen
  required?: boolean
  disabled?: boolean
  onChange: (value: string) => void
}

export function VehicleSelect({ label, vehicles, value, required, disabled, onChange }: Props) {
  const { t } = useI18n()
  return (
    <label>
      {label}
      <select
        required={required}
        disabled={disabled}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{t.choose}</option>
        {vehicles.map((vehicle) => (
          <option key={vehicle.id} value={vehicle.id}>
            {describeVehicle(vehicle)}
          </option>
        ))}
      </select>
    </label>
  )
}
