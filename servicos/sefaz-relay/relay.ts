// Serviço de envio à Sefaz (TLS mútuo). Roda FORA do Lovable: o Cloudflare não envia certificado de cliente.
// O sistema monta e assina o XML; este serviço só o embrulha em SOAP, apresenta o certificado A1 e devolve a resposta.
// Sem dependências (só node:http, node:https e node:crypto). Roda com Node 22.18+ ou com --experimental-strip-types.
import { createHash, timingSafeEqual } from "node:crypto";
import { createServer, type IncomingMessage, type Server } from "node:http";
import https from "node:https";

export type Ambiente = "homologacao" | "producao";

/** Serviço → arquivo do web service e nome do WSDL (namespace do SOAP). */
const SERVICOS = {
  status: { arquivo: "nfestatusservico4.asmx", wsdl: "NFeStatusServico4" },
  autorizacao: { arquivo: "nfeautorizacao4.asmx", wsdl: "NFeAutorizacao4" },
  retautorizacao: { arquivo: "nferetautorizacao4.asmx", wsdl: "NFeRetAutorizacao4" },
  consulta: { arquivo: "nfeconsultaprotocolo4.asmx", wsdl: "NFeConsultaProtocolo4" },
  evento: { arquivo: "nferecepcaoevento4.asmx", wsdl: "NFeRecepcaoEvento4" },
  inutilizacao: { arquivo: "nfeinutilizacao4.asmx", wsdl: "NFeInutilizacao4" },
} as const;
export type Servico = keyof typeof SERVICOS | "distribuicao";

/** Distribuição de DF-e: só existe no Ambiente Nacional (uf "AN") e tem um elemento a mais no corpo SOAP. */
const DISTRIBUICAO = {
  path: "/NFeDistribuicaoDFe/NFeDistribuicaoDFe.asmx",
  wsdl: "NFeDistribuicaoDFe",
  operacao: "nfeDistDFeInteresse",
  hosts: { homologacao: "hom1.nfe.fazenda.gov.br", producao: "www1.nfe.fazenda.gov.br" },
} as const;

/** Eventos do destinatário (manifestação) vão ao Ambiente Nacional, em outro caminho e outra máquina. */
const EVENTO_AN = {
  path: "/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx",
  wsdl: "NFeRecepcaoEvento4",
  hosts: { homologacao: "hom1.nfe.fazenda.gov.br", producao: "www.nfe.fazenda.gov.br" },
} as const;

/**
 * Lista FECHADA de destinos: o serviço nunca conecta em endereço vindo do pedido (evita SSRF).
 * Só `SP/homologacao/status` foi conferido com a Sefaz de verdade; os demais seguem o mesmo padrão de
 * endereço e precisam ser confirmados em homologação antes de uso. Outras UFs entram aqui, uma a uma.
 */
const HOSTS: Record<string, Partial<Record<Ambiente, string>>> = {
  SP: { homologacao: "homologacao.nfe.fazenda.sp.gov.br", producao: "nfe.fazenda.sp.gov.br" },
};

export function destino(
  uf: string,
  ambiente: Ambiente,
  servico: Servico,
): { host: string; path: string; wsdl: string; operacao?: string } | null {
  if (servico === "distribuicao") {
    if (uf !== "AN") return null;
    const { path, wsdl, operacao, hosts } = DISTRIBUICAO;
    return { host: hosts[ambiente], path, wsdl, operacao };
  }
  if (servico === "evento" && uf === "AN") {
    const { path, wsdl, hosts } = EVENTO_AN;
    return { host: hosts[ambiente], path, wsdl };
  }
  const host = HOSTS[uf]?.[ambiente];
  const s = SERVICOS[servico];
  if (!host) return null;
  return { host, path: `/ws/${s.arquivo}`, wsdl: s.wsdl };
}

export function envelopeSoap(wsdl: string, xml: string, operacao?: string): string {
  const mensagem = xml.replace(/^\s*<\?xml[^>]*\?>\s*/i, "").trim();
  const ns = `xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/${wsdl}"`;
  const corpo = operacao
    ? `<${operacao} ${ns}><nfeDadosMsg>${mensagem}</nfeDadosMsg></${operacao}>`
    : `<nfeDadosMsg ${ns}>${mensagem}</nfeDadosMsg>`;
  return (
    `<?xml version="1.0" encoding="utf-8"?>` +
    `<soap12:Envelope xmlns:soap12="http://www.w3.org/2003/05/soap-envelope"><soap12:Body>` +
    corpo +
    `</soap12:Body></soap12:Envelope>`
  );
}

export type PedidoEnvio = {
  host: string;
  path: string;
  corpo: string;
  pfx: Buffer;
  senha: string;
  ambiente: Ambiente;
};
export type RespostaEnvio = { httpStatus: number; corpo: string };
export type Enviador = (pedido: PedidoEnvio) => Promise<RespostaEnvio>;

export class ErroEnvio extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** Envio real: TLS mútuo com o A1. A senha e o .pfx ficam só na memória desta chamada. */
export function enviadorSefaz(opcoes: {
  ca?: Buffer | undefined;
  inseguroHomologacao: boolean;
}): Enviador {
  return (p) =>
    new Promise((resolve, reject) => {
      let req: ReturnType<typeof https.request>;
      try {
        req = https.request(
          {
            host: p.host,
            path: p.path,
            method: "POST",
            pfx: p.pfx,
            passphrase: p.senha,
            ...(opcoes.ca ? { ca: opcoes.ca } : {}),
            // Sem validar o servidor só em homologação e só se o operador pediu.
            rejectUnauthorized: !(opcoes.inseguroHomologacao && p.ambiente === "homologacao"),
            timeout: 30_000,
            headers: {
              "Content-Type": "application/soap+xml; charset=utf-8",
              "Content-Length": Buffer.byteLength(p.corpo),
            },
          },
          (res) => {
            const partes: Buffer[] = [];
            let total = 0;
            res.on("data", (d: Buffer) => {
              total += d.length;
              if (total > 5_000_000) {
                req.destroy(new ErroEnvio("Resposta da Sefaz grande demais.", 502));
                return;
              }
              partes.push(d);
            });
            res.on("end", () =>
              resolve({
                httpStatus: res.statusCode ?? 0,
                corpo: Buffer.concat(partes).toString("utf8"),
              }),
            );
          },
        );
      } catch {
        // pfx ilegível ou senha errada: o Node falha ao montar o contexto TLS (sem citar a senha).
        reject(
          new ErroEnvio(
            "Não foi possível abrir o certificado. Confira a senha e, se o arquivo for antigo, inicie o serviço com --openssl-legacy-provider.",
            422,
          ),
        );
        return;
      }
      req.on("timeout", () => req.destroy(new ErroEnvio("A Sefaz não respondeu a tempo.", 504)));
      req.on("error", (e) =>
        reject(
          e instanceof ErroEnvio
            ? e
            : new ErroEnvio(
                `Falha na conexão com a Sefaz (${(e as NodeJS.ErrnoException).code ?? "erro"}).`,
                502,
              ),
        ),
      );
      req.end(p.corpo);
    });
}

function tokenConfere(recebido: string, esperado: string): boolean {
  const a = createHash("sha256").update(recebido).digest();
  const b = createHash("sha256").update(esperado).digest();
  return timingSafeEqual(a, b);
}

async function lerCorpo(req: IncomingMessage, limite: number): Promise<string> {
  const partes: Buffer[] = [];
  let total = 0;
  for await (const d of req as AsyncIterable<Buffer>) {
    total += d.length;
    if (total > limite) throw new ErroEnvio("Pedido grande demais.", 413);
    partes.push(d);
  }
  return Buffer.concat(partes).toString("utf8");
}

export type Opcoes = { token: string; enviar: Enviador; maxSimultaneos?: number };

/** Só numeração, motivo e contagem por tipo: nunca CNPJ nem o conteúdo dos documentos. */
function resumoDaDistribuicao(pedido: string, resposta: string, motivo: string | null) {
  const nsu = (xml: string, nome: string) =>
    new RegExp(`<${nome}>(\\d+)</${nome}>`).exec(xml)?.[1] ?? "-";
  const tipos = new Map<string, number>();
  for (const m of resposta.matchAll(/<docZip\s[^>]*schema="([A-Za-z]+)/g))
    tipos.set(m[1]!, (tipos.get(m[1]!) ?? 0) + 1);
  const docs = [...tipos].map(([tipo, n]) => `${tipo}:${n}`).join(",") || "0";
  const texto = (motivo ?? "-").replace(/\s+/g, " ").slice(0, 200);
  return ` pedido=${nsu(pedido, "ultNSU")} ultNSU=${nsu(resposta, "ultNSU")} maxNSU=${nsu(resposta, "maxNSU")} docs=${docs} motivo="${texto}"`;
}

/** Cria o servidor HTTP (sem TLS próprio: ponha um proxy HTTPS na frente, pois o pedido leva o certificado). */
export function criarServidor(opcoes: Opcoes): Server {
  if (opcoes.token.length < 32)
    throw new Error("SEFAZ_RELAY_TOKEN precisa ter ao menos 32 caracteres.");
  const maximo = opcoes.maxSimultaneos ?? 8;
  let ativos = 0;

  return createServer(async (req, res) => {
    const responder = (status: number, corpo: unknown) => {
      res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify(corpo));
    };
    if (req.method === "GET" && req.url === "/saude") return responder(200, { ok: true });
    if (req.method !== "POST" || req.url !== "/v1/sefaz")
      return responder(404, { erro: "Não encontrado." });

    const auth = /^Bearer (.+)$/.exec(req.headers.authorization ?? "");
    if (!auth?.[1] || !tokenConfere(auth[1], opcoes.token))
      return responder(401, { erro: "Não autorizado." });
    if (ativos >= maximo) return responder(429, { erro: "Serviço ocupado, tente de novo." });

    ativos++;
    const inicio = Date.now();
    let rotulo = "?";
    try {
      let dados: Record<string, unknown>;
      try {
        dados = JSON.parse(await lerCorpo(req, 2_000_000)) as Record<string, unknown>;
      } catch (e) {
        if (e instanceof ErroEnvio) throw e;
        throw new ErroEnvio("Pedido inválido.", 400);
      }
      const uf = String(dados["uf"] ?? "").toUpperCase();
      const ambiente = dados["ambiente"];
      const servico = dados["servico"];
      const xml = dados["xml"];
      const pfxB64 = dados["pfx"];
      const senha = dados["senha"];
      if (ambiente !== "homologacao" && ambiente !== "producao")
        throw new ErroEnvio("Ambiente inválido.", 400);
      if (typeof servico !== "string" || !(servico in SERVICOS || servico === "distribuicao"))
        throw new ErroEnvio("Serviço inválido.", 400);
      if (typeof xml !== "string" || !xml.trimStart().startsWith("<") || xml.length > 1_000_000)
        throw new ErroEnvio("XML inválido.", 400);
      if (typeof pfxB64 !== "string" || typeof senha !== "string" || !pfxB64 || !senha)
        throw new ErroEnvio("Certificado e senha são obrigatórios.", 400);
      const alvo = destino(uf, ambiente, servico as Servico);
      if (!alvo) throw new ErroEnvio(`UF ${uf || "?"} ainda não é atendida por este serviço.`, 400);
      rotulo = `${uf}/${ambiente}/${servico}`;

      const resposta = await opcoes.enviar({
        host: alvo.host,
        path: alvo.path,
        corpo: envelopeSoap(alvo.wsdl, xml, alvo.operacao),
        pfx: Buffer.from(pfxB64, "base64"),
        senha,
        ambiente,
      });
      const cStat = /<cStat>(\d+)<\/cStat>/.exec(resposta.corpo)?.[1] ?? null;
      const xMotivo = /<xMotivo>([^<]*)<\/xMotivo>/.exec(resposta.corpo)?.[1] ?? null;
      console.log(
        `${new Date().toISOString()} ${rotulo} http=${resposta.httpStatus} cStat=${cStat ?? "-"} ${Date.now() - inicio}ms` +
          (servico === "distribuicao" ? resumoDaDistribuicao(xml, resposta.corpo, xMotivo) : ""),
      );
      return responder(200, {
        httpStatus: resposta.httpStatus,
        cStat,
        xMotivo,
        corpo: resposta.corpo,
      });
    } catch (e) {
      const status = e instanceof ErroEnvio ? e.status : 500;
      console.log(`${new Date().toISOString()} ${rotulo} erro=${status} ${Date.now() - inicio}ms`);
      return responder(status, { erro: e instanceof ErroEnvio ? e.message : "Erro interno." });
    } finally {
      ativos--;
    }
  });
}
