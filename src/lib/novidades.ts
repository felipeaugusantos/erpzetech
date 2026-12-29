export interface Novidade {
  versao: string;
  data: string; // AAAA-MM-DD
  itens: string[];
}

/** Notas de versão para o cliente. Adicione a mais nova no topo a cada publicação. */
export const NOVIDADES: Novidade[] = [
  {
    versao: "2026.12.29",
    data: "2026-12-29",
    itens: [
      "Contabilidade: baixe em um ZIP o XML e o PDF das notas emitidas e recebidas do mês, pela empresa (Notas Fiscais → Contabilidade) ou pelo contador.",
      "Entrada de NF-e: o XML do fornecedor passa a ser guardado; nas notas antigas, anexe o arquivo em Contabilidade.",
      "Notas contra o CNPJ: consulta direta na Sefaz pelo botão Buscar na Sefaz, ativada pela equipe Ze Tech para cada empresa.",
      "Notas contra o CNPJ (consulta direta): ciência, confirmação e recusa vão direto à Sefaz, e a nota completa pode ser baixada em XML e PDF.",
      "Contabilidade: as compras usam o XML que veio da Sefaz, e as notas recebidas sem entrada lançada aparecem na aba Recebidas, também para o contador.",
    ],
  },
  {
    versao: "2026.12.19",
    data: "2026-12-19",
    itens: [
      "Notas fiscais: novo Painel de emissões, com notas autorizadas, rejeitadas e aguardando a Receita, movimento por dia e atualização automática.",
      "Notas fiscais: o PDF da nota autorizada pelo emissor próprio passa a ser o DANFE completo, e o XML baixado é o autorizado pela Receita.",
      "Clínica: fiscalização de controlados com atalhos para portais oficiais, relatório anual e receita assinada anexada.",
    ],
  },
  {
    versao: "2026.12.12",
    data: "2026-12-12",
    itens: [
      "Clínica: registro MAPA no cadastro do profissional e nas receitas, com identificação do pet, tutor e endereço preservada na emissão.",
      "Medicamentos controlados: botão no prontuário, informações adicionais editáveis, numeração anual automática e impressão em duas vias.",
      "Preparações magistrais: formulação e forma farmacêutica, dados do prescritor e três vias com número MAPA/sequencial/ano (ex.: 12345/00001/26).",
      "Histórico de receitas: filtro de medicamentos controlados; cancelamentos preservam a numeração, sem reutilizar números.",
      "As receitas geradas não têm assinatura digital e não substituem a notificação ou o receituário oficial exigido; a via assinada deve ser guardada pelo prescritor.",
    ],
  },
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
