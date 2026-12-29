import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ArrowLeftRight,
  Calculator,
  Bike,
  Scale,
  Radar,
  Tv,
  ChefHat,
  ConciergeBell,
  UtensilsCrossed,
  Landmark,
  CalendarClock,
  CalendarDays,
  Hotel,
  BedDouble,
  Hammer,
  Factory,
  Wrench,
  Bug,
  Building2,
  Boxes,
  ChevronDown,
  ClipboardList,
  FileText,
  FlaskConical,
  Gauge,
  HardHat,
  IdCard,
  LayoutGrid,
  LogOut,
  MapPin,
  Menu,
  PackageSearch,
  Percent,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  ListOrdered,
  MessageCircle,
  Package,
  PackageOpen,
  PawPrint,
  Stethoscope,
  DatabaseBackup,
  Syringe,
  BookOpen,
  Smartphone,
  Scissors,
  Tag,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  Warehouse,
  WifiOff,
  X,
  CircleDollarSign,
  Receipt,
  Car,
  Droplets,
  Link2,
  Gift,
  Home,
  BarChart3,
  PanelLeftClose,
  PanelLeftOpen,
  Send,
  Megaphone,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { useSessionData } from "@/hooks/useSessionData";
import { useSincronizacaoOffline } from "@/hooks/useSincronizacaoOffline";
import { initials } from "@/lib/format";
import { contaParaExibir } from "@/lib/usuario-login";
import { useSaasOperador } from "@/lib/saas";
import { useModulosCnae } from "@/lib/cnae";
import { obrasLiberadasEmpresa } from "@/lib/modulos-empresa";
import {
  PERFIS_APONTAMENTO,
  PERFIS_GESTAO_MANUFATURA,
  PERFIS_NECESSIDADE,
  manufaturaLiberadaEmpresa,
  temPerfil,
} from "@/lib/manufatura";
import { ehGestaoSalao, ehProfissionalRestrito, ehSalaoRestrito } from "@/lib/restaurante";
import { LogoEmpresa, useTemaEmpresa } from "@/components/app/MarcaEmpresa";
import { podeAbrirUsuarios } from "@/lib/acesso-usuarios";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ehEmpresaAlimentacao,
  GRUPOS_FORA_DA_ALIMENTACAO,
  TELAS_FORA_DA_ALIMENTACAO,
} from "@/lib/ramo-alimentacao";
import {
  GRUPOS_FORA_DA_CLINICA,
  ROTULO_LOTES_CLINICA,
  TELAS_FORA_DA_CLINICA,
  ehEmpresaSoClinica,
  itemPetVisivel,
  rotuloAreaProfissional,
} from "@/lib/ramo-clinica";
import { GlobalSearch } from "@/components/app/GlobalSearch";
import { MenuBaseContext } from "@/components/app/menu-base-context";
import { aplicarMenuPersonalizado, essenciaisDoMenu } from "@/lib/menu-personalizado";
import { useMenuPersonalizado } from "@/lib/menu-personalizado-dados";
import { AreasSuperiores } from "@/components/app/AreasSuperiores";
import { AtalhosMenu } from "@/components/app/AtalhosMenu";
import { posicaoMenuEmpresa } from "@/lib/menu-posicao";
import { NotificationsMenu } from "@/components/app/NotificationsMenu";

type Item = { label: string; to?: string; icon: typeof Gauge; soon?: boolean; secao?: string };
type Group = { label: string; icon: typeof Gauge; items: Item[] };

const groups: Group[] = [
  {
    label: "Visão geral",
    icon: Gauge,
    items: [{ label: "Dashboard", to: "/dashboard", icon: Gauge }],
  },
  {
    label: "Comercial",
    icon: Store,
    items: [
      { label: "Clientes", to: "/clientes", icon: Users },
      { label: "Clientes e obras", to: "/clientes-obras", icon: Users },
      { label: "Obras", to: "/obras", icon: HardHat },
      { label: "Histórico da obra", to: "/obra-historico", icon: HardHat },
      { label: "Profissionais e prêmios", to: "/profissionais", icon: HardHat },
      { label: "Orçamentos", to: "/orcamentos", icon: ClipboardList },
      { label: "Pedidos", to: "/pedidos", icon: ClipboardList },
      { label: "Personalização", to: "/personalizacao", icon: ClipboardList },
      { label: "Produção", to: "/producao", icon: ClipboardList },
      { label: "Custo por par", to: "/custo-par", icon: Calculator },
      { label: "Devoluções de venda", to: "/devolucoes", icon: ClipboardList },
      { label: "Vendedores", to: "/vendedores", icon: Users },
      { label: "Comissão de vendedores", to: "/comissoes", icon: Tag },
      { label: "PDV — venda rápida", to: "/pdv", icon: Store },
      { label: "Frente de caixa (tela cheia)", to: "/frente-caixa", icon: Store },
    ],
  },
  {
    label: "Estoque",
    icon: Boxes,
    items: [
      { label: "Produtos", to: "/produtos", icon: PackageSearch },
      { label: "Preços e margens", to: "/precos", icon: Tag },
      { label: "Categorias", to: "/categorias", icon: LayoutGrid },
      { label: "Estoque", to: "/estoque", icon: Boxes },
      { label: "Lotes e tonalidades", to: "/estoque-lotes", icon: Boxes },
      { label: "Ajuste de lotes", to: "/ajuste-lotes", icon: Boxes },
      { label: "Lotes sem internet", to: "/lotes-offline", icon: Wallet },
      { label: "Entradas e saídas", to: "/estoque-movimentos", icon: Boxes },
      { label: "Venda a granel", to: "/granel", icon: PackageOpen },
      { label: "Balanço de estoque", to: "/inventarios", icon: ClipboardList },
      { label: "Sugestão de reposição", to: "/sugestao-compra", icon: ShoppingCart },
      { label: "Transferência entre lojas", to: "/transferencias", icon: ArrowLeftRight },
      { label: "Conferência sem internet", to: "/conferencia-offline", icon: Wallet },

      { label: "Depósitos", to: "/depositos", icon: Warehouse },
    ],
  },
  {
    label: "Compras",
    icon: ShoppingCart,
    items: [
      { label: "Fornecedores", to: "/fornecedores", icon: Building2 },
      { label: "Cotações", to: "/cotacoes", icon: ClipboardList },
      { label: "Pedidos de compra", to: "/compras", icon: ShoppingCart },
      { label: "Importar XML da NF-e", to: "/nfe-entrada", icon: FileText },
      { label: "Importar CT-e de frete", to: "/importar-cte", icon: FileText },
    ],
  },
  {
    label: "Logística",
    icon: Truck,
    items: [
      { label: "Entregas", to: "/entregas", icon: Truck },
      { label: "Rota do dia", to: "/rota", icon: MapPin },
      { label: "Entregas do motorista", to: "/entregas-motorista", icon: MapPin },
      { label: "Onde estão os caminhões", to: "/frota-mapa", icon: MapPin },
      { label: "Tela do motorista", to: "/motorista", icon: IdCard },
      { label: "Veículos", to: "/veiculos", icon: Truck },
      { label: "Motoristas", to: "/motoristas", icon: IdCard },
    ],
  },
  {
    label: "Financeiro",
    icon: Wallet,
    items: [
      { label: "Contas a receber", to: "/contas-receber", icon: Wallet },
      { label: "Contas a pagar", to: "/contas-pagar", icon: Wallet },
      { label: "Caixa", to: "/caixa", icon: Wallet },
      { label: "Contas bancárias", to: "/contas-bancarias", icon: Building2 },
      { label: "Categorias financeiras", to: "/financeiro-categorias", icon: Tag },
      { label: "Movimentação bancária", to: "/banco-movimentos", icon: ArrowLeftRight },
      { label: "Crédito de clientes", to: "/credito", icon: ShieldCheck },
      { label: "Notas fiscais", to: "/nfe", icon: FileText },
      { label: "Painel de emissões", to: "/nfe-painel", icon: Gauge },
      { label: "Notas recebidas", to: "/nfe-recebidas", icon: FileText },
      { label: "Contabilidade", to: "/contabilidade", icon: FileText },
      { label: "Pendências fiscais", to: "/pendencias-fiscais", icon: FileText },
      { label: "Configuração da NFC-e", to: "/nfce-config", icon: FileText },
      { label: "Fiscal (NCM e CFOP)", to: "/fiscal", icon: FileText },
      { label: "Tributos aproximados", to: "/tributos-aprox", icon: Percent },
      { label: "Impostos por filial", to: "/impostos-filial", icon: Percent },
      { label: "Impostos por nota", to: "/impostos-nota", icon: Percent },
      { label: "Configuração de prefeitura", to: "/prefeitura", icon: Landmark },
      { label: "Simulação de nota", to: "/nfe-simulacao", icon: Calculator },
      { label: "Calculadora IBS/CBS", to: "/calculadora-ibs-cbs", icon: Calculator },
    ],
  },
  {
    label: "Restaurante",
    icon: UtensilsCrossed,
    items: [
      { label: "PDV do restaurante", to: "/salao", icon: ConciergeBell },
      { label: "Delivery", to: "/delivery", icon: Bike },
      { label: "Balança", to: "/balanca", icon: Scale },
      { label: "Painel de senhas", to: "/painel-senhas", icon: Tv },
      { label: "Cozinha", to: "/cozinha", icon: ChefHat },
      { label: "Cardápio e mesas", to: "/cardapio", icon: ClipboardList },
    ],
  },
  {
    label: "Pet shop",
    icon: PawPrint,
    items: [
      { label: "Agenda", to: "/pet-agenda", icon: CalendarClock },
      { label: "Pets e tutores", to: "/pets", icon: PawPrint },
      { label: "Raças", to: "/pet-racas", icon: PawPrint },
      { label: "Ordens de serviço", to: "/pet-os", icon: ClipboardList },
      { label: "Serviços e preços", to: "/pet-servicos", icon: Tag },
      { label: "Profissionais", to: "/pet-profissionais", icon: Scissors },
      { label: "Campos personalizados", to: "/pet-campos", icon: ClipboardList },
      { label: "Contatos", to: "/pet-contatos", icon: MessageCircle },
      { label: "Pacotes", to: "/pet-pacotes", icon: Package },
      { label: "Comissões", to: "/pet-comissoes", icon: Tag },
    ],
  },
  {
    label: "Lava rápido",
    icon: Droplets,
    items: [
      { label: "Agenda", to: "/lava-agenda", icon: CalendarClock },
      { label: "Pátio", to: "/lava-patio", icon: Droplets },
      { label: "Veículos", to: "/lava-veiculos", icon: Car },
      { label: "Serviços e preços", to: "/lava-servicos", icon: Tag },
      { label: "Planos e fidelidade", to: "/lava-planos", icon: Package },
      { label: "Administrar planos e brindes", to: "/lava-planos-admin", icon: Gift },
      { label: "Clientes e fidelidade", to: "/lava-clientes", icon: Users },
      { label: "Insumos", to: "/lava-insumos", icon: PackageOpen },
      { label: "Lavadores e comissões", to: "/lava-lavadores", icon: Users },
      { label: "Avisos ao cliente", to: "/lava-avisos", icon: MessageCircle },
      { label: "WhatsApp automático", to: "/lava-whatsapp", icon: MessageCircle },
    ],
  },
  {
    label: "Hotelaria",
    icon: Hotel,
    items: [
      { label: "Recepção", to: "/hotel-recepcao", icon: ConciergeBell },
      { label: "Mapa de ocupação", to: "/hotel-mapa", icon: LayoutGrid },
      { label: "Reservas", to: "/hotel-reservas", icon: CalendarDays },
      { label: "Hóspedes", to: "/hotel-hospedes", icon: Users },
      { label: "Acomodações", to: "/hotel-acomodacoes", icon: BedDouble },
      { label: "Tarifas", to: "/hotel-tarifas", icon: Tag },
      { label: "Configurações do hotel", to: "/hotel-configuracoes", icon: Settings },
    ],
  },
  {
    label: "Clínica",
    icon: Stethoscope,
    items: [
      { label: "Painel da clínica", to: "/clinica-painel", icon: BarChart3 },
      { label: "Visão por veterinário", to: "/clinica-veterinarios", icon: Users },
      { label: "Prontuário", to: "/clinica-prontuario", icon: Stethoscope },
      { label: "Agenda de exames", to: "/clinica-agenda-exames", icon: CalendarClock },
      { label: "Receitas", to: "/clinica-receitas", icon: ClipboardList },
      { label: "Fiscalização de controlados", to: "/clinica-fiscalizacao", icon: Scale },
      { label: "Internação", to: "/clinica-internacao", icon: BedDouble },
      { label: "Mapa de execuções", to: "/clinica-execucoes", icon: ClipboardList },
      { label: "Boxes de internação", to: "/clinica-boxes", icon: BedDouble },
      { label: "SNGPC", to: "/sngpc", icon: ClipboardList },
      { label: "Exames", to: "/clinica-exames", icon: ClipboardList },
      { label: "Laudos por paciente", to: "/clinica-laudos", icon: ClipboardList },
      { label: "Trabalho sem internet", to: "/clinica-offline", icon: WifiOff },
      { label: "Catálogo de vacinas", to: "/clinica-catalogo", icon: Syringe },
      { label: "Bulário veterinário", to: "/clinica-bulario", icon: BookOpen },
      { label: "Portal do tutor", to: "/clinica-portal", icon: Smartphone },
      { label: "Modelos de exame", to: "/clinica-exames-modelos", icon: FlaskConical },
      { label: "Fila do dia", to: "/clinica-fila", icon: ListOrdered },
      { label: "Painel de vacinas", to: "/clinica-vacinas-painel", icon: Syringe },
      { label: "Reforços de vacina", to: "/clinica-reforcos", icon: MessageCircle },
      { label: "WhatsApp da clínica", to: "/clinica-whatsapp", icon: MessageCircle },
      { label: "Lembretes enviados", to: "/clinica-lembretes", icon: Send },
      { label: "Campanhas WhatsApp", to: "/clinica-campanhas", icon: Send },
      { label: "Internações a cobrar", to: "/clinica-cobrancas", icon: BedDouble },
    ],
  },
  {
    label: "Assistência técnica",
    icon: Wrench,
    items: [
      { label: "Ordens de serviço", to: "/assistencia", icon: Wrench },
      { label: "Técnicos", to: "/tecnicos", icon: IdCard },
    ],
  },
  {
    label: "Locação de equipamentos",
    icon: Hammer,
    items: [
      { label: "Balcão de locação", to: "/locacao-balcao", icon: Receipt },
      { label: "Locações", to: "/locacoes", icon: CalendarClock },
      { label: "Equipamentos", to: "/locacao-equipamentos", icon: Hammer },
      { label: "Estoque de equipamentos", to: "/locacao-estoque", icon: Boxes },
    ],
  },
  {
    label: "Manufatura",
    icon: Factory,
    items: [
      { label: "Listas de materiais", to: "/manufatura-boms", icon: ClipboardList },
      { label: "Ordens de produção", to: "/manufatura-ordens", icon: Factory },
      { label: "Estoque da fábrica", to: "/manufatura-estoque", icon: Warehouse },
      { label: "Apontamento", to: "/manufatura-apontar", icon: ClipboardList },
      { label: "Roteiro e custo por hora", to: "/manufatura-etapas", icon: Calculator },
      { label: "Necessidade de materiais", to: "/manufatura-necessidade", icon: ShoppingCart },
      { label: "Margem por pedido", to: "/manufatura-margem", icon: Percent },
      { label: "Plano de corte", to: "/manufatura-corte", icon: Scissors },
      { label: "Agenda de entregas", to: "/manufatura-agenda", icon: CalendarDays },
    ],
  },
  {
    label: "Relatórios",
    icon: FileText,
    items: [
      { secao: "Gerencial", label: "Relatório do sócio", to: "/relatorio", icon: FileText },
      { secao: "Gerencial", label: "Painel da filial extra", to: "/painel-filial", icon: Gauge },
      { secao: "Gerencial", label: "Auditoria", to: "/auditoria", icon: ShieldCheck },
      { secao: "Comercial", label: "Lucro e margem", to: "/lucro", icon: TrendingUp },
      { secao: "Comercial", label: "Comissões", to: "/relatorio-comissoes", icon: Tag },
      {
        secao: "Estoque",
        label: "Estoque por depósito",
        to: "/relatorio-estoque",
        icon: Warehouse,
      },
      { secao: "Estoque", label: "Giro e curva ABC", to: "/giro-estoque", icon: Gauge },
      { secao: "Estoque", label: "Movimentações", to: "/movimentacoes", icon: ClipboardList },
      { secao: "Estoque", label: "Movimento por tamanho", to: "/movimento-grade", icon: Boxes },
      { secao: "Financeiro", label: "Extrato a receber", to: "/extrato-receber", icon: Wallet },
      { secao: "Financeiro", label: "Fluxo de caixa", to: "/fluxo-caixa", icon: Wallet },
      { secao: "Financeiro", label: "DRE", to: "/dre", icon: TrendingUp },
      {
        secao: "Financeiro",
        label: "Fechamento por operador",
        to: "/fechamento-operador",
        icon: Wallet,
      },
      { secao: "Fiscal", label: "Balanço fiscal", to: "/balanco-fiscal", icon: FileText },
      { secao: "Fiscal", label: "Painel fiscal por loja", to: "/painel-fiscal", icon: Gauge },
      {
        secao: "Assistência técnica",
        label: "Assistência por loja",
        to: "/assistencia-lojas",
        icon: Gauge,
      },
      {
        secao: "Assistência técnica",
        label: "Relatório em PDF",
        to: "/relatorio-assistencia",
        icon: FileText,
      },
      { secao: "Locação", label: "Painel de locação", to: "/painel-locacao", icon: Gauge },
      { secao: "Locação", label: "Relatório em PDF", to: "/relatorio-locacoes", icon: FileText },
      {
        secao: "Pet shop",
        label: "Serviços por profissional",
        to: "/relatorio-pet-profissionais",
        icon: Scissors,
      },
    ],
  },
  {
    label: "Administração",
    icon: ShieldCheck,
    items: [
      { label: "Cadastro da empresa", to: "/empresa", icon: Building2 },
      { label: "Módulos sem CNPJ", to: "/modulos-sem-cnpj", icon: Settings },
      { label: "Impostos da empresa", to: "/impostos", icon: Percent },
      { label: "Regras fiscais por NCM", to: "/fiscal-regras", icon: Scale },
      { label: "Certificado e NFS-e", to: "/certificado-nfse", icon: ShieldCheck },
      { label: "Usuários e perfis", to: "/usuarios", icon: ShieldCheck },
      { label: "Menu da empresa", to: "/menu-personalizado", icon: LayoutGrid },
      { label: "Importação por planilha", to: "/importacao", icon: FileText },
      { label: "Operadores de caixa", to: "/operadores", icon: ShieldCheck },
      { label: "Maquininha (TEF)", to: "/tef", icon: Wallet },
      { label: "Painel da maquininha", to: "/tef-painel", icon: Wallet },

      { label: "Filial extra", to: "/filial-extra", icon: Building2 },
      { label: "Plano e assinatura", to: "/planos", icon: Wallet },
      { label: "Assistente WhatsApp", to: "/assistente-whatsapp", icon: MessageCircle },
      { label: "Shopee", to: "/shopee", icon: ShoppingCart },
      { label: "Vendas Shopee", to: "/shopee-vendas", icon: ShoppingCart },
      { label: "Produtos Shopee", to: "/shopee-produtos", icon: ShoppingCart },
      { label: "Configurações", to: "/configuracoes", icon: Settings },
      { label: "Backup na nuvem", to: "/backup-nuvem", icon: DatabaseBackup },
      { label: "Chamados de suporte", to: "/chamados", icon: MessageCircle },
    ],
  },
];

type Area = { label: string; icon: typeof Gauge; items: Item[] };

/** Áreas principais do trilho lateral; os grupos de ramo (restaurante, pet shop…) viram áreas próprias. */
const AREAS_PRINCIPAIS: Array<{ label: string; icon: typeof Gauge }> = [
  { label: "Início", icon: Home },
  { label: "Catálogo", icon: Tag },
  { label: "Vendas", icon: ShoppingCart },
  { label: "Estoque", icon: Boxes },
  { label: "Notas Fiscais", icon: FileText },
  { label: "Fiscal", icon: Scale },
  { label: "Financeiro", icon: Wallet },
  { label: "Relatórios", icon: BarChart3 },
  { label: "Ajustes", icon: Settings },
];
const AREA_DO_GRUPO: Record<string, string> = {
  "Visão geral": "Início",
  Comercial: "Vendas",
  Logística: "Vendas",
  Estoque: "Estoque",
  Compras: "Estoque",
  Financeiro: "Financeiro",
  Relatórios: "Relatórios",
  Administração: "Ajustes",
};
const AREA_DA_TELA: Record<string, string> = {
  "/produtos": "Catálogo",
  "/precos": "Catálogo",
  "/categorias": "Catálogo",
  "/clientes": "Catálogo",
  "/fornecedores": "Catálogo",
  "/vendedores": "Catálogo",
  "/nfe": "Notas Fiscais",
  "/nfe-painel": "Notas Fiscais",
  "/nfe-recebidas": "Notas Fiscais",
  "/contabilidade": "Notas Fiscais",
  "/pendencias-fiscais": "Notas Fiscais",
  "/nfce-config": "Notas Fiscais",
  // cadastros e regras fiscais reunidos na área Fiscal; emitir e acompanhar notas fica em Notas Fiscais
  "/fiscal": "Fiscal",
  "/fiscal-regras": "Fiscal",
  "/tributos-aprox": "Fiscal",
  "/impostos": "Fiscal",
  "/impostos-filial": "Fiscal",
  "/impostos-nota": "Fiscal",
  "/prefeitura": "Fiscal",
  "/certificado-nfse": "Fiscal",
  "/nfe-simulacao": "Notas Fiscais",
  "/calculadora-ibs-cbs": "Fiscal",
  "/fluxo-caixa": "Financeiro",
};

/** Reorganiza os grupos já filtrados por permissão/módulo nas áreas do trilho, sem criar telas. */
function montarAreas(grupos: Group[]): Area[] {
  const mapa = new Map<string, Area>();
  const ordem: string[] = [];
  const garantir = (label: string, icon: typeof Gauge) => {
    if (!mapa.has(label)) {
      mapa.set(label, { label, icon, items: [] });
      ordem.push(label);
    }
    return mapa.get(label)!;
  };
  for (const g of grupos) {
    for (const item of g.items) {
      const destino = (item.to && AREA_DA_TELA[item.to]) || AREA_DO_GRUPO[g.label] || g.label;
      const base = AREAS_PRINCIPAIS.find((a) => a.label === destino);
      const area = garantir(destino, base?.icon ?? g.icon);
      const secao =
        destino === "Financeiro" && item.to === "/fluxo-caixa"
          ? undefined
          : (item.secao ??
            (AREA_DO_GRUPO[g.label] &&
            g.label !== destino &&
            g.label !== "Comercial" &&
            g.label !== "Visão geral"
              ? g.label
              : undefined));
      const { secao: _antiga, ...resto } = item;
      area.items.push(secao ? { ...resto, secao } : resto);
    }
  }
  const fin = mapa.get("Financeiro");
  if (fin)
    fin.items.sort((a, b) => Number(a.to !== "/fluxo-caixa") - Number(b.to !== "/fluxo-caixa"));
  for (const a of mapa.values()) {
    // itens sem seção primeiro, depois agrupados pela seção
    const semSecao = a.items.filter((i) => !i.secao);
    const secoes = [...new Set(a.items.filter((i) => i.secao).map((i) => i.secao!))];
    a.items = [...semSecao, ...secoes.flatMap((sec) => a.items.filter((i) => i.secao === sec))];
  }
  const principais = AREAS_PRINCIPAIS.map((a) => a.label);
  return [
    ...principais.filter((l) => mapa.has(l)).map((l) => mapa.get(l)!),
    ...ordem.filter((l) => !principais.includes(l)).map((l) => mapa.get(l)!),
  ];
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  /** Área escolhida no topo (null = a da tela atual) e painel lateral visível. */
  const [areaEscolhida, setAreaEscolhida] = useState<string | null>(null);
  const [painelAberto, setPainelAberto] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const { data } = useSessionData();
  const menuSuperior = posicaoMenuEmpresa(data?.empresa) === "superior";
  // Aplica a cor da marca da loja assim que o sistema abre.
  useTemaEmpresa();
  useSincronizacaoOffline();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    try {
      if (localStorage.getItem("ezra:painel-menu") === "fechado") setPainelAberto(false);
    } catch {
      /* sem preferência salva */
    }
  }, []);

  function alternarPainel(aberto: boolean) {
    setPainelAberto(aberto);
    try {
      localStorage.setItem("ezra:painel-menu", aberto ? "aberto" : "fechado");
    } catch {
      /* sem armazenamento: só não guarda a preferência */
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filial = useMemo(
    () => data?.filiais.find((f) => f.id === data?.profile?.filial_id) ?? data?.filiais[0],
    [data],
  );

  /** Motorista puro vê apenas a própria rota. */
  const somenteMotorista = useMemo(() => {
    const roles = data?.roles ?? [];
    return (
      roles.includes("motorista") &&
      !roles.some((r) => ["administrador", "gestor", "logistica"].includes(r))
    );
  }, [data]);

  /** Garçom e cozinha puros só enxergam as telas do salão (o banco também os isola). */
  const somenteSalao = useMemo(() => ehSalaoRestrito(data?.roles ?? []), [data]);
  /** Profissional do pet shop puro só enxerga a própria agenda (o banco também o isola). */
  const somenteProfissional = useMemo(() => ehProfissionalRestrito(data?.roles ?? []), [data]);
  const souVeterinario = (data?.roles ?? []).includes("veterinario");
  /** Quem entra por usuário não mostra o endereço técnico de login: aparece o usuário. */
  const conta = contaParaExibir(data?.user.email, data?.profile);
  const souGestao = (data?.roles ?? []).some((r) => r === "administrador" || r === "gestor");
  const souRecepcao = (data?.roles ?? []).some((r) => r === "vendedor" || r === "caixa");
  /** Manufatura: piloto fechado, só abre por liberação explícita da equipe. */
  const manufatura = manufaturaLiberadaEmpresa(data?.empresa);
  /** Encarregado da oficina puro só enxerga a manufatura (apontamento e ordens liberadas). */
  const somenteProducao =
    (data?.roles ?? []).includes("producao") && (data?.roles ?? []).every((r) => r === "producao");

  /** Equipe Ze Tech: painel das assinaturas dos clientes. */
  const { data: operadorSaas } = useSaasOperador();

  /** Assistência técnica e locação dependem do CNAE informado no cadastro da empresa. */
  const modulos = useModulosCnae();
  /** Obras respeita o ramo ou a liberação explícita da empresa. */
  const empresaMenu = data?.empresa as
    | { ramo_atividade?: string | null; faz_personalizacao?: boolean; modulos_liberados?: string[] }
    | null
    | undefined;
  const ehConstrucao = obrasLiberadasEmpresa(empresaMenu);
  const soAlimentacao = ehEmpresaAlimentacao(
    data?.empresa as { ramo_atividade?: string | null; cnae?: string | null } | null | undefined,
  );
  const soClinica = ehEmpresaSoClinica(
    data?.empresa as
      | {
          ramo_atividade?: string | null;
          cnae?: string | null;
          cnpj?: string | null;
          modulos_sem_cnpj?: string[] | null;
          modulos_liberados?: string[] | null;
        }
      | null
      | undefined,
  );
  const fazPersonalizacao = Boolean(empresaMenu?.faz_personalizacao);
  const gruposLoja = useMemo(
    () =>
      groups
        .filter((g) => {
          if (somenteProducao) return g.label === "Manufatura" && manufatura;
          if (g.label === "Assistência técnica") return modulos.assistencia;
          if (g.label === "Locação de equipamentos") return modulos.locacao;
          if (g.label === "Restaurante") return modulos.restaurante;
          if (g.label === "Pet shop") return modulos.petShopOuClinica;
          if (g.label === "Lava rápido") return modulos.lavarapido;
          if (g.label === "Hotelaria") return modulos.hotelaria;
          if (g.label === "Manufatura")
            return (
              manufatura &&
              (temPerfil(data?.roles ?? [], PERFIS_APONTAMENTO) ||
                temPerfil(data?.roles ?? [], PERFIS_NECESSIDADE))
            );
          // o texto clínico é só do perfil Veterinário (o banco confere de novo)
          if (g.label === "Clínica")
            return modulos.clinica && (souVeterinario || souGestao || souRecepcao);
          if (soAlimentacao && (GRUPOS_FORA_DA_ALIMENTACAO as readonly string[]).includes(g.label))
            return false;
          if (soClinica && (GRUPOS_FORA_DA_CLINICA as readonly string[]).includes(g.label))
            return false;
          return true;
        })
        .map((g) => ({
          ...g,
          items: g.items
            .map((i) =>
              soClinica && i.to === "/estoque-lotes" ? { ...i, label: ROTULO_LOTES_CLINICA } : i,
            )
            .filter((i) => {
              // clínica sem pet shop contratado: da área Pet shop ficam só Pets e tutores e Contatos
              if (g.label === "Pet shop" && !itemPetVisivel(i.to, modulos.petshop)) return false;
              if (
                soAlimentacao &&
                (TELAS_FORA_DA_ALIMENTACAO as readonly string[]).includes(i.to ?? "")
              )
                return false;
              if (soClinica && (TELAS_FORA_DA_CLINICA as readonly string[]).includes(i.to ?? ""))
                return false;
              // transferência só faz sentido com mais de uma loja
              if (soClinica && i.to === "/transferencias" && (data?.filiais.length ?? 0) <= 1)
                return false;
              if (i.to === "/obras" || i.to === "/obra-historico" || i.to === "/clientes-obras")
                return ehConstrucao;
              if (i.to === "/assistencia-lojas" || i.to === "/relatorio-assistencia")
                return modulos.assistencia;
              if (i.to === "/painel-locacao" || i.to === "/relatorio-locacoes")
                return modulos.locacao;
              if (i.to === "/relatorio-pet-profissionais") return modulos.petshop;
              // necessidade de materiais: quem compra (as funções de compras já aceitam estes perfis)
              if (i.to === "/manufatura-necessidade")
                return temPerfil(data?.roles ?? [], PERFIS_NECESSIDADE);
              if (
                i.to === "/manufatura-apontar" ||
                i.to === "/manufatura-corte" ||
                i.to === "/manufatura-agenda"
              )
                return temPerfil(data?.roles ?? [], PERFIS_APONTAMENTO);
              // listas de materiais e ordens são da gestão; o apontamento também é da produção
              if (
                i.to === "/manufatura-boms" ||
                i.to === "/manufatura-ordens" ||
                i.to === "/manufatura-estoque" ||
                i.to === "/manufatura-etapas" ||
                i.to === "/manufatura-margem"
              )
                return temPerfil(data?.roles ?? [], PERFIS_GESTAO_MANUFATURA);
              // administrador e gestor só mantêm o catálogo; o prontuário é do veterinário
              if (
                i.to === "/clinica-prontuario" ||
                i.to === "/clinica-exames" ||
                i.to === "/clinica-laudos" ||
                i.to === "/clinica-offline"
              )
                return souVeterinario;
              if (
                i.to === "/clinica-agenda-exames" ||
                i.to === "/clinica-receitas" ||
                i.to === "/clinica-fiscalizacao"
              )
                return souVeterinario;
              if (i.to === "/clinica-internacao" || i.to === "/clinica-execucoes")
                return souVeterinario;
              // painel da clínica mostra receita: só a gestão; a visão por veterinário serve também ao veterinário
              if (i.to === "/clinica-painel") return souGestao;
              if (i.to === "/clinica-veterinarios") return souGestao || souVeterinario;
              if (i.to === "/clinica-boxes" || i.to === "/sngpc")
                return souVeterinario || souGestao;
              if (i.to === "/clinica-catalogo" || i.to === "/clinica-bulario")
                return souVeterinario || souGestao;
              // portal do tutor: o veterinário libera exames e receitas; recepção e gestão gerenciam os acessos
              if (i.to === "/clinica-portal") return souVeterinario || souGestao || souRecepcao;
              if (i.to === "/usuarios") return podeAbrirUsuarios(data?.roles);
              // o menu da empresa é organizado pela administração
              if (i.to === "/menu-personalizado") return souGestao;
              if (i.to === "/assistente-whatsapp") return souGestao;
              if (i.to === "/shopee" || i.to === "/shopee-vendas" || i.to === "/shopee-produtos")
                return souGestao;
              // as regras fiscais da empresa são da administração
              if (i.to === "/fiscal-regras") return souGestao;
              // o pacote de notas da contabilidade é da administração (o servidor confere de novo)
              if (i.to === "/contabilidade") return souGestao;
              // ajustar os tributos aproximados: administração e financeiro (o banco confere de novo)
              if (i.to === "/tributos-aprox")
                return souGestao || (data?.roles ?? []).includes("financeiro");
              if (i.to === "/backup-nuvem") return (data?.roles ?? []).includes("administrador");
              if (i.to === "/clinica-exames-modelos") return souVeterinario || souGestao;
              // quem chama o tutor: recepção e gestão (o veterinário é perfil restrito)
              if (
                i.to === "/clinica-reforcos" ||
                i.to === "/clinica-cobrancas" ||
                i.to === "/clinica-whatsapp"
              )
                return souGestao || souRecepcao;
              if (i.to === "/clinica-lembretes") return souGestao || souRecepcao || souVeterinario;
              // a recepção registra a fila e o veterinário acompanha e chama o próximo
              if (i.to === "/clinica-campanhas") return souGestao || souVeterinario;
              if (i.to === "/clinica-fila") return souGestao || souRecepcao || souVeterinario;
              if (i.to === "/clinica-vacinas-painel")
                return souGestao || souRecepcao || souVeterinario;
              if (
                i.to === "/personalizacao" ||
                i.to === "/custo-par" ||
                i.to === "/producao" ||
                i.to === "/movimento-grade"
              )
                return fazPersonalizacao;
              return true;
            }),
        })),
    [
      data?.filiais.length,
      modulos.assistencia,
      modulos.locacao,
      modulos.restaurante,
      modulos.petshop,
      modulos.petShopOuClinica,
      modulos.lavarapido,
      modulos.hotelaria,
      modulos.clinica,
      souVeterinario,
      souGestao,
      souRecepcao,
      manufatura,
      somenteProducao,
      data?.roles,
      ehConstrucao,
      fazPersonalizacao,
      soAlimentacao,
      soClinica,
    ],
  );

  /** Telas do restaurante que o perfil pode abrir. */
  const itensSalao = useMemo(() => {
    const roles = data?.roles ?? [];
    const gestao = ehGestaoSalao(roles);
    return [
      { label: "PDV do restaurante", to: "/salao", icon: ConciergeBell },
      { label: "Delivery", to: "/delivery", icon: Bike },
      { label: "Balança", to: "/balanca", icon: Scale },
      { label: "Painel de senhas", to: "/painel-senhas", icon: Tv },
      { label: "Cozinha", to: "/cozinha", icon: ChefHat },
      { label: "Minha agenda", to: "/pet-minha-agenda", icon: CalendarClock },
    ].filter((i) =>
      i.to === "/pet-minha-agenda"
        ? roles.some((r) => r === "profissional" || r === "veterinario")
        : i.to === "/salao" ||
            i.to === "/delivery" ||
            i.to === "/balanca" ||
            i.to === "/painel-senhas"
          ? gestao || roles.some((r) => r === "garcom" || r === "caixa")
          : gestao || roles.includes("cozinha"),
    );
  }, [data]);

  /** Grupo exclusivo da equipe Ze Tech. */
  const grupoZeTech: Group = {
    label: "EZRA",
    icon: LayoutGrid,
    items: [
      { label: "Painel de clientes", to: "/ze-tech", icon: Users },
      { label: "Equipe Ze Tech", to: "/ze-tech-equipe", icon: Users },
      { label: "Tempo real das lojas", to: "/ze-tech-tempo-real", icon: Gauge },
      { label: "Clientes da rede", to: "/ze-tech-clientes", icon: Users },
      { label: "Contrato da clínica", to: "/ze-tech-contratos", icon: Stethoscope },
      { label: "Adicional Shopee", to: "/ze-tech-shopee", icon: ShoppingCart },
      { label: "Backup por cliente", to: "/ze-tech-backups", icon: DatabaseBackup },
      { label: "Restauração de backup", to: "/ze-tech-restauracao", icon: DatabaseBackup },
      { label: "Lojas da rede", to: "/ze-tech-lojas", icon: Building2 },
      { label: "Links de acesso", to: "/ze-tech-links", icon: Link2 },
      { label: "Planos", to: "/ze-tech-planos", icon: Tag },
      { label: "Cobrança das lojas", to: "/ze-tech-cobranca", icon: CircleDollarSign },
      { label: "Contas a pagar", to: "/ze-tech-contas-pagar", icon: Wallet },
      { label: "Notas emitidas", to: "/ze-tech-notas", icon: FileText },
      { label: "Erros do sistema", to: "/ze-tech-erros", icon: Bug },
      { label: "Monitoramento", to: "/ze-tech-monitoramento", icon: Activity },
      { label: "Radar de legislação", to: "/ze-tech-radar", icon: Radar },
      { label: "Propagandas do login", to: "/ze-tech-propagandas", icon: Megaphone },
      { label: "Relatório fiscal", to: "/ze-tech-relatorio-fiscal", icon: Percent },
      { label: "Base fiscal (NCM)", to: "/ze-tech-fiscal", icon: Scale },
      { label: "Assistência técnica", to: "/ze-tech-assistencia", icon: Wrench },
      { label: "Lava rápido", to: "/ze-tech-lava-rapido", icon: Droplets },
      { label: "Bulário veterinário", to: "/ze-tech-bulario", icon: BookOpen },
      { label: "Custo por técnico", to: "/ze-tech-tecnicos", icon: IdCard },
      { label: "Relatórios de assinatura", to: "/ze-tech-relatorios", icon: TrendingUp },
    ],
  };

  /** Dentro da área Ze Tech o menu da loja não aparece; este botão no trilho leva de volta ao sistema normal. */
  const grupoVoltarAoSistema: Group = {
    label: "Sistema da loja",
    icon: Store,
    items: [{ label: "Voltar ao sistema da loja", to: "/dashboard", icon: Store }],
  };

  /** Dentro da área Ze Tech o menu da loja não aparece. */
  const naAreaZeTech = pathname.startsWith("/ze-tech");

  const menu: Group[] = somenteProfissional
    ? [
        {
          label: rotuloAreaProfissional(modulos.clinica, modulos.petshop),
          icon: modulos.clinica && !modulos.petshop ? Stethoscope : PawPrint,
          items: [
            { label: "Minha agenda", to: "/pet-minha-agenda", icon: CalendarClock },
            ...(modulos.clinica
              ? [
                  { label: "Fila do dia", to: "/clinica-fila", icon: ListOrdered },
                  { label: "Internação", to: "/clinica-internacao", icon: BedDouble },
                  { label: "Mapa de execuções", to: "/clinica-execucoes", icon: ClipboardList },
                ]
              : []),
            ...(souVeterinario && modulos.clinica
              ? [
                  { label: "Prontuário", to: "/clinica-prontuario", icon: Stethoscope },
                  { label: "Raças", to: "/pet-racas", icon: PawPrint },
                  { label: "Visão por veterinário", to: "/clinica-veterinarios", icon: Users },
                  { label: "Agenda de exames", to: "/clinica-agenda-exames", icon: CalendarClock },
                  { label: "Receitas", to: "/clinica-receitas", icon: ClipboardList },
                  {
                    label: "Fiscalização de controlados",
                    to: "/clinica-fiscalizacao",
                    icon: Scale,
                  },
                  { label: "Boxes de internação", to: "/clinica-boxes", icon: BedDouble },
                  { label: "SNGPC", to: "/sngpc", icon: ClipboardList },
                  { label: "Exames", to: "/clinica-exames", icon: ClipboardList },
                  { label: "Laudos por paciente", to: "/clinica-laudos", icon: ClipboardList },
                  { label: "Trabalho sem internet", to: "/clinica-offline", icon: WifiOff },
                  { label: "Catálogo de vacinas", to: "/clinica-catalogo", icon: Syringe },
                  { label: "Bulário veterinário", to: "/clinica-bulario", icon: BookOpen },
                  { label: "Portal do tutor", to: "/clinica-portal", icon: Smartphone },
                  { label: "Modelos de exame", to: "/clinica-exames-modelos", icon: FlaskConical },
                ]
              : []),
          ],
        },
      ]
    : somenteSalao
      ? [{ label: "Restaurante", icon: UtensilsCrossed, items: itensSalao }]
      : somenteMotorista
        ? [
            {
              label: "Minha rota",
              icon: Truck,
              items: [{ label: "Minhas entregas", to: "/motorista", icon: IdCard }],
            },
          ]
        : operadorSaas
          ? naAreaZeTech
            ? [grupoZeTech, grupoVoltarAoSistema]
            : [...gruposLoja, grupoZeTech]
          : gruposLoja;

  useEffect(() => {
    if (somenteMotorista && pathname !== "/motorista") {
      navigate({ to: "/motorista", replace: true });
    }
  }, [somenteMotorista, pathname, navigate]);

  useEffect(() => {
    const permitidas = [
      "/pet-minha-agenda",
      ...(souVeterinario ? ["/pet-racas"] : []),
      "/clinica-prontuario",
      "/clinica-atendimento",
      "/clinica-catalogo",
      "/clinica-bulario",
      "/clinica-portal",
      "/clinica-exames-modelos",
      "/clinica-exames",
      "/clinica-laudos",
      "/clinica-offline",
      "/clinica-vacinas",
      "/clinica-cartao",
      "/clinica-documento",
      "/clinica-ficha",
      "/clinica-internacao",
      "/clinica-internacao-historico",
      "/clinica-execucoes",
      "/clinica-boxes",
      "/clinica-fila",
      "/clinica-veterinarios",
      "/clinica-agenda-exames",
      "/clinica-receitas",
      "/clinica-fiscalizacao",
      "/sngpc",
    ];
    if (
      somenteProfissional &&
      !permitidas.some((p) => pathname === p || pathname.startsWith(p + "/"))
    ) {
      navigate({ to: "/pet-minha-agenda", replace: true });
    }
  }, [somenteProfissional, souVeterinario, pathname, navigate]);

  useEffect(() => {
    if (!somenteSalao || itensSalao.length === 0) return;
    if (!itensSalao.some((i) => i.to === pathname)) {
      navigate({ to: itensSalao[0]!.to as "/salao", replace: true });
    }
  }, [somenteSalao, itensSalao, pathname, navigate]);

  const areasBase = useMemo(() => montarAreas(menu), [menu]);
  // A personalização da empresa só vale no menu completo (não no do motorista, do salão, do profissional, da produção nem da equipe Ze Tech).
  const { data: configMenu } = useMenuPersonalizado();
  const menuPersonalizavel =
    !somenteMotorista && !somenteSalao && !somenteProfissional && !somenteProducao && !naAreaZeTech;
  const areas = useMemo(
    () =>
      menuPersonalizavel
        ? aplicarMenuPersonalizado<Item, Area>(
            areasBase,
            configMenu,
            (nome) => ({ label: nome, icon: LayoutGrid, items: [] }),
            // na empresa com clínica, Serviços e preços e Profissionais não saem do menu (a clínica depende deles)
            essenciaisDoMenu(modulos.clinica),
          )
        : areasBase,
    [areasBase, configMenu, menuPersonalizavel, modulos.clinica],
  );
  const areaAtual =
    areas.find((a) =>
      a.items.some((i) => i.to && (pathname === i.to || pathname.startsWith(i.to + "/"))),
    )?.label ?? areas[0]?.label;
  useEffect(() => {
    setAreaEscolhida(null);
  }, [pathname]);
  const areaAberta = areas.find((a) => a.label === (areaEscolhida ?? areaAtual)) ?? areas[0];
  const mostrarPainel = painelAberto && (areaAberta?.items.length ?? 0) > 1;

  function clicarArea(area: Area) {
    const unica = area.items.length === 1 && area.items[0]?.to;
    if (unica) {
      setAreaEscolhida(area.label);
      navigate({ to: unica as "/dashboard" });
      return;
    }
    setAreaEscolhida(area.label);
    alternarPainel(true);
    if (window.matchMedia("(max-width: 1023px)").matches) setMobileOpen(true);
  }

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (pathname === "/frente-caixa") return <>{children}</>;

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-50">
        <header className="flex h-16 items-center gap-2 border-b border-border bg-card/90 px-4 backdrop-blur">
          <Link
            to="/dashboard"
            aria-label="Início"
            className="grid size-10 shrink-0 place-items-center"
          >
            <LogoEmpresa />
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={() => {
              if (window.matchMedia("(max-width: 1023px)").matches) setMobileOpen(!mobileOpen);
              else alternarPainel(!painelAberto);
            }}
            aria-label={mostrarPainel || mobileOpen ? "Recolher submenus" : "Mostrar submenus"}
            title={mostrarPainel || mobileOpen ? "Recolher submenus" : "Mostrar submenus"}
          >
            <Menu className="size-5 lg:hidden" />
            {mostrarPainel ? (
              <PanelLeftClose className="hidden size-5 lg:block" />
            ) : (
              <PanelLeftOpen className="hidden size-5 lg:block" />
            )}
          </Button>

          <Button
            variant="outline"
            onClick={() => setSearchOpen(true)}
            className="flex h-9 min-w-0 flex-1 justify-start gap-2 border-input bg-background px-3 text-sm text-muted-foreground sm:max-w-md"
          >
            <Search className="size-4" />
            <span className="truncate">Buscar cliente, produto, obra…</span>
            <kbd className="ml-auto hidden rounded border border-border px-1.5 py-0.5 text-[10px] sm:block">
              Ctrl K
            </kbd>
          </Button>

          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            {data?.user.id && data?.empresa?.id && (
              <AtalhosMenu
                key={`${data.user.id}:${data.empresa.id}`}
                usuario={data.user.id}
                empresa={data.empresa.id}
                roles={data.roles}
                telas={areas.flatMap((area) =>
                  area.items.flatMap((item) =>
                    item.to && !item.soon ? [{ to: item.to, label: item.label }] : [],
                  ),
                )}
              />
            )}
            <div className="hidden items-center gap-2 rounded-md border border-border bg-secondary px-2.5 py-1.5 md:flex">
              <Building2 className="size-3.5 text-muted-foreground" />
              <div className="leading-tight">
                <p className="max-w-[10rem] truncate text-xs font-semibold">
                  {data?.empresa?.nome_fantasia ?? data?.empresa?.razao_social ?? "Empresa"}
                </p>
                <p className="text-[10px] text-muted-foreground">{filial?.nome ?? "Filial"}</p>
              </div>
              <ChevronDown className="size-3 text-muted-foreground" />
            </div>

            <NotificationsMenu telas={menu.flatMap((g) => g.items.map((i) => i.to ?? ""))} />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-secondary">
                  <Avatar className="size-8">
                    <AvatarFallback className="bg-primary text-xs text-primary-foreground">
                      {initials(data?.profile?.nome ?? conta)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden text-left leading-tight sm:block">
                    <p className="max-w-[9rem] truncate text-xs font-semibold">
                      {data?.profile?.nome || conta}
                    </p>
                    <p className="text-[10px] capitalize text-muted-foreground">
                      {data?.roles[0] ?? "usuário"}
                    </p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate">{conta}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="flex flex-wrap gap-1 px-2 py-1.5">
                  {(data?.roles ?? []).map((r) => (
                    <Badge key={r} variant="secondary" className="capitalize">
                      {r}
                    </Badge>
                  ))}
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/configuracoes">
                    <Settings className="mr-2 size-4" /> Configurações
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={signOut}>
                  <LogOut className="mr-2 size-4" /> Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        {menuSuperior && (
          <div className="bg-rail px-2 sm:px-4">
            <AreasSuperiores
              areas={areas}
              atual={areaAtual}
              aberta={mostrarPainel || mobileOpen ? areaAberta?.label : undefined}
              aoSelecionar={(label) => {
                const area = areas.find((item) => item.label === label);
                if (area) clicarArea(area);
              }}
            />
          </div>
        )}
      </div>
      <div
        className={cn(
          "flex min-w-0",
          menuSuperior ? "min-h-[calc(100dvh-7rem)]" : "min-h-[calc(100dvh-4rem)]",
        )}
      >
        {mobileOpen && (
          <Button
            variant="ghost"
            aria-label="Fechar menu"
            className={cn(
              "fixed inset-x-0 bottom-0 z-40 h-auto w-full rounded-none bg-foreground/40 hover:bg-foreground/40 lg:hidden",
              menuSuperior ? "top-28" : "top-16",
            )}
            onClick={() => setMobileOpen(false)}
          />
        )}
        <aside
          aria-label="Submenus da área"
          className={cn(
            "fixed bottom-0 left-0 z-40 flex min-h-0 shrink-0 transition-transform motion-reduce:transition-none lg:sticky lg:self-start lg:translate-x-0",
            menuSuperior
              ? "top-28 lg:top-28 lg:h-[calc(100dvh-7rem)]"
              : "top-16 lg:top-16 lg:h-[calc(100dvh-4rem)]",
            mobileOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          {!menuSuperior && (
            <nav
              aria-label="Áreas do sistema"
              className="menu-scroll flex min-h-0 w-[5.25rem] shrink-0 flex-col items-center gap-1 bg-rail px-1.5 py-3 text-rail-foreground"
            >
              {areas.map((area) => (
                <Button
                  key={area.label}
                  variant="ghost"
                  onClick={() => clicarArea(area)}
                  aria-current={area.label === areaAtual ? "page" : undefined}
                  aria-expanded={area.label === areaAberta?.label && mostrarPainel}
                  title={area.label}
                  className={cn(
                    "h-auto min-h-14 w-full shrink-0 flex-col gap-1 whitespace-normal px-1 py-2 text-[10.5px] text-rail-foreground hover:bg-rail-foreground/10 hover:text-rail-foreground",
                    area.label === areaAtual &&
                      "bg-rail-active text-rail-active-foreground hover:bg-rail-active hover:text-rail-active-foreground",
                  )}
                >
                  <area.icon className="size-5" />
                  <span className="w-full break-words text-center">{area.label}</span>
                </Button>
              ))}
            </nav>
          )}
          {areaAberta && (mostrarPainel || mobileOpen) && (
            <div className="flex h-full min-h-0 w-56 min-w-0 flex-col overflow-hidden border-r border-border bg-card text-card-foreground">
              <div className="flex h-16 shrink-0 items-center gap-2 border-b border-border px-4">
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-bold">{areaAberta.label}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {(
                      data?.empresa?.nome_fantasia ||
                      data?.empresa?.razao_social ||
                      "EZRA ERP"
                    ).slice(0, 28)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="ml-auto shrink-0 lg:hidden"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Fechar submenus"
                >
                  <X className="size-4" />
                </Button>
              </div>
              <ul
                aria-label={`Opções de ${areaAberta.label}`}
                tabIndex={0}
                className="menu-scroll min-h-0 flex-1 space-y-0.5 px-2 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                {areaAberta.items.map((item, i) => (
                  <li key={`${item.secao ?? ""}-${item.to ?? item.label}`}>
                    {item.secao && item.secao !== areaAberta.items[i - 1]?.secao ? (
                      <p className="px-2 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                        {item.secao}
                      </p>
                    ) : null}
                    {item.to && !item.soon ? (
                      <Link
                        to={item.to}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground/80 transition-colors hover:bg-menta hover:text-foreground"
                        activeProps={{
                          className: "bg-jade text-jade-foreground font-semibold hover:bg-jade",
                        }}
                      >
                        <item.icon className="size-4 shrink-0" />
                        {item.label}
                      </Link>
                    ) : (
                      <span className="flex cursor-not-allowed items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-muted-foreground">
                        <item.icon className="size-4 shrink-0" />
                        {item.label}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p className="shrink-0 border-t border-border px-4 py-2 text-[10px] text-muted-foreground">
                Desenvolvido por EZRA
              </p>
            </div>
          )}
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <MenuBaseContext.Provider value={areasBase}>{children}</MenuBaseContext.Provider>
          </main>
        </div>
      </div>

      <GlobalSearch
        open={searchOpen}
        onOpenChange={setSearchOpen}
        telas={menu.flatMap((g) =>
          g.items
            .filter((i) => i.to && !i.soon)
            .map((i) => ({ label: i.label, to: i.to as string, grupo: g.label })),
        )}
        veClinica={menu.some((g) => g.label === "Pet shop" || g.label === "Clínica")}
      />
    </div>
  );
}
