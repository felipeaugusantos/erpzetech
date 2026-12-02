import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/lib/auth-sem-contador";
import { criarLimitador } from "@/lib/monitoramento";
import { gtinValido, interpretarCosmos, type ProdutoGtin } from "@/lib/gtin";

// cada consulta gasta a cota do Cosmos: limite por usuário
const podeConsultarGtin = criarLimitador(30, 60_000);

export type ResultadoGtin =
  | { status: "ok"; produto: ProdutoGtin }
  | { status: "nao_encontrado" | "sem_token" | "limite" | "invalido" | "erro" };

/**
 * Busca nome, marca e NCM de um código de barras no Cosmos (Bluesoft).
 * O token fica só no servidor (COSMOS_TOKEN); COSMOS_USER_AGENT é opcional.
 */
export const consultarGtin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { gtin: string }) => ({ gtin: String(d?.gtin ?? "").trim() }))
  .handler(async ({ data, context }): Promise<ResultadoGtin> => {
    if (!gtinValido(data.gtin)) return { status: "invalido" };
    if (!podeConsultarGtin(String(context.userId))) return { status: "limite" };
    const token = process.env["COSMOS_TOKEN"];
    if (!token) return { status: "sem_token" };
    try {
      const r = await fetch(`https://api.cosmos.bluesoft.com.br/gtins/${data.gtin}.json`, {
        headers: {
          "X-Cosmos-Token": token,
          "Content-Type": "application/json",
          // O Cosmos pode exigir o User-Agent exibido junto com o token da conta.
          "User-Agent": process.env["COSMOS_USER_AGENT"] || "Cosmos-API-Request",
        },
        signal: AbortSignal.timeout(8000),
      });
      if (r.status === 404) return { status: "nao_encontrado" };
      if (r.status === 429) return { status: "limite" };
      if (!r.ok) return { status: "erro" };
      const produto = interpretarCosmos(await r.json());
      return produto ? { status: "ok", produto } : { status: "nao_encontrado" };
    } catch {
      return { status: "erro" };
    }
  });
