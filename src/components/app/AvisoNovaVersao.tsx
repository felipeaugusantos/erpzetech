import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EVENTO_ATUALIZACAO, aplicarNovaVersao, atualizacaoPendente } from "@/lib/pwa";
import { NOVIDADES } from "@/lib/novidades";

export function AvisoNovaVersao() {
  const [pendente, setPendente] = useState(false);
  const [oculto, setOculto] = useState(false);
  const [verTudo, setVerTudo] = useState(false);
  const [atualizando, setAtualizando] = useState(false);

  useEffect(() => {
    setPendente(atualizacaoPendente());
    const ao = () => {
      setPendente(true);
      setOculto(false);
    };
    window.addEventListener(EVENTO_ATUALIZACAO, ao);
    return () => window.removeEventListener(EVENTO_ATUALIZACAO, ao);
  }, []);

  if (!pendente || oculto) return null;
  const lista = verTudo ? NOVIDADES : NOVIDADES.slice(0, 1);

  return (
    <div
      role="dialog"
      aria-label="Nova versão disponível"
      className="fixed bottom-4 right-4 z-[60] w-[min(24rem,calc(100vw-2rem))] rounded-xl border bg-background p-4 shadow-lg"
    >
      <div className="flex items-center gap-2 font-semibold">
        <Sparkles className="size-4 shrink-0 text-primary" />
        Nova versão do ERP Ze Tech disponível
      </div>
      <div className="mt-3 max-h-64 space-y-3 overflow-y-auto text-sm">
        {lista.map((n) => (
          <div key={n.versao}>
            <p className="text-xs text-muted-foreground">
              Versão {n.versao} · {n.data.split("-").reverse().join("/")}
            </p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {n.itens.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {NOVIDADES.length > 1 && !verTudo && (
        <button
          type="button"
          className="mt-2 text-xs text-primary underline"
          onClick={() => setVerTudo(true)}
        >
          Ver todas as novidades
        </button>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        Você pode continuar trabalhando; nada do que está fazendo será perdido até atualizar.
      </p>
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={() => setOculto(true)}>
          Depois
        </Button>
        <Button
          size="sm"
          disabled={atualizando}
          onClick={() => {
            setAtualizando(true);
            void aplicarNovaVersao();
          }}
        >
          {atualizando ? "Atualizando…" : "Atualizar agora"}
        </Button>
      </div>
    </div>
  );
}
