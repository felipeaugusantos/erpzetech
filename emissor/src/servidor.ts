/**
 * API HTTP do emissor. Imita o formato da ACBr API que o ERP já lê (id, status, chave, autorizacao.*),
 * então o ERP troca só o endereço. Autenticação: Authorization: Bearer <EMISSOR_TOKEN>.
 */
import { timingSafeEqual } from "node:crypto";
import { type IncomingMessage, type Server, type ServerResponse, createServer } from "node:http";
import { chaveValida, cnpjDaChave } from "./chave.ts";
import type { CofreCertificados } from "./cofre.ts";
import type { Distribuicao } from "./distribuicao.ts";
import type { Ambiente, MotorFiscal, Resultado } from "./motor.ts";
import { payloadParaXml } from "./xml.ts";

export type OpcoesServidor = {
  motor: MotorFiscal;
  token: string;
  /** Cofre dos certificados; sem ele as rotas /empresas/<cnpj>/certificado ficam desligadas. */
  cofre?: CofreCertificados | null;
  /** Notas recebidas (distribuição DF-e e manifestação); sem ele as rotas /distribuicao ficam desligadas. */
  distribuicao?: Distribuicao | null;
  /** UF da empresa, usada pela busca automática (o ERP manda `uf` nas buscas manuais). */
  /** Ambientes que este emissor aceita. Em produção real só entra "producao" quando você decidir. */
  ambientesPermitidos: Ambiente[];
  registrar?: (evento: string, detalhe: Record<string, unknown>) => void;
  /** Guarda o XML enviado/retornado (retenção de 5 anos). */
  guardar?: (chave: string, tipo: string, conteudo: string) => void;
  /** Guarda o resultado de um evento sem chave de nota (inutilização) para consulta posterior. */
  guardarEvento?: (id: string, resultado: unknown) => void;
  lerEvento?: (id: string) => unknown | null;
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
    numero_protocolo: r.protocolo,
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
        if (r.status === "autorizado") {
          // retenção de 5 anos: o XML com protocolo é guardado já na emissão, sem esperar alguém pedir
          const autorizado = await o.motor.xmlAutorizado(nota.chave);
          if (autorizado) o.guardar?.(nota.chave, "procNFe.xml", autorizado);
        }
        return resposta(res, 200, paraFormatoAcbrApi(r));
      }

      if (
        url.pathname.startsWith("/distribuicao/") ||
        /^\/empresas\/[0-9A-Z]{14}\/distnfe$/.test(url.pathname)
      ) {
        if (!o.distribuicao)
          return resposta(res, 501, { erro: "Notas recebidas não configuradas no emissor." });
        const d = o.distribuicao;
        const corpo =
          req.method === "GET" ? {} : ((await lerCorpo(req)) as Record<string, unknown>);
        const q = url.searchParams;
        const ambiente = ambienteDe(corpo["ambiente"] ?? q.get("ambiente"));
        exigirAmbiente(ambiente);
        const cnpjDe = (v: unknown) => {
          const c = String(v ?? "").toUpperCase();
          if (!/^[0-9A-Z]{12}\d{2}$/.test(c))
            throw Object.assign(new Error("CNPJ inválido."), { http: 400 });
          return c;
        };
        const ufDe = (v: unknown) => {
          const uf = String(v ?? "").toUpperCase();
          if (!/^[A-Z]{2}$/.test(uf))
            throw Object.assign(new Error("Informe a UF da empresa (uf)."), { http: 400 });
          return uf;
        };

        const cfg = /^\/empresas\/([0-9A-Z]{14})\/distnfe$/.exec(url.pathname);
        if (cfg) {
          const cnpj = cnpjDe(cfg[1]);
          if (req.method === "GET") return resposta(res, 200, d.config(cnpj, ambiente));
          if (req.method === "PUT")
            return resposta(res, 200, d.salvarConfig(cnpj, ambiente, corpo as never));
        }

        if (req.method === "GET" && url.pathname === "/distribuicao/nfe") {
          const cnpj = cnpjDe(q.get("cpf_cnpj"));
          const top = Math.min(50, Math.max(1, Number(q.get("$top") ?? 10) || 10));
          return resposta(res, 200, { data: d.consultas(cnpj, ambiente, top) });
        }
        if (req.method === "POST" && url.pathname === "/distribuicao/nfe") {
          const consulta = await d.buscar(cnpjDe(corpo["cpf_cnpj"]), ufDe(corpo["uf"]), ambiente);
          registrar("distribuicao", { status: consulta.status, novos: consulta.documentos.length });
          return resposta(res, 200, consulta);
        }
        if (
          req.method === "GET" &&
          (url.pathname === "/distribuicao/nfe/documentos" ||
            url.pathname === "/distribuicao/nfe/notas-sem-manifestacao")
        ) {
          const cnpj = cnpjDe(q.get("cpf_cnpj"));
          const top = Math.min(100, Math.max(1, Number(q.get("$top") ?? 25) || 25));
          const skip = Math.max(0, Number(q.get("$skip") ?? 0) || 0);
          return resposta(
            res,
            200,
            d.listar(cnpj, ambiente, {
              semConclusiva: url.pathname.endsWith("notas-sem-manifestacao"),
              top,
              skip,
            }),
          );
        }
        if (req.method === "POST" && url.pathname === "/distribuicao/nfe/manifestacoes") {
          const chave = String(corpo["chave_acesso"] ?? "");
          const tipo = String(corpo["tipo_evento"] ?? "");
          const justificativa = corpo["justificativa"]
            ? String(corpo["justificativa"]).trim()
            : null;
          if (!chaveValida(chave)) return resposta(res, 400, { erro: "Chave de acesso inválida." });
          if (!["210200", "210210", "210220", "210240"].includes(tipo)) {
            return resposta(res, 400, { erro: "Tipo de manifestação inválido." });
          }
          if (["210220", "210240"].includes(tipo) && (justificativa?.length ?? 0) < 15) {
            return resposta(res, 400, {
              erro: "A justificativa precisa ter de 15 a 255 caracteres.",
            });
          }
          const r = await d.manifestar(
            cnpjDe(corpo["cpf_cnpj"]),
            ufDe(corpo["uf"]),
            ambiente,
            chave,
            tipo,
            justificativa,
          );
          registrar("manifestacao", { chave, tipo, status: r.status });
          return resposta(res, 200, r);
        }
        const porId = /^\/distribuicao\/nfe\/(manifestacoes\/)?([0-9a-f-]{36})$/.exec(url.pathname);
        if (req.method === "GET" && porId) {
          for (const par of d.pares().filter((p) => p.ambiente === ambiente)) {
            const achado = porId[1]
              ? d.manifestacao(par.cnpj, ambiente, porId[2] as string)
              : d.consulta(par.cnpj, ambiente, porId[2] as string);
            if (achado) return resposta(res, 200, achado);
          }
          return resposta(res, 404, { erro: "Não encontrado." });
        }
        return resposta(res, 404, { erro: "Rota não encontrada." });
      }

      const certRota = /^\/empresas\/([0-9A-Z]{14})\/certificado$/.exec(url.pathname);
      if (certRota) {
        const cnpj = certRota[1] as string;
        if (!o.cofre)
          return resposta(res, 501, { erro: "Cofre de certificados não configurado no emissor." });
        if (req.method === "GET") return resposta(res, 200, { instalado: o.cofre.existe(cnpj) });
        if (req.method === "DELETE") {
          registrar("certificado-removido", { cnpj });
          return resposta(res, 200, { removido: o.cofre.remover(cnpj) });
        }
        if (req.method === "PUT") {
          const c = (await lerCorpo(req)) as { certificado?: unknown; password?: unknown };
          const base64 = typeof c.certificado === "string" ? c.certificado : "";
          const senha = typeof c.password === "string" ? c.password : "";
          if (!base64 || !senha)
            return resposta(res, 400, { erro: "Informe o certificado (base64) e a senha." });
          // a mensagem de erro do cofre nunca repete certificado nem senha
          o.cofre.guardar(cnpj, Buffer.from(base64, "base64"), senha);
          registrar("certificado-instalado", { cnpj });
          return resposta(res, 200, { instalado: true });
        }
      }

      if (req.method === "POST" && url.pathname === "/nfe/inutilizacoes") {
        const c = (await lerCorpo(req)) as Record<string, unknown>;
        const ambiente = ambienteDe(c["ambiente"]);
        exigirAmbiente(ambiente);
        const cnpj = String(c["cnpj"] ?? "");
        const serie = Number(c["serie"]);
        const ini = Number(c["numero_inicial"]);
        const fim = Number(c["numero_final"]);
        const ano = Number(c["ano"]);
        const justificativa = String(c["justificativa"] ?? "").trim();
        if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj))
          return resposta(res, 400, { erro: "CNPJ inválido." });
        if (![serie, ini, fim, ano].every(Number.isInteger) || ini < 1 || fim < ini || ano < 2000) {
          return resposta(res, 400, { erro: "Série, faixa ou ano inválidos." });
        }
        if (justificativa.length < 15)
          return resposta(res, 400, {
            erro: "A justificativa precisa ter pelo menos 15 caracteres.",
          });
        const uf = String(c["uf"] ?? "").toUpperCase();
        if (!/^[A-Z]{2}$/.test(uf))
          return resposta(res, 400, { erro: "Informe a UF do emitente." });
        const id = `INUT${cnpj}${String(ano).slice(-2)}${String(serie).padStart(3, "0")}${String(ini).padStart(9, "0")}${String(fim).padStart(9, "0")}`;
        const r = await o.motor.inutilizar({
          cnpj,
          ano,
          modelo: 55,
          serie,
          numeroInicial: ini,
          numeroFinal: fim,
          justificativa,
          uf,
          ambiente,
        });
        const saida = { ...paraFormatoAcbrApi(r), id };
        registrar("inutilizar", { id, status: r.status, cStat: r.codigo_status });
        o.guardarEvento?.(id, saida);
        return resposta(res, 200, saida);
      }
      const inutRota = /^\/nfe\/inutilizacoes\/(INUT[0-9A-Z]{37})$/.exec(url.pathname);
      if (req.method === "GET" && inutRota) {
        const guardado = o.lerEvento?.(inutRota[1] as string);
        return guardado
          ? resposta(res, 200, guardado)
          : resposta(res, 404, { erro: "Inutilização não encontrada." });
      }

      const chaveRota =
        /^\/nfe\/([0-9A-Z]{44})(\/cancelamento|\/carta-correcao|\/xml|\/pdf)?$/.exec(url.pathname);
      if (chaveRota) {
        const chave = chaveRota[1] as string;
        if (!chaveValida(chave)) return resposta(res, 400, { erro: "Chave de acesso inválida." });
        const ambiente = ambienteDe(url.searchParams.get("ambiente"));
        if (req.method === "GET" && !chaveRota[2]) {
          exigirAmbiente(ambiente);
          return resposta(res, 200, paraFormatoAcbrApi(await o.motor.consultar(chave, ambiente)));
        }
        if (req.method === "GET" && chaveRota[2] === "/xml") {
          exigirAmbiente(ambiente);
          const xml = await o.motor.xmlAutorizado(chave);
          if (!xml) return resposta(res, 404, { erro: "XML autorizado não encontrado." });
          res.writeHead(200, { "Content-Type": "application/xml; charset=utf-8" });
          return void res.end(xml);
        }
        if (req.method === "GET" && chaveRota[2] === "/pdf") {
          exigirAmbiente(ambiente);
          const pdf = await o.motor.danfePdf(chave, ambiente);
          if (!pdf) return resposta(res, 404, { erro: "DANFE não disponível para esta nota." });
          res.writeHead(200, { "Content-Type": "application/pdf", "Content-Length": pdf.length });
          return void res.end(pdf);
        }
        if (req.method === "POST" && chaveRota[2] === "/carta-correcao") {
          const c = (await lerCorpo(req)) as {
            correcao?: string;
            sequencia?: number;
            ambiente?: string;
          };
          const amb = ambienteDe(c.ambiente ?? url.searchParams.get("ambiente"));
          exigirAmbiente(amb);
          const correcao = String(c.correcao ?? "").trim();
          const sequencia = Number(c.sequencia ?? 1);
          if (correcao.length < 15 || correcao.length > 1000) {
            return resposta(res, 400, { erro: "A correção precisa ter de 15 a 1000 caracteres." });
          }
          if (!Number.isInteger(sequencia) || sequencia < 1 || sequencia > 20) {
            return resposta(res, 400, {
              erro: "Sequência da carta de correção inválida (1 a 20).",
            });
          }
          const r = await o.motor.cartaCorrecao(chave, correcao, sequencia, amb);
          registrar("carta-correcao", {
            chave,
            sequencia,
            status: r.status,
            cStat: r.codigo_status,
          });
          return resposta(res, 200, paraFormatoAcbrApi(r));
        }
        if (req.method === "POST" && chaveRota[2] === "/cancelamento") {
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
