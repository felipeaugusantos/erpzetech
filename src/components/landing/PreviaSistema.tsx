import { useState } from "react";
import {
  ClipboardList,
  Package,
  ScanBarcode,
  Sparkles,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/*
 * Prévias ilustrativas da página inicial: só apresentação, com dados de exemplo.
 * Nada aqui lê nem grava dados do sistema.
 */

type Tom = "ok" | "alerta" | "neutro";

const TOM: Record<Tom, string> = {
  ok: "bg-mint/15 text-brand-strong",
  alerta: "bg-destructive/10 text-destructive",
  neutro: "bg-secondary text-muted-foreground",
};

function Etiqueta({ tom, children }: { tom: Tom; children: string }) {
  return (
    <span
      className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${TOM[tom]}`}
    >
      {children}
    </span>
  );
}

function BarraDaTela({ titulo, lado }: { titulo: string; lado: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border bg-primary px-4 py-2.5 text-primary-foreground sm:px-5">
      <span className="truncate font-display text-sm font-semibold tracking-tight">{titulo}</span>
      <span className="shrink-0 text-xs opacity-80">{lado}</span>
    </div>
  );
}

function TelaCaixa() {
  const itens = [
    { n: "Cimento CP II 50kg", q: "10", v: "R$ 389,00" },
    { n: "Areia média (m³)", q: "0,500", v: "R$ 72,50" },
    { n: "Fio flexível 2,5mm", q: "1 rolo", v: "R$ 219,90" },
  ];
  return (
    <>
      <BarraDaTela titulo="Frente de caixa • Caixa 1" lado="Operador: Ana" />
      <div className="grid gap-0 sm:grid-cols-[1.6fr_1fr]">
        <div className="p-4 sm:p-5">
          <div className="flex items-center gap-2 rounded-md border border-border bg-secondary px-3 py-2 text-xs text-muted-foreground">
            <Sparkles className="size-3.5 shrink-0 text-brand" /> "material para assentar piso no
            banheiro"
          </div>
          <ul className="mt-3 divide-y divide-border text-sm">
            {itens.map((i) => (
              <li key={i.n} className="flex justify-between gap-2 py-2.5">
                <span>
                  {i.n} <span className="text-xs text-muted-foreground">× {i.q}</span>
                </span>
                <span className="whitespace-nowrap font-medium text-numeric">{i.v}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col justify-between gap-3 border-t border-border bg-secondary p-4 sm:border-l sm:border-t-0 sm:p-5">
          <div>
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="whitespace-nowrap font-display text-2xl font-extrabold tracking-tight text-numeric xl:text-3xl">
              R$ 681,40
            </p>
          </div>
          <div className="space-y-1.5 text-xs">
            {["F2 Buscar", "F4 Pagamento", "F8 Remover item"].map((k) => (
              <div key={k} className="rounded border border-border bg-card px-2 py-1 font-medium">
                {k}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function TelaFinanceiro() {
  const cartoes = [
    { k: "A receber hoje", v: "R$ 4.280,00" },
    { k: "A pagar hoje", v: "R$ 1.960,00" },
    { k: "Saldo em caixa", v: "R$ 12.540,30" },
  ];
  const meses = [
    { m: "Jul", h: 46 },
    { m: "Ago", h: 58 },
    { m: "Set", h: 52 },
    { m: "Out", h: 71 },
    { m: "Nov", h: 83 },
    { m: "Dez", h: 100 },
  ];
  const contas = [
    { n: "Boleto • Distribuidora Paulista", v: "R$ 1.240,00", t: "Vence hoje", tom: "alerta" as Tom },
    { n: "Parcela 2/3 • Construtora Lima", v: "R$ 2.150,00", t: "Recebida", tom: "ok" as Tom },
    { n: "Energia elétrica", v: "R$ 720,00", t: "Em 3 dias", tom: "neutro" as Tom },
  ];
  return (
    <>
      <BarraDaTela titulo="Financeiro • Visão do dia" lado="Dezembro" />
      <div className="grid gap-4 p-4 sm:grid-cols-[1.1fr_1fr] sm:p-5">
        <div>
          <div className="grid grid-cols-3 gap-2">
            {cartoes.map((c) => (
              <div key={c.k} className="rounded-lg border border-border bg-secondary p-2.5">
                <p className="text-[11px] leading-tight text-muted-foreground">{c.k}</p>
                <p className="mt-1 whitespace-nowrap font-display text-xs font-bold text-numeric sm:text-sm">
                  {c.v}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs font-medium text-muted-foreground">Faturamento por mês</p>
          <div aria-hidden className="mt-2 flex h-28 items-end gap-2">
            {meses.map((m, i) => (
              <div key={m.m} className="flex h-full flex-1 flex-col justify-end gap-1">
                <div
                  className={`rounded-t ${i === meses.length - 1 ? "bg-brand" : "bg-mint/35"}`}
                  style={{ height: `${m.h}%` }}
                />
                <span className="text-center text-[10px] text-muted-foreground">{m.m}</span>
              </div>
            ))}
          </div>
        </div>
        <ul className="divide-y divide-border text-sm">
          {contas.map((c) => (
            <li key={c.n} className="flex items-center justify-between gap-3 py-2.5">
              <span className="min-w-0">
                <span className="block truncate">{c.n}</span>
                <span className="text-xs font-medium text-numeric text-muted-foreground">
                  {c.v}
                </span>
              </span>
              <Etiqueta tom={c.tom}>{c.t}</Etiqueta>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

function TelaEstoque() {
  const produtos = [
    { n: "Cimento CP II 50kg", s: "42 sc", t: "Abaixo do mínimo", tom: "alerta" as Tom },
    { n: "Argamassa AC-III 20kg", s: "310 sc", t: "Em dia", tom: "ok" as Tom },
    { n: "Tubo PVC 100mm 6m", s: "96 un", t: "Em dia", tom: "ok" as Tom },
    { n: "Fio flexível 2,5mm", s: "18 rolos", t: "Reservado: 6", tom: "neutro" as Tom },
  ];
  return (
    <>
      <BarraDaTela titulo="Estoque • Depósito Centro" lado="4 de 1.284 produtos" />
      <div className="grid gap-4 p-4 sm:grid-cols-[1.5fr_1fr] sm:p-5">
        <ul className="divide-y divide-border text-sm">
          {produtos.map((p) => (
            <li key={p.n} className="flex items-center justify-between gap-3 py-2.5">
              <span className="min-w-0">
                <span className="block truncate">{p.n}</span>
                <span className="text-xs text-numeric text-muted-foreground">Saldo: {p.s}</span>
              </span>
              <Etiqueta tom={p.tom}>{p.t}</Etiqueta>
            </li>
          ))}
        </ul>
        <div className="rounded-lg border border-border bg-secondary p-3.5 text-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-strong">
            Nota de entrada
          </p>
          <p className="mt-2 font-medium">XML lido: 5 produtos</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Custo com frete rateado, estoque atualizado e contas a pagar geradas pelas parcelas da
            nota.
          </p>
          <p className="mt-3 font-display text-lg font-bold text-numeric">R$ 3.418,60</p>
        </div>
      </div>
    </>
  );
}

function TelaServicos() {
  const colunas = [
    {
      nome: "Abertas",
      cartoes: [
        { t: "OS 1042 • Ar-condicionado", d: "Não gela • Sala 3" },
        { t: "OS 1043 • Câmeras", d: "Instalação de 4 pontos" },
      ],
    },
    {
      nome: "Em atendimento",
      cartoes: [{ t: "OS 1039 • Quadro elétrico", d: "Técnico: Marcos" }],
    },
    {
      nome: "Concluídas",
      cartoes: [{ t: "OS 1036 • Notebook", d: "Laudo emitido • R$ 380,00" }],
    },
  ];
  return (
    <>
      <BarraDaTela titulo="Ordens de serviço" lado="Hoje" />
      <div className="grid gap-3 p-4 sm:grid-cols-3 sm:p-5">
        {colunas.map((c) => (
          <div key={c.nome} className="rounded-lg border border-border bg-secondary p-2.5">
            <p className="flex items-center justify-between px-1 text-xs font-semibold">
              {c.nome}
              <span className="text-muted-foreground text-numeric">{c.cartoes.length}</span>
            </p>
            <ul className="mt-2 space-y-2">
              {c.cartoes.map((k) => (
                <li key={k.t} className="rounded-md border border-border bg-card p-2.5 text-sm">
                  <p className="font-medium leading-snug">{k.t}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{k.d}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  );
}

const TELAS: { id: string; nome: string; icon: LucideIcon; Tela: () => React.JSX.Element }[] = [
  { id: "caixa", nome: "Frente de caixa", icon: ScanBarcode, Tela: TelaCaixa },
  { id: "financeiro", nome: "Financeiro", icon: Wallet, Tela: TelaFinanceiro },
  { id: "estoque", nome: "Estoque e compras", icon: Package, Tela: TelaEstoque },
  { id: "servicos", nome: "Ordens de serviço", icon: ClipboardList, Tela: TelaServicos },
];

/** Demonstração do topo da página: o visitante troca entre quatro telas do sistema. */
export function PreviaSistema() {
  const [ativa, setAtiva] = useState("caixa");
  const tela = TELAS.find((t) => t.id === ativa) ?? TELAS[0]!;
  return (
    <div className="relative rounded-2xl border border-white/10 bg-white/5 p-2 shadow-raised backdrop-blur-sm">
      <div className="flex items-center gap-3 px-2 pb-2 pt-1">
        <div aria-hidden className="hidden items-center gap-1.5 sm:flex">
          <span className="size-2.5 rounded-full bg-white/20" />
          <span className="size-2.5 rounded-full bg-white/20" />
          <span className="size-2.5 rounded-full bg-mint/70" />
        </div>
        <div
          role="tablist"
          aria-label="Telas do sistema"
          className="flex min-w-0 flex-1 gap-1 overflow-x-auto"
        >
          {TELAS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`previa-aba-${t.id}`}
              aria-selected={ativa === t.id}
              aria-controls="previa-painel"
              onClick={() => setAtiva(t.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint ${
                ativa === t.id
                  ? "bg-mint text-mint-foreground"
                  : "text-white/65 hover:bg-white/10 hover:text-white"
              }`}
            >
              <t.icon className="size-3.5" />
              {t.nome}
            </button>
          ))}
        </div>
      </div>
      <div
        key={tela.id}
        role="tabpanel"
        id="previa-painel"
        aria-labelledby={`previa-aba-${tela.id}`}
        className="lp-swap overflow-hidden rounded-xl border border-border bg-card text-left text-foreground shadow-panel sm:min-h-[292px]"
      >
        <tela.Tela />
      </div>
    </div>
  );
}

type Linha = { a: string; b: string; t: string; tom: Tom };

const PREVIAS: Record<string, { titulo: string; lado: string; linhas: Linha[]; grade?: boolean }> =
  {
    varejo: {
      titulo: "Pedido 2.318 • Reserva de estoque",
      lado: "Balcão",
      linhas: [
        { a: "Cimento CP II 50kg", b: "Depósito Centro • 120 sc", t: "Reservado: 30", tom: "ok" },
        { a: "Areia média (m³)", b: "Depósito Pátio • 18 m³", t: "Reservado: 4", tom: "ok" },
        { a: "Tijolo 8 furos", b: "Depósito Pátio • 900 un", t: "Faltam 300", tom: "alerta" },
        { a: "Entrega", b: "Rota Zona Norte • amanhã", t: "Na rota", tom: "neutro" },
      ],
    },
    servicos: {
      titulo: "OS 1042 • Ar-condicionado split",
      lado: "Técnico: Marcos",
      linhas: [
        { a: "Abertura no balcão", b: "Não gela • cliente aguarda visita", t: "Feito", tom: "ok" },
        { a: "Atendimento técnico", b: "2h15 trabalhadas", t: "Feito", tom: "ok" },
        { a: "Peças e mão de obra", b: "Capacitor + recarga de gás", t: "R$ 480,00", tom: "neutro" },
        { a: "Laudo e garantia", b: "PDF para enviar ao cliente", t: "Pendente", tom: "alerta" },
      ],
    },
    pet: {
      titulo: "Agenda de hoje",
      lado: "Banho e tosa",
      linhas: [
        { a: "09:00 • Thor (Golden)", b: "Banho e tosa • Carla", t: "Pronto", tom: "ok" },
        { a: "10:30 • Mel (Shih-tzu)", b: "Banho • Carla", t: "Em atendimento", tom: "neutro" },
        { a: "11:00 • Luna (SRD)", b: "Consulta • Dra. Paula", t: "Confirmado", tom: "ok" },
        { a: "14:00 • Bob (Poodle)", b: "Vacina • Dra. Paula", t: "A confirmar", tom: "alerta" },
      ],
    },
    lava: {
      titulo: "Pátio agora",
      lado: "4 veículos",
      linhas: [
        { a: "FRT-4B21 • Hilux", b: "Lavagem completa • João", t: "Lavando", tom: "neutro" },
        { a: "GHK-9A07 • Onix", b: "Plano mensal", t: "Pronto", tom: "ok" },
        { a: "BRA-2E19 • Compass", b: "Polimento", t: "Aguardando", tom: "alerta" },
        { a: "Prefixo 118 • Van", b: "Frota • lavagem simples", t: "Pronto", tom: "ok" },
      ],
    },
    locacao: {
      titulo: "Equipamentos",
      lado: "Locação",
      linhas: [
        { a: "Betoneira 400L", b: "Obra Rua das Flores", t: "Até 12/01", tom: "neutro" },
        { a: "Andaime tubular (20 m)", b: "Construtora Lima", t: "Devolução atrasada", tom: "alerta" },
        { a: "Martelete 10kg", b: "No depósito", t: "Disponível", tom: "ok" },
        { a: "Compactador de solo", b: "No depósito", t: "Disponível", tom: "ok" },
      ],
    },
    gastronomia: {
      titulo: "Salão",
      lado: "Almoço",
      grade: true,
      linhas: [
        { a: "Mesa 1", b: "4 pessoas", t: "R$ 186,00", tom: "neutro" },
        { a: "Mesa 2", b: "Livre", t: "Livre", tom: "ok" },
        { a: "Mesa 3", b: "2 pessoas", t: "Pediu a conta", tom: "alerta" },
        { a: "Mesa 4", b: "6 pessoas", t: "R$ 412,50", tom: "neutro" },
        { a: "Delivery", b: "iFood • 3 pedidos", t: "Na cozinha", tom: "neutro" },
        { a: "Mesa 6", b: "Livre", t: "Livre", tom: "ok" },
      ],
    },
  };

/** Prévia ilustrativa do ramo escolhido na seção de segmentos. */
export function PreviaSegmento({ id }: { id: string }) {
  const p = PREVIAS[id];
  if (!p) return null;
  return (
    <figure
      aria-label={`Exemplo de tela: ${p.titulo}`}
      className="overflow-hidden rounded-2xl border border-border bg-card shadow-panel"
    >
      <BarraDaTela titulo={p.titulo} lado={p.lado} />
      {p.grade ? (
        <ul className="grid grid-cols-2 gap-2 p-3">
          {p.linhas.map((l) => (
            <li key={l.a} className="rounded-lg border border-border bg-secondary p-2.5">
              <p className="text-sm font-semibold">{l.a}</p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{l.b}</p>
              <p className="mt-2">
                <Etiqueta tom={l.tom}>{l.t}</Etiqueta>
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="divide-y divide-border px-4 text-sm">
          {p.linhas.map((l) => (
            <li key={l.a} className="flex items-center justify-between gap-3 py-3">
              <span className="min-w-0">
                <span className="block truncate font-medium">{l.a}</span>
                <span className="block truncate text-xs text-muted-foreground">{l.b}</span>
              </span>
              <Etiqueta tom={l.tom}>{l.t}</Etiqueta>
            </li>
          ))}
        </ul>
      )}
      <figcaption className="border-t border-border bg-secondary px-4 py-2 text-[11px] text-muted-foreground">
        Tela ilustrativa, com dados de exemplo.
      </figcaption>
    </figure>
  );
}
