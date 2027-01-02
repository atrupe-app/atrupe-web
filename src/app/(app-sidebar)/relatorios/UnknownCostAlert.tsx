// O aviso dos relatórios de resultado (Maicol, 02/01/2027): quanto das
// vendas do período está sem custo conhecido. Só aparece quando há

// UI
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

// Utils
import { formatCurrencyToBrl } from '@/lib/utils'

export function UnknownCostAlert({
  value,
  className,
}: {
  value?: number
  // Para ocupar a linha inteira da grade em que entra
  className?: string
}) {
  if (!value || value <= 0) return null

  return (
    <Alert variant="warning" className={className}>
      <AlertTitle>Vendas sem custo conhecido</AlertTitle>
      <AlertDescription>
        {/* A mesma frase do PDF e da planilha (`unknownCostNote`) */}
        <p>
          {formatCurrencyToBrl(value)} das vendas do período estão sem custo
          conhecido e entram no resultado como se não tivessem custo.
        </p>
        <p>
          Por isso o resultado aparece maior do que é. Isso acontece com o
          produto sem composição e sem custo no cadastro, e com o terceirizado
          ou o material de vendas antigas.
        </p>
      </AlertDescription>
    </Alert>
  )
}
