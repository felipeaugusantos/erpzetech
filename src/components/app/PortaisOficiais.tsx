import { ExternalLink } from "lucide-react";

const MAPA =
  "https://www.gov.br/agricultura/pt-br/assuntos/insumos-agropecuarios/insumos-pecuarios/produtos-veterinarios";
const PETS =
  "https://www.gov.br/agricultura/pt-br/assuntos/vigilancia-agropecuaria/animais-estimacao";

type Portal = { titulo: string; descricao: string; url: string };

/** Endereços oficiais; apenas atalhos, o sistema não lê nem interpreta as normas. */
export const GRUPOS_PORTAIS: { titulo: string; orgao: string; portais: Portal[] }[] = [
  {
    titulo: "SIPEAGRO e medicamentos controlados",
    orgao: "Ministério da Agricultura e Pecuária (MAPA)",
    portais: [
      {
        titulo: "Acesso ao SIPEAGRO",
        descricao: "Entrada no sistema do MAPA para cadastro e notificações de receita.",
        url: "https://sistemasweb.agricultura.gov.br/pages/SIPEAGRO.html",
      },
      {
        titulo: "Cadastro de médico veterinário e notificações",
        descricao: "Orientações para se cadastrar e emitir notificações de receita.",
        url: `${MAPA}/cadastro-de-medicos-veterinarios`,
      },
      {
        titulo: "Manuais e tutoriais do SIPEAGRO",
        descricao: "Passo a passo oficial do SIPEAGRO e do Athena.",
        url: `${MAPA}/acesso-ao-sipeagro-e-tutoriais`,
      },
      {
        titulo: "Legislação de produtos veterinários",
        descricao: "Leis, decretos, portarias e instruções normativas em vigor.",
        url: `${MAPA}/legislacao-1`,
      },
      {
        titulo: "Movimentação de produtos sob controle especial",
        descricao: "Relatório de movimentação exigido pelo MAPA.",
        url: `${MAPA}/relatorio-de-movimentacao-de-produtos-sob-controle-especial`,
      },
      {
        titulo: "Produtos irregulares com ordem de apreensão",
        descricao: "Lista nacional de produtos veterinários irregulares.",
        url: `${MAPA}/produtos-veterinarios-irregulares-com-ordem-de-apreensao-nacional`,
      },
      {
        titulo: "Dúvidas frequentes",
        descricao: "Perguntas e respostas do MAPA sobre produtos veterinários.",
        url: `${MAPA}/faq-duvidas-frequentes`,
      },
    ],
  },
  {
    titulo: "Viagem internacional de cães e gatos",
    orgao: "Vigiagro (MAPA)",
    portais: [
      {
        titulo: "Solicitar o CVI",
        descricao: "Certificado Veterinário Internacional para viajar com cão ou gato.",
        url: "https://www.gov.br/pt-br/temas/viajar-para-outro-pais-com-seu-cao-ou-gato-cvi",
      },
      {
        titulo: "Sair do Brasil com animais de estimação",
        descricao: "Exigências por país de destino, prazos e manuais.",
        url: `${PETS}/sair-do-brasil`,
      },
      {
        titulo: "Animais de estimação",
        descricao: "Página geral do MAPA sobre trânsito de animais de estimação.",
        url: PETS,
      },
    ],
  },
  {
    titulo: "Conselhos e outros órgãos",
    orgao: "CRMV-SP, CFMV, Anvisa e Diário Oficial",
    portais: [
      {
        titulo: "CRMV-SP",
        descricao: "Notícias, resoluções e orientações do conselho de São Paulo.",
        url: "https://crmvsp.gov.br/",
      },
      {
        titulo: "Legislação do CFMV",
        descricao:
          "Resoluções federais da profissão: prontuário, receita e responsabilidade técnica.",
        url: "https://www.cfmv.gov.br/legislacao/",
      },
      {
        titulo: "Anvisa: medicamentos controlados",
        descricao: "Regras para medicamentos de uso humano sujeitos a controle especial.",
        url: "https://www.gov.br/anvisa/pt-br/assuntos/medicamentos/controlados",
      },
      {
        titulo: "Diário Oficial da União",
        descricao: "Onde as portarias e instruções normativas são publicadas.",
        url: "https://www.in.gov.br/",
      },
    ],
  },
];

export function PortaisOficiais() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-lg font-semibold">Legislação &amp; Portais Oficiais</h2>
        <p className="text-sm text-muted-foreground">
          Atalhos para as páginas oficiais, que abrem em nova aba. O sistema não acompanha as
          mudanças das normas: confira sempre o texto em vigor na página do órgão.
        </p>
      </div>
      {GRUPOS_PORTAIS.map((g) => (
        <section key={g.titulo} className="space-y-2">
          <div>
            <h3 className="font-semibold">{g.titulo}</h3>
            <p className="text-xs text-muted-foreground">{g.orgao}</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {g.portais.map((p) => (
              <a
                key={p.url}
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className="panel grid grid-cols-[minmax(0,1fr)_auto] gap-2 p-3 transition-colors hover:border-primary focus-visible:border-primary focus-visible:outline-hidden"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{p.titulo}</span>
                  <span className="block text-xs text-muted-foreground">{p.descricao}</span>
                </span>
                <ExternalLink className="size-4 shrink-0 text-muted-foreground" />
              </a>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
