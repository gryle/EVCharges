import { useState, type ChangeEvent } from 'react'
import { checkImport, importCharges, type ImportReport, type Vehicle } from './api'
import { useI18n, type ErrorKey } from './i18n'
import { defaultVehicle, VehicleSelect } from './VehicleSelect'

const MAX_ERRORS_SHOWN = 20

interface Props {
  vehicles: Vehicle[]
  onImported: () => void
}

export function ImportCharges({ vehicles, onImported }: Props) {
  const { t } = useI18n()
  const [vehicle, setVehicle] = useState(defaultVehicle(vehicles))
  const [checked, setChecked] = useState<{ file: File; report: ImportReport } | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<number | null>(null) // how many were imported
  const [failure, setFailure] = useState<ErrorKey | null>(null)

  async function check(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Lets the same file be chosen again after it is corrected.
    event.target.value = ''
    if (!file) return
    setChecked(null)
    setDone(null)
    setFailure(null)
    setBusy(true)
    try {
      setChecked({ file, report: await checkImport(file, vehicle) })
    } catch {
      setFailure('readFile')
    }
    setBusy(false)
  }

  async function confirm(file: File) {
    setFailure(null)
    setBusy(true)
    try {
      const report = await importCharges(file, vehicle)
      setChecked(null)
      setDone(report.new)
      onImported()
    } catch {
      setFailure('importFile')
    }
    setBusy(false)
  }

  return (
    <details className="card import">
      <summary>{t.import.title}</summary>
      <p>
        {t.import.help((text) => (
          <a href="/modelo-carregamentos.csv" download>
            {text}
          </a>
        ))}
      </p>
      <pre>
        {'data;kwh;custo;local;rede;cartao_ceme;comentarios;matricula\n'}
        {'2026-01-15;32,45;12,98;Lisboa;Mobi.e;Cartão A;Posto lento;AA-00-BB\n'}
        {'16/01/2026;20,1;8,04;Porto;Tesla;;;AA-00-BB'}
      </pre>
      <VehicleSelect
        label={t.import.vehicle}
        vehicles={vehicles}
        value={vehicle}
        disabled={busy}
        onChange={(value) => {
          setVehicle(value)
          // The file was checked with the previous vehicle.
          setChecked(null)
        }}
      />
      <label>
        {t.import.file}
        <input type="file" accept=".csv,text/csv" disabled={busy} onChange={check} />
      </label>
      {busy && <p role="status">{t.import.busy}</p>}
      {done !== null && <p role="status">{t.import.done(done)}</p>}
      {failure && (
        <p className="error" role="alert">
          {t.errors[failure]}
        </p>
      )}
      {checked && (
        <Report file={checked.file} report={checked.report} busy={busy} onConfirm={confirm} />
      )}
    </details>
  )
}

interface ReportProps {
  file: File
  report: ImportReport
  busy: boolean
  onConfirm: (file: File) => Promise<void>
}

function Report({ file, report, busy, onConfirm }: ReportProps) {
  const { t, formatNumber } = useI18n()
  const { errors, duplicates } = report
  if (errors.length > 0) {
    return (
      <div className="error" role="alert">
        <p>
          <strong>{file.name}</strong>
          {t.import.hasErrors(errors.length)}
        </p>
        <ul>
          {errors.slice(0, MAX_ERRORS_SHOWN).map(({ line, problems }) => (
            <li key={line}>
              {t.import.line(
                line,
                problems.map(({ code, columns }) => t.import.problems[code](columns)).join('; '),
              )}
            </li>
          ))}
        </ul>
        {errors.length > MAX_ERRORS_SHOWN && (
          <p>{t.import.moreErrors(formatNumber(String(errors.length - MAX_ERRORS_SHOWN)))}</p>
        )}
      </div>
    )
  }
  return (
    <>
      <p role="status">
        <strong>{file.name}</strong>
        {t.import.summary(report.new, duplicates)}
      </p>
      {report.new > 0 && (
        <button className="primary" disabled={busy} onClick={() => onConfirm(file)}>
          {t.import.submit(report.new)}
        </button>
      )}
    </>
  )
}
