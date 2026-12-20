import { createFileRoute } from "@tanstack/react-router";

// Retorno da autorização da loja na Shopee. O estado assinado amarra a loja à empresa e ao usuário que iniciou.
export const Route = createFileRoute("/api/public/shopee/retorno")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const destino = (q: string) => Response.redirect(`${url.origin}/shopee?${q}`, 302);
        const code = url.searchParams.get("code") ?? "";
        const shopId = Number(url.searchParams.get("shop_id"));
        const estado = url.searchParams.get("estado") ?? "";
        if (!/^[A-Za-z0-9]{8,128}$/.test(code) || !Number.isSafeInteger(shopId) || shopId <= 0)
          return destino("shopee=erro");
        try {
          const { credenciaisShopee, concluirAutorizacao } =
            await import("@/lib/shopee-api.server");
          const { lerEstado } = await import("@/lib/shopee-api");
          const dono = await lerEstado(credenciaisShopee().chave, estado);
          if (!dono) return destino("shopee=expirado");
          await concluirAutorizacao({ code, shopId, ...dono });
          return destino("shopee=conectada");
        } catch (e) {
          console.error(`[shopee] retorno: ${e instanceof Error ? e.message : String(e)}`);
          return destino("shopee=erro");
        }
      },
    },
  },
});
