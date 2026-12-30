import { useState, type ChangeEvent, type FormEvent } from 'react'
import type { Charge, ChargeInput, ChargeOptions, Vehicle } from './api'
import { useI18n } from './i18n'
import { defaultVehicle, VehicleSelect } from './VehicleSelect'

const DEFAULT_NETWORKS = ['Mobi.e', 'Tesla', 'Continente']

// Same rule as canonical_network in backend/app/schemas.py.
export const isMobie = (network: string) =>
  network.trim().toLowerCase().replaceAll('.', '') === 'mobie'

// sv-SE formats dates as YYYY-MM-DD, in local time.
const today = () => new Date().toLocaleDateString('sv-SE')

interface Props {
  vehicles: Vehicle[]
  options: ChargeOptions
  editing: Charge | null
  onSave: (charge: ChargeInput) => Promise<boolean>
  onCancel: () => void
}

export function ChargeForm({ vehicles, options, editing, onSave, onCancel }: Props) {
  const { t, formatInput } = useI18n()
  const [values, setValues] = useState({
    date: editing?.date ?? today(),
    kwh: editing ? formatInput(String(Number(editing.kwh))) : '',
    cost: editing ? formatInput(editing.cost) : '',
    location: editing?.location ?? '',
    network: editing?.network ?? '',
    ceme_card: editing?.ceme_card ?? '',
    comments: editing?.comments ?? '',
  })
  const [vehicle, setVehicle] = useState(
    editing ? String(editing.vehicle_id ?? '') : defaultVehicle(vehicles),
  )
  const [saving, setSaving] = useState(false)

  const field = (name: keyof typeof values) => ({
    name,
    value: values[name],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setValues({ ...values, [name]: event.target.value }),
  })

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    const saved = await onSave({
      ...values,
      vehicle_id: Number(vehicle),
      kwh: values.kwh.trim().replace(',', '.'),
      cost: values.cost.trim().replace(',', '.'),
      ceme_card: isMobie(values.network) ? values.ceme_card.trim() || null : null,
      comments: values.comments.trim() || null,
    })
    setSaving(false)
    if (saved) setValues({ ...values, kwh: '', cost: '', comments: '' })
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>{editing ? t.charges.editTitle : t.charges.newTitle}</h2>
      <div className="fields">
        <VehicleSelect
          label={t.charges.vehicle}
          vehicles={vehicles}
          value={vehicle}
          required
          onChange={setVehicle}
        />
        <label>
          {t.charges.date}
          <input type="date" required {...field('date')} />
        </label>
        <label>
          kWh
          <input
            inputMode="decimal"
            required
            pattern="\s*(?=.*[1-9])\d{1,5}([.,]\d{1,3})?\s*"
            title={t.charges.kwhHint}
            placeholder={formatInput('0.000')}
            {...field('kwh')}
          />
        </label>
        <label>
          {t.charges.cost}
          <input
            inputMode="decimal"
            required
            pattern="\s*\d{1,6}([.,]\d{1,2})?\s*"
            title={t.amountHint}
            placeholder={formatInput('0.00')}
            {...field('cost')}
          />
        </label>
        <label>
          {t.charges.location}
          <input required pattern=".*\S.*" maxLength={200} list="locations" {...field('location')} />
        </label>
        <label>
          {t.charges.network}
          <input required pattern=".*\S.*" maxLength={100} list="networks" {...field('network')} />
        </label>
        {isMobie(values.network) && (
          <label>
            {t.cemeCard}
            <input maxLength={100} list="ceme-cards" {...field('ceme_card')} />
          </label>
        )}
        <label className="wide">
          {t.charges.comments}
          <textarea rows={2} maxLength={1000} {...field('comments')} />
        </label>
      </div>
      <Suggestions id="locations" values={options.locations} />
      <Suggestions id="networks" values={[...DEFAULT_NETWORKS, ...options.networks]} />
      <Suggestions id="ceme-cards" values={options.ceme_cards} />
      <div className="actions">
        <button className="primary" disabled={saving}>
          {editing ? t.saveChanges : t.charges.submit}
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

function Suggestions({ id, values }: { id: string; values: string[] }) {
  return (
    <datalist id={id}>
      {[...new Set(values)].map((value) => (
        <option key={value} value={value} />
      ))}
    </datalist>
  )
}
