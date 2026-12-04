export interface PeriodoLocal {
  inicio: string;
  fim: string;
}

/**
 * Retorna o intervalo do dia no fuso local do navegador.
 * Os valores ISO são enviados ao backend com offset UTC equivalente.
 */
export function periodoDoDiaLocal(data: Date = new Date()): PeriodoLocal {
  const inicio = new Date(data.getFullYear(), data.getMonth(), data.getDate(), 0, 0, 0, 0);
  const fim = new Date(data.getFullYear(), data.getMonth(), data.getDate() + 1, 0, 0, 0, 0);

  return {
    inicio: inicio.toISOString(),
    fim: fim.toISOString(),
  };
}
