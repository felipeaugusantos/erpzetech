import { createFileRoute } from "@tanstack/react-router";

import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

// Rotina diária do radar de legislação: POST /api/public/hooks/radar-legislacao (com o segredo do cron).
// Lê as fontes oficiais do MAPA e da NF-e, registra as publicações novas e abre os chamados. Repetir é seguro.
export const Route = createFileRoute("/api/public/hooks/radar-legislacao")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const negado = await authenticateCronRequest(request);
        if (negado) return negado;
        try {
          const { rodarRadar } = await import("@/lib/radar-legislacao.server");
          const resumo = await rodarRadar("agendada");
          return Response.json({
            fontes: resumo.fontes.map((f) => ({
              id: f.id,
              lidos: f.lidos,
              novos: f.novos,
              erro: !!f.erro,
            })),
            chamadosAbertos: resumo.chamadosAbertos,
            chamadosComFalha: resumo.chamadosComFalha,
          });
        } catch (e) {
          console.error("[radar] falha na rodada diária", e);
          return Response.json({ erro: "Falha na rodada do radar" }, { status: 500 });
        }
      },
    },
  },
});
