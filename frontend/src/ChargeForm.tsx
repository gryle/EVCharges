import { useState, type ChangeEvent, type FormEvent } from 'react'
import type { Charge, ChargeInput, ChargeOptions, Vehicle } from './api'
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
  const [values, setValues] = useState({
    date: editing?.date ?? today(),
    kwh: editing ? String(Number(editing.kwh)).replace('.', ',') : '',
    cost: editing ? editing.cost.replace('.', ',') : '',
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
      <h2>{editing ? 'Editar carregamento' : 'Novo carregamento'}</h2>
      <div className="fields">
        <VehicleSelect
          label="Veículo"
          vehicles={vehicles}
          value={vehicle}
          required
          onChange={setVehicle}
        />
        <label>
          Data
          <input type="date" required {...field('date')} />
        </label>
        <label>
          kWh
          <input
            inputMode="decimal"
            required
            pattern="\s*(?=.*[1-9])\d{1,5}([.,]\d{1,3})?\s*"
            title="Número maior que zero, até 3 casas decimais"
            placeholder="0,000"
            {...field('kwh')}
          />
        </label>
        <label>
          Custo (€)
          <input
            inputMode="decimal"
            required
            pattern="\s*\d{1,6}([.,]\d{1,2})?\s*"
            title="Valor em euros, até 2 casas decimais"
            placeholder="0,00"
            {...field('cost')}
          />
        </label>
        <label>
          Local
          <input required pattern=".*\S.*" maxLength={200} list="locations" {...field('location')} />
        </label>
        <label>
          Rede
          <input required pattern=".*\S.*" maxLength={100} list="networks" {...field('network')} />
        </label>
        {isMobie(values.network) && (
          <label>
            Cartão CEME
            <input maxLength={100} list="ceme-cards" {...field('ceme_card')} />
          </label>
        )}
        <label className="wide">
          Comentários
          <textarea rows={2} maxLength={1000} {...field('comments')} />
        </label>
      </div>
      <Suggestions id="locations" values={options.locations} />
      <Suggestions id="networks" values={[...DEFAULT_NETWORKS, ...options.networks]} />
      <Suggestions id="ceme-cards" values={options.ceme_cards} />
      <div className="actions">
        <button className="primary" disabled={saving}>
          {editing ? 'Guardar alterações' : 'Registar'}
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

function Suggestions({ id, values }: { id: string; values: string[] }) {
  return (
    <datalist id={id}>
      {[...new Set(values)].map((value) => (
        <option key={value} value={value} />
      ))}
    </datalist>
  )
}
