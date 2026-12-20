import { brl } from "@/lib/format";
import { FAIXAS_AGING, montarAging, type TituloAging } from "@/lib/aging-receber";

export function AgingReceber({ titulos, hoje }: { titulos: TituloAging[]; hoje: string }) {
  const aging = montarAging(titulos, hoje);
  const total = FAIXAS_AGING.reduce((s, f) => s + aging[f.id].total, 0);
  if (total <= 0) return null;
  return (
    <div className="panel mb-4 p-4">
      <p className="mb-3 text-sm font-semibold">Inadimplência por atraso</p>
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {FAIXAS_AGING.map((f) => {
          const v = aging[f.id];
          const pct = total > 0 ? Math.round((v.total / total) * 100) : 0;
          return (
            <div key={f.id} className="min-w-0 rounded-md border p-3">
              <p className="text-xs text-muted-foreground">{f.label}</p>
              <p className="text-numeric font-semibold">{brl(v.total)}</p>
              <p className="text-xs text-muted-foreground">
                {v.qtd} conta(s) · {pct}%
              </p>
              <div className="mt-2 h-1.5 rounded bg-muted">
                <div
                  className={
                    f.id === "a_vencer"
                      ? "h-1.5 rounded bg-primary"
                      : "h-1.5 rounded bg-destructive"
                  }
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
