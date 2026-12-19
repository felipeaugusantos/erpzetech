import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MessageCircle, Pause, Play } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import {
  SEGUNDOS_POR_PROPAGANDA,
  enderecoDaImagem,
  type TipoDeContagem,
} from "@/lib/propagandas-login";

type Propaganda = { id: string; titulo: string; link: string | null; imagem_caminho: string };

/** Avisa o servidor de uma exibição ou de um clique; falha aqui nunca atrapalha o login. */
function contar(id: string, tipo: TipoDeContagem) {
  void fetch(`/api/public/propaganda-login/${id}`, {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tipo }),
  }).catch(() => undefined);
}

/**
 * Espaço de destaque da tela de login. Mostra, em rodízio, as propagandas que a equipe Ze Tech
 * cadastrou e que estão no período; sem nenhuma no ar, divulga um adicional do próprio sistema.
 */
export function BannerLogin() {
  const { data } = useQuery({
    queryKey: ["login-propagandas"],
    // Sempre confere de novo ao abrir: anúncio desligado ou vencido sai na hora.
    staleTime: 0,
    retry: false,
    queryFn: async (): Promise<Propaganda[]> => {
      // O banco só devolve o que está ligado e dentro do período.
      const { data: linhas, error } = await supabase
        .from("login_propagandas")
        .select("id, titulo, link, imagem_caminho")
        .order("ordem")
        .order("created_at");
      if (error) throw error;
      return linhas ?? [];
    },
  });
  // O navegador guarda a última consulta; só a usa depois de montar, para a primeira tela
  // desenhada ser igual à que veio do servidor.
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);
  const propagandas = montado ? (data ?? []) : [];
  return (
    <aside className="hidden p-8 lg:flex">
      {propagandas.length > 0 ? <Rodizio propagandas={propagandas} /> : <BannerPadrao />}
    </aside>
  );
}

function Rodizio({ propagandas }: { propagandas: Propaganda[] }) {
  const [indice, setIndice] = useState(0);
  const [rodando, setRodando] = useState(false);
  const total = propagandas.length;

  // Decidido depois de montar: quem pede menos movimento vê o primeiro anúncio parado.
  useEffect(() => {
    setRodando(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    if (!rodando || total < 2) return;
    const id = setInterval(() => setIndice((i) => (i + 1) % total), SEGUNDOS_POR_PROPAGANDA * 1000);
    return () => clearInterval(id);
  }, [rodando, total]);

  const atual = propagandas[indice % total];
  const idAtual = atual?.id;
  // Cada anúncio conta uma exibição por abertura da tela, e só com a aba à vista: o rodízio
  // voltando ao mesmo anúncio não conta de novo.
  const contadas = useRef(new Set<string>());
  useEffect(() => {
    if (!idAtual) return;
    const registrar = () => {
      if (document.visibilityState !== "visible" || contadas.current.has(idAtual)) return;
      contadas.current.add(idAtual);
      contar(idAtual, "exibicao");
    };
    registrar();
    document.addEventListener("visibilitychange", registrar);
    return () => document.removeEventListener("visibilitychange", registrar);
  }, [idAtual]);
  if (!atual) return <BannerPadrao />;
  const imagem = (
    <img
      src={enderecoDaImagem(atual.id, atual.imagem_caminho)}
      alt={atual.titulo}
      className="absolute inset-0 size-full object-cover"
    />
  );
  return (
    <section
      aria-label="Publicidade"
      className="relative flex-1 overflow-hidden rounded-xl bg-sidebar"
    >
      {atual.link ? (
        <a
          href={atual.link}
          target="_blank"
          rel="noopener noreferrer sponsored"
          onClick={() => contar(atual.id, "clique")}
          onAuxClick={(e) => e.button === 1 && contar(atual.id, "clique")}
          className="absolute inset-0"
        >
          {imagem}
        </a>
      ) : (
        imagem
      )}
      <span className="absolute left-4 top-4 rounded bg-sidebar/80 px-2 py-1 text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground">
        Publicidade
      </span>
      {total > 1 && (
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-sidebar/80 px-3 py-2">
          <button
            type="button"
            onClick={() => setRodando((r) => !r)}
            className="text-sidebar-foreground"
            aria-label={rodando ? "Pausar propagandas" : "Continuar propagandas"}
          >
            {rodando ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
          {propagandas.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setIndice(i);
                setRodando(false);
              }}
              aria-label={`Mostrar propaganda ${i + 1} de ${total}`}
              aria-current={i === indice % total}
              className={`size-2.5 rounded-full ${i === indice % total ? "bg-sidebar-primary" : "bg-sidebar-foreground/40"}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function BannerPadrao() {
  return (
    <a
      href="https://wa.me/5516988547561?text=Quero%20saber%20do%20Assistente%20WhatsApp"
      target="_blank"
      rel="noopener noreferrer"
      className="relative flex flex-1 flex-col justify-center overflow-hidden rounded-xl bg-sidebar p-12 text-sidebar-foreground"
    >
      <div className="absolute -right-24 -top-24 size-96 rounded-full bg-sidebar-primary/20" />
      <div className="absolute -bottom-32 right-24 size-80 rounded-full bg-sidebar-primary/10" />
      <div className="relative max-w-lg">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sidebar-foreground/70">
          Novidade no sistema
        </p>
        <MessageCircle className="mt-6 size-12 text-sidebar-primary" />
        <h2 className="mt-4 font-display text-4xl font-bold leading-tight">
          Lembretes automáticos pelo WhatsApp
        </h2>
        <p className="mt-4 text-lg text-sidebar-foreground/80">
          Seus clientes recebem avisos de vacinas, consultas e retornos sem você precisar digitar
          nada.
        </p>
        <span className="mt-8 inline-block rounded-md bg-sidebar-primary px-6 py-3 font-semibold text-sidebar-primary-foreground">
          Quero conhecer
        </span>
        <p className="mt-10 text-xs text-sidebar-foreground/50">Adicional na mensalidade.</p>
      </div>
    </a>
  );
}
