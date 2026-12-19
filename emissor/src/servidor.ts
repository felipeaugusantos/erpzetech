/**
 * API HTTP do emissor. Imita o formato da ACBr API que o ERP já lê (id, status, chave, autorizacao.*),
 * então o ERP troca só o endereço. Autenticação: Authorization: Bearer <EMISSOR_TOKEN>.
 */
import { timingSafeEqual } from "node:crypto";
import { type IncomingMessage, type Server, type ServerResponse, createServer } from "node:http";
import { chaveValida, cnpjDaChave } from "./chave.ts";
import type { Ambiente, MotorFiscal, Resultado } from "./motor.ts";
import { payloadParaXml } from "./xml.ts";

export type OpcoesServidor = {
  motor: MotorFiscal;
  token: string;
  /** Ambientes que este emissor aceita. Em produção real só entra "producao" quando você decidir. */
  ambientesPermitidos: Ambiente[];
  registrar?: (evento: string, detalhe: Record<string, unknown>) => void;
  /** Guarda o XML enviado/retornado (retenção de 5 anos). */
  guardar?: (chave: string, tipo: string, conteudo: string) => void;
};

const LIMITE_CORPO = 2 * 1024 * 1024;

function resposta(res: ServerResponse, status: number, corpo: unknown): void {
  const texto = JSON.stringify(corpo);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(texto),
  });
  res.end(texto);
}

function lerCorpo(req: IncomingMessage): Promise<unknown> {
  return new Promise((ok, falha) => {
    const partes: Buffer[] = [];
    let total = 0;
    req.on("data", (p: Buffer) => {
      total += p.length;
      if (total > LIMITE_CORPO) {
        falha(new Error("Corpo da requisição grande demais."));
        req.destroy();
        return;
      }
      partes.push(p);
    });
    req.on("end", () => {
      const texto = Buffer.concat(partes).toString("utf8");
      if (!texto) return ok({});
      try {
        ok(JSON.parse(texto));
      } catch {
        falha(new Error("Corpo da requisição não é JSON."));
      }
    });
    req.on("error", falha);
  });
}

export function tokenConfere(recebido: string, esperado: string): boolean {
  const a = Buffer.from(recebido);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Formato de retorno parecido com o da ACBr API (campos que o ERP lê). */
export function paraFormatoAcbrApi(r: Resultado) {
  return {
    id: r.chave,
    status: r.status,
    chave: r.chave,
    motivo_status: r.motivo,
    autorizacao: {
      numero_protocolo: r.protocolo,
      codigo_status: r.codigo_status,
      motivo_status: r.motivo,
    },
  };
}

export function criarServidor(o: OpcoesServidor): Server {
  const registrar = o.registrar ?? (() => undefined);
  const ambienteDe = (v: unknown): Ambiente => (v === "producao" ? "producao" : "homologacao");
  const exigirAmbiente = (a: Ambiente) => {
    if (!o.ambientesPermitidos.includes(a)) {
      throw Object.assign(new Error(`Este emissor não está liberado para ${a}.`), { http: 403 });
    }
  };

  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://emissor.local");
      if (req.method === "GET" && url.pathname === "/saude")
        return resposta(res, 200, { ok: true });

      const auth = String(req.headers["authorization"] ?? "");
      if (!auth.startsWith("Bearer ") || !tokenConfere(auth.slice(7), o.token)) {
        return resposta(res, 401, { erro: "Não autorizado." });
      }

      if (req.method === "POST" && url.pathname === "/nfe") {
        const corpo = (await lerCorpo(req)) as {
          ambiente?: string;
          infNFe?: Record<string, unknown>;
        };
        const ambiente = ambienteDe(corpo.ambiente);
        exigirAmbiente(ambiente);
        const nota = payloadParaXml(corpo);
        o.guardar?.(nota.chave, "enviado.xml", nota.xml);
        const r = await o.motor.enviar(nota);
        registrar("enviar", { chave: nota.chave, status: r.status, cStat: r.codigo_status });
        if (r.xml) o.guardar?.(nota.chave, "retorno.xml", r.xml);
        return resposta(res, 200, paraFormatoAcbrApi(r));
      }

      const chaveRota = /^\/nfe\/([0-9A-Z]{44})(\/cancelamento)?$/.exec(url.pathname);
      if (chaveRota) {
        const chave = chaveRota[1] as string;
        if (!chaveValida(chave)) return resposta(res, 400, { erro: "Chave de acesso inválida." });
        const ambiente = ambienteDe(url.searchParams.get("ambiente"));
        if (req.method === "GET" && !chaveRota[2]) {
          exigirAmbiente(ambiente);
          return resposta(res, 200, paraFormatoAcbrApi(await o.motor.consultar(chave, ambiente)));
        }
        if (req.method === "POST" && chaveRota[2]) {
          const corpo = (await lerCorpo(req)) as { justificativa?: string; ambiente?: string };
          const amb = ambienteDe(corpo.ambiente ?? url.searchParams.get("ambiente"));
          exigirAmbiente(amb);
          const justificativa = String(corpo.justificativa ?? "").trim();
          if (justificativa.length < 15)
            return resposta(res, 400, {
              erro: "A justificativa precisa ter pelo menos 15 caracteres.",
            });
          const r = await o.motor.cancelar(chave, justificativa, null, amb);
          registrar("cancelar", { chave, status: r.status, cStat: r.codigo_status });
          return resposta(res, 200, paraFormatoAcbrApi(r));
        }
      }

      if (req.method === "GET" && url.pathname === "/nfe/sefaz/status") {
        const cnpj = String(url.searchParams.get("cpf_cnpj") ?? "");
        const uf = String(url.searchParams.get("uf") ?? "");
        const ambiente = ambienteDe(url.searchParams.get("ambiente"));
        exigirAmbiente(ambiente);
        if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj) || !/^[A-Z]{2}$/.test(uf)) {
          return resposta(res, 400, { erro: "Informe cpf_cnpj e uf." });
        }
        return resposta(res, 200, await o.motor.statusServico(cnpj, uf, ambiente));
      }

      return resposta(res, 404, { erro: "Rota não encontrada." });
    } catch (e) {
      const http = (e as { http?: number }).http ?? 422;
      const mensagem = e instanceof Error ? e.message : "Falha no emissor.";
      registrar("erro", { mensagem });
      return resposta(res, http, { error: { message: mensagem } });
    }
  });
}

export { cnpjDaChave };
