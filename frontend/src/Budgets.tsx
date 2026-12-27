import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  ApiError,
  deleteBudget,
  listBudgets,
  listOptions,
  saveBudget,
  type Budget,
  type BudgetInput,
} from './api'
import { currentMonth, formatCost, formatMonth } from './format'
import { MonthFields } from './MonthFields'

export function Budgets() {
  const [budgets, setBudgets] = useState<Budget[] | null>(null)
  const [cards, setCards] = useState<string[]>([])
  const [editing, setEditing] = useState<Budget | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(
    () =>
      listBudgets().then(setBudgets, () => setError('Não foi possível carregar os plafonds.')),
    [],
  )

  useEffect(() => {
    void load()
    // The cards are only suggestions, so the page works without them.
    listOptions().then(
      (options) => setCards(options.ceme_cards),
      () => {},
    )
  }, [load])

  async function save(budget: BudgetInput) {
    setError('')
    try {
      await saveBudget(budget, editing?.id)
    } catch (failure) {
      setError(
        failure instanceof ApiError && failure.status === 409
          ? 'Este cartão já tem um plafond a partir desse mês. Edita o que já existe.'
          : 'Não foi possível guardar o plafond.',
      )
      return false
    }
    setEditing(null)
    await load()
    return true
  }

  async function remove(budget: Budget) {
    const description = `${budget.ceme_card} desde ${formatMonth(budget.start_month)}`
    if (!window.confirm(`Apagar o plafond de ${description}?`)) return
    setError('')
    try {
      await deleteBudget(budget.id)
    } catch {
      setError('Não foi possível apagar o plafond.')
      return
    }
    if (editing?.id === budget.id) setEditing(null)
    await load()
  }

  return (
    <main>
      <h1>Plafonds</h1>
      <BudgetForm
        key={editing?.id ?? 'new'}
        cards={cards}
        editing={editing}
        onSave={save}
        onCancel={() => setEditing(null)}
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {budgets?.length === 0 && <p className="empty">Ainda não há plafonds configurados.</p>}
      <ul className="charges">
        {budgets?.map((budget) => (
          <li key={budget.id} className="card">
            <div className="details">
              <strong>{budget.ceme_card}</strong>
              <span>Desde {formatMonth(budget.start_month)}</span>
            </div>
            <div className="amounts">
              <strong>{formatCost(budget.monthly_amount)}</strong>
              <span>por mês</span>
            </div>
            <div className="actions">
              <button
                onClick={() => {
                  setEditing(budget)
                  window.scrollTo({ top: 0 })
                }}
              >
                Editar
              </button>
              <button onClick={() => remove(budget)}>Apagar</button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}

interface FormProps {
  cards: string[]
  editing: Budget | null
  onSave: (budget: BudgetInput) => Promise<boolean>
  onCancel: () => void
}

function BudgetForm({ cards, editing, onSave, onCancel }: FormProps) {
  const [card, setCard] = useState(editing?.ceme_card ?? '')
  const [amount, setAmount] = useState(editing?.monthly_amount.replace('.', ',') ?? '')
  const [month, setMonth] = useState(editing?.start_month ?? currentMonth())
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    const saved = await onSave({
      ceme_card: card.trim(),
      start_month: month,
      monthly_amount: amount.trim().replace(',', '.'),
    })
    setSaving(false)
    if (saved) {
      setCard('')
      setAmount('')
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>{editing ? 'Editar plafond' : 'Novo plafond'}</h2>
      <div className="fields">
        <label>
          Cartão CEME
          <input
            required
            pattern=".*\S.*"
            maxLength={100}
            list="budget-cards"
            value={card}
            onChange={(event) => setCard(event.target.value)}
          />
        </label>
        <label>
          Valor mensal (€)
          <input
            inputMode="decimal"
            required
            pattern="\s*\d{1,6}([.,]\d{1,2})?\s*"
            title="Valor em euros, até 2 casas decimais"
            placeholder="0,00"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
        <MonthFields label="A partir de" value={month} onChange={setMonth} />
      </div>
      <datalist id="budget-cards">
        {cards.map((option) => (
          <option key={option} value={option} />
        ))}
      </datalist>
      <p className="hint">
        O valor renova todos os meses. O que sobra transita para o mês seguinte e o que exceder é
        descontado. Para mudar o valor sem alterar os meses anteriores, cria um novo plafond para
        o mesmo cartão a partir do mês da mudança.
      </p>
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
