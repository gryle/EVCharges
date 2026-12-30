import { useState, type ChangeEvent } from 'react'
import { checkImport, importCharges, type ImportReport, type Vehicle } from './api'
import { defaultVehicle, VehicleSelect } from './VehicleSelect'

const MAX_ERRORS_SHOWN = 20

const count = (total: number, one: string, many: string) =>
  `${total.toLocaleString('pt-PT')} ${total === 1 ? one : many}`

interface Props {
  vehicles: Vehicle[]
  onImported: () => void
}

export function ImportCharges({ vehicles, onImported }: Props) {
  const [vehicle, setVehicle] = useState(defaultVehicle(vehicles))
  const [checked, setChecked] = useState<{ file: File; report: ImportReport } | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState('')
  const [failure, setFailure] = useState('')

  async function check(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Lets the same file be chosen again after it is corrected.
    event.target.value = ''
    if (!file) return
    setChecked(null)
    setDone('')
    setFailure('')
    setBusy(true)
    try {
      setChecked({ file, report: await checkImport(file, vehicle) })
    } catch {
      setFailure('Não foi possível ler o ficheiro. O tamanho máximo é 10 MB.')
    }
    setBusy(false)
  }

  async function confirm(file: File) {
    setFailure('')
    setBusy(true)
    try {
      const report = await importCharges(file, vehicle)
      setChecked(null)
      setDone(`${count(report.new, 'carregamento importado', 'carregamentos importados')}.`)
      onImported()
    } catch {
      setFailure('Não foi possível importar. Se alterou o ficheiro, escolha-o outra vez.')
    }
    setBusy(false)
  }

  return (
    <details className="card import">
      <summary>Importar de CSV</summary>
      <p>
        Use o <a href="/modelo-carregamentos.csv" download>modelo</a> ou um ficheiro com estas
        colunas. O cartão CEME é opcional e só existe na rede Mobi.e; os
        comentários também são opcionais. A matrícula é a de um dos teus veículos; as linhas sem
        matrícula ficam no veículo escolhido em baixo.
      </p>
      <pre>
        {'data;kwh;custo;local;rede;cartao_ceme;comentarios;matricula\n'}
        {'2026-01-15;32,45;12,98;Lisboa;Mobi.e;Cartão A;Posto lento;AA-00-BB\n'}
        {'16/01/2026;20,1;8,04;Porto;Tesla;;;AA-00-BB'}
      </pre>
      <VehicleSelect
        label="Veículo das linhas sem matrícula"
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
        Ficheiro CSV
        <input type="file" accept=".csv,text/csv" disabled={busy} onChange={check} />
      </label>
      {busy && <p role="status">A processar…</p>}
      {done && <p role="status">{done}</p>}
      {failure && (
        <p className="error" role="alert">
          {failure}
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
  const { errors, duplicates } = report
  if (errors.length > 0) {
    return (
      <div className="error" role="alert">
        <p>
          <strong>{file.name}</strong> tem {count(errors.length, 'erro', 'erros')}. Corrija o
          ficheiro e escolha-o outra vez; nada foi importado.
        </p>
        <ul>
          {errors.slice(0, MAX_ERRORS_SHOWN).map(({ line, message }) => (
            <li key={line}>
              Linha {line}: {message}
            </li>
          ))}
        </ul>
        {errors.length > MAX_ERRORS_SHOWN && (
          <p>E mais {(errors.length - MAX_ERRORS_SHOWN).toLocaleString('pt-PT')}.</p>
        )}
      </div>
    )
  }
  return (
    <>
      <p role="status">
        <strong>{file.name}</strong>: {count(report.new, 'carregamento novo', 'carregamentos novos')}
        {duplicates > 0 &&
          ` e ${count(duplicates, 'já registado, que será ignorado', 'já registados, que serão ignorados')}`}
        .
      </p>
      {report.new > 0 && (
        <button className="primary" disabled={busy} onClick={() => onConfirm(file)}>
          Importar {count(report.new, 'carregamento', 'carregamentos')}
        </button>
      )}
    </>
  )
}
