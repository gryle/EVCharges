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
import { currentMonth } from './format'
import { useI18n, type ErrorKey } from './i18n'
import { MonthFields } from './MonthFields'

export function Budgets() {
  const { t, formatCost, formatMonth } = useI18n()
  const [budgets, setBudgets] = useState<Budget[] | null>(null)
  const [cards, setCards] = useState<string[]>([])
  const [editing, setEditing] = useState<Budget | null>(null)
  const [error, setError] = useState<ErrorKey | null>(null)

  const load = useCallback(
    () => listBudgets().then(setBudgets, () => setError('loadBudgets')),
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
    setError(null)
    try {
      await saveBudget(budget, editing?.id)
    } catch (failure) {
      setError(
        failure instanceof ApiError && failure.status === 409 ? 'budgetExists' : 'saveBudget',
      )
      return false
    }
    setEditing(null)
    await load()
    return true
  }

  async function remove(budget: Budget) {
    const question = t.budgets.confirmRemove(budget.ceme_card, formatMonth(budget.start_month))
    if (!window.confirm(question)) return
    setError(null)
    try {
      await deleteBudget(budget.id)
    } catch {
      setError('removeBudget')
      return
    }
    if (editing?.id === budget.id) setEditing(null)
    await load()
  }

  return (
    <main>
      <h1>{t.pages.budgets}</h1>
      <BudgetForm
        key={editing?.id ?? 'new'}
        cards={cards}
        editing={editing}
        onSave={save}
        onCancel={() => setEditing(null)}
      />
      {error && (
        <p className="error" role="alert">
          {t.errors[error]}
        </p>
      )}
      {budgets?.length === 0 && <p className="empty">{t.budgets.empty}</p>}
      <ul className="charges">
        {budgets?.map((budget) => (
          <li key={budget.id} className="card">
            <div className="details">
              <strong>{budget.ceme_card}</strong>
              <span>{t.budgets.since(formatMonth(budget.start_month))}</span>
            </div>
            <div className="amounts">
              <strong>{formatCost(budget.monthly_amount)}</strong>
              <span>{t.budgets.perMonth}</span>
            </div>
            <div className="actions">
              <button
                onClick={() => {
                  setEditing(budget)
                  window.scrollTo({ top: 0 })
                }}
              >
                {t.edit}
              </button>
              <button onClick={() => remove(budget)}>{t.remove}</button>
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
  const { t, formatInput } = useI18n()
  const [card, setCard] = useState(editing?.ceme_card ?? '')
  const [amount, setAmount] = useState(editing ? formatInput(editing.monthly_amount) : '')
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
      <h2>{editing ? t.budgets.editTitle : t.budgets.newTitle}</h2>
      <div className="fields">
        <label>
          {t.cemeCard}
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
          {t.budgets.monthlyAmount}
          <input
            inputMode="decimal"
            required
            pattern="\s*\d{1,6}([.,]\d{1,2})?\s*"
            title={t.amountHint}
            placeholder={formatInput('0.00')}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
        <MonthFields label={t.budgets.from} value={month} onChange={setMonth} />
      </div>
      <datalist id="budget-cards">
        {cards.map((option) => (
          <option key={option} value={option} />
        ))}
      </datalist>
      <p className="hint">
        {t.budgets.hint}
      </p>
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
