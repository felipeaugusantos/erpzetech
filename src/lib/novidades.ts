export interface Novidade {
  versao: string;
  data: string; // AAAA-MM-DD
  itens: string[];
}

/** Notas de versão para o cliente. Adicione a mais nova no topo a cada publicação. */
export const NOVIDADES: Novidade[] = [
  {
    versao: "2026.12.10",
    data: "2026-12-10",
    itens: [
      "Agora você escolhe quando atualizar o sistema e vê o que mudou antes.",
      "Fiscal: simulação da CBS de 2027 em 10,4% na Calculadora IBS/CBS e no Simulador de NF-e.",
      "Clínica: botões separados para anexar arquivo e importar resultados de exame.",
      "Financeiro: remessa e retorno de boletos Bradesco CNAB 400.",
    ],
  },
];
