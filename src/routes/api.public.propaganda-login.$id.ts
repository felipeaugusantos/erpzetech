import { createFileRoute } from "@tanstack/react-router";

// Imagem de uma propaganda da tela de login: GET /api/public/propaganda-login/{id}.
// É pública de propósito (a tela de login não tem sessão) e só entrega a imagem de anúncio
// ligado e dentro do período; qualquer outro id responde 404.
// POST na mesma rota soma uma exibição ou um clique ({ "tipo": "exibicao" | "clique" }). Também é
// público (o login não tem sessão): não devolve dado nenhum e o banco só conta anúncio no ar, uma
// vez por visitante (rede), por anúncio e por dia; repetir a chamada não soma de novo.
const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/api/public/propaganda-login/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!ID.test(params.id)) return new Response("Não encontrado", { status: 404 });
        try {
          const { imagemDaPropagandaNoAr } = await import("@/lib/propagandas-login.server");
          const imagem = await imagemDaPropagandaNoAr(params.id);
          if (!imagem) return new Response("Não encontrado", { status: 404 });
          return new Response(imagem, {
            headers: {
              "Content-Type": imagem.type || "image/jpeg",
              "Cache-Control": "public, max-age=600",
              "X-Content-Type-Options": "nosniff",
            },
          });
        } catch (e) {
          console.error("[propagandas] falha ao entregar a imagem", e);
          return new Response("Não encontrado", { status: 404 });
        }
      },
      POST: async ({ params, request }) => {
        try {
          const corpo: unknown = await request.json();
          const tipo =
            typeof corpo === "object" && corpo !== null && "tipo" in corpo ? corpo.tipo : null;
          if (ID.test(params.id) && (tipo === "exibicao" || tipo === "clique")) {
            const { registrarContagem } = await import("@/lib/propagandas-login.server");
            const { ipDoCliente } = await import("@/lib/ip-cliente");
            await registrarContagem(params.id, tipo, ipDoCliente(request.headers));
          }
        } catch {
          // corpo inválido: nada a contar
        }
        return new Response(null, { status: 204 });
      },
    },
  },
});
