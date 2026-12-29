import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, expect, test } from 'vitest'
import { ChargeFilterBar, NO_FILTERS } from './ChargeFilterBar'

afterEach(cleanup)

const options = {
  months: ['2026-12'],
  locations: ['Lisboa'],
  networks: ['Mobi.e', 'Tesla'],
  ceme_cards: ['Cartão A'], without_vehicle: 0,
}

function Bar() {
  const [filters, setFilters] = useState(NO_FILTERS)
  return <ChargeFilterBar filters={filters} options={options} onChange={setFilters} />
}

test('only allows a CEME card along with Mobi.e or every network', async () => {
  render(<Bar />)
  const network = screen.getByLabelText('Filtrar por rede')
  const card = screen.getByLabelText<HTMLSelectElement>('Filtrar por CEME')

  await userEvent.selectOptions(card, 'Cartão A')
  await userEvent.selectOptions(network, 'Mobi.e')
  expect(card.value).toBe('Cartão A')

  await userEvent.selectOptions(network, 'Tesla')
  expect(card.value).toBe('')
  expect(card.disabled).toBe(true)
  expect(card.selectedOptions[0]?.text).toBe('Só Mobi.e')

  await userEvent.selectOptions(network, 'Todos')
  expect(card.disabled).toBe(false)
})
