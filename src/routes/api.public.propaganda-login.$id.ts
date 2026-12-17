import { createFileRoute } from "@tanstack/react-router";

// Imagem de uma propaganda da tela de login: GET /api/public/propaganda-login/{id}.
// É pública de propósito (a tela de login não tem sessão) e só entrega a imagem de anúncio
// ligado e dentro do período; qualquer outro id responde 404.
export const Route = createFileRoute("/api/public/propaganda-login/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(params.id))
          return new Response("Não encontrado", { status: 404 });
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
    },
  },
});
