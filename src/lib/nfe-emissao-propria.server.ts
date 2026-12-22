/* eslint-disable @typescript-eslint/no-explicit-any -- cadastro da empresa sem tipos do banco */
/**
 * Emissão própria da NF-e (sem emissor pago): o sistema monta e assina o XML (nfe-xml-emissao, nfe-assinatura) e o
 * serviço de envio (servicos/sefaz-relay) fala com a Sefaz por TLS mútuo. O certificado vem do cofre cifrado.
 *
 * O retorno tem o mesmo formato que o resto do sistema já espera do emissor externo (status, chave, autorizacao),
 * então a gravação da nota não muda.
 */
import { abrirPfx, assinarInfNfe } from "./nfe-assinatura.ts";
import {
  loteEnviNfe,
  montarInfNfe,
  nfeComAssinatura,
  type DadosEmitente,
  type Obj,
} from "./nfe-xml-emissao.ts";

export type StatusEmissao =
  | "autorizado"
  | "denegado"
  | "rejeitado"
  | "processando"
  | "cancelado"
  | "nao_consta";

export type RetornoEmissao = {
  id: string;
  chave: string;
  status: StatusEmissao;
  cStat: string | null;
  autorizacao: { numero_protocolo: string | null; motivo_status: string | null };
  /** `<NFe>` assinada que foi enviada (necessária para montar o arquivo `nfeProc` depois). */
  xml_nfe?: string;
  /** `<protNFe>` devolvido pela Sefaz. */
  xml_protocolo?: string | null;
};

/** A nota foi montada e gravada, mas a Sefaz não respondeu: ela pode ter sido autorizada. Use Consultar. */
export class SemRespostaDaSefaz extends Error {}

const tag = (xml: string, nome: string) =>
  new RegExp(`<${nome}(?:\\s[^>]*)?>([^<]*)</${nome}>`).exec(xml)?.[1] ?? null;
const bloco = (xml: string, nome: string) =>
  new RegExp(`<${nome}(?:\\s[^>]*)?>[\\s\\S]*?</${nome}>`).exec(xml)?.[0] ?? null;

const AUTORIZADA = new Set(["100", "150"]);
const DENEGADA = new Set(["110", "301", "302", "303"]);

/** Lê o retorno do envio (`retEnviNFe`, com `indSinc` 1) sem DOM: o servidor do Lovable não tem DOMParser. */
export function interpretarEnvio(corpo: string, chave: string): RetornoEmissao {
  const prot = bloco(corpo, "protNFe");
  const base = { id: chave, chave };
  if (prot) {
    const cStat = tag(prot, "cStat");
    const motivo = tag(prot, "xMotivo");
    const status: StatusEmissao = AUTORIZADA.has(cStat ?? "")
      ? "autorizado"
      : DENEGADA.has(cStat ?? "")
        ? "denegado"
        : "rejeitado";
    return {
      ...base,
      status,
      cStat,
      autorizacao: { numero_protocolo: tag(prot, "nProt"), motivo_status: motivo },
      xml_protocolo: prot,
    };
  }
  const cStat = tag(corpo, "cStat");
  const motivo = tag(corpo, "xMotivo");
  // 103/104 sem protocolo e 105 (em processamento): a nota ainda não tem resposta final.
  const status: StatusEmissao = cStat === "105" || cStat === "103" ? "processando" : "rejeitado";
  return {
    ...base,
    status,
    cStat,
    autorizacao: {
      numero_protocolo: null,
      motivo_status: motivo ?? "A Sefaz não devolveu o protocolo.",
    },
  };
}

/** Lê o retorno da consulta por chave (`retConsSitNFe`). */
export function interpretarConsulta(corpo: string, chave: string): RetornoEmissao {
  const cStat = tag(corpo, "cStat");
  const motivo = tag(corpo, "xMotivo");
  const prot = bloco(corpo, "protNFe");
  const base = { id: chave, chave, cStat };
  if (cStat && AUTORIZADA.has(cStat) && prot) {
    return {
      ...base,
      status: "autorizado",
      autorizacao: { numero_protocolo: tag(prot, "nProt"), motivo_status: motivo },
      xml_protocolo: prot,
    };
  }
  if (cStat === "101" || cStat === "151" || cStat === "155") {
    return {
      ...base,
      status: "cancelado",
      autorizacao: { numero_protocolo: tag(corpo, "nProt"), motivo_status: motivo },
    };
  }
  if (cStat && DENEGADA.has(cStat)) {
    return {
      ...base,
      status: "denegado",
      autorizacao: { numero_protocolo: null, motivo_status: motivo },
    };
  }
  // 217 (não consta na base): a nota não chegou à Sefaz e pode ser reenviada.
  if (cStat === "217") {
    return {
      ...base,
      status: "nao_consta",
      autorizacao: { numero_protocolo: null, motivo_status: motivo },
    };
  }
  return {
    ...base,
    status: "rejeitado",
    autorizacao: { numero_protocolo: null, motivo_status: motivo },
  };
}

/** Arquivo `nfeProc` (NF-e + protocolo), o XML que vale como documento autorizado. */
export function montarNfeProc(xmlNfe: string, xmlProtocolo: string): string {
  const nfe = xmlNfe.replace(/^<NFe xmlns="[^"]*">/, "<NFe>");
  return `<?xml version="1.0" encoding="UTF-8"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">${nfe}${xmlProtocolo}</nfeProc>`;
}

export function conferirLiberacao(ambiente: "homologacao" | "producao", tpEmis: unknown) {
  // Produção só depois de provar uma nota autorizada em homologação e de a equipe ligar a chave.
  if (ambiente === "producao" && process.env["EMISSOR_PROPRIO_PRODUCAO"] !== "1") {
    throw new Error(
      "O emissor próprio ainda está liberado só para homologação. Use o emissor atual em produção.",
    );
  }
  if (Number(tpEmis) !== 1) {
    throw new Error("Contingência (SVC) ainda não é atendida pelo emissor próprio.");
  }
}

export async function emitirNfePropria(p: {
  tenantId: string;
  configId: string;
  ambiente: "homologacao" | "producao";
  infNFe: Obj;
  emitente: DadosEmitente;
  /** Chamado ANTES de enviar: grava a chave para a nota poder ser consultada mesmo se a resposta se perder. */
  aoMontar: (chave: string) => Promise<void>;
}): Promise<RetornoEmissao> {
  const ide = (p.infNFe["ide"] ?? {}) as Obj;
  conferirLiberacao(p.ambiente, ide["tpEmis"]);

  const { carregarCertificadoDaEmpresa } = await import("./certificado-cofre.server.ts");
  const { pfxBase64, senha } = await carregarCertificadoDaEmpresa(p.tenantId, p.configId);
  const nota = montarInfNfe(p.infNFe, p.emitente);
  const assinatura = assinarInfNfe(nota.infNFe, abrirPfx(pfxBase64, senha));
  const nfe = nfeComAssinatura(nota.infNFe, assinatura);
  const lote = loteEnviNfe(nfe, Date.now());

  await p.aoMontar(nota.chave);

  const { enviarSefaz } = await import("./sefaz-relay.server.ts");
  let resposta;
  try {
    resposta = await enviarSefaz({
      uf: p.emitente.UF,
      ambiente: p.ambiente,
      servico: "autorizacao",
      xml: lote,
      pfxBase64,
      senha,
    });
  } catch (e) {
    throw new SemRespostaDaSefaz(
      `${e instanceof Error ? e.message : "Sem resposta da Sefaz."} A nota pode ter sido autorizada: use Consultar antes de emitir de novo.`,
    );
  }
  return { ...interpretarEnvio(resposta.corpo, nota.chave), xml_nfe: nfe };
}

export async function consultarNfePropria(p: {
  tenantId: string;
  configId: string;
  ambiente: "homologacao" | "producao";
  uf: string;
  chave: string;
}): Promise<RetornoEmissao> {
  if (!/^\d{44}$/.test(p.chave)) throw new Error("A nota ainda não tem chave de acesso.");
  const { carregarCertificadoDaEmpresa } = await import("./certificado-cofre.server.ts");
  const { pfxBase64, senha } = await carregarCertificadoDaEmpresa(p.tenantId, p.configId);
  const { enviarSefaz } = await import("./sefaz-relay.server.ts");
  const resposta = await enviarSefaz({
    uf: p.uf,
    ambiente: p.ambiente,
    servico: "consulta",
    xml: `<consSitNFe xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><tpAmb>${p.ambiente === "producao" ? 1 : 2}</tpAmb><xServ>CONSULTAR</xServ><chNFe>${p.chave}</chNFe></consSitNFe>`,
    pfxBase64,
    senha,
  });
  return interpretarConsulta(resposta.corpo, p.chave);
}

/** Endereço do emitente a partir do cadastro da empresa; falta de dado vira erro claro, não nota recusada. */
export function enderecoDoEmitente(empresa: Record<string, any>, cMun: string): DadosEmitente {
  const digitos = (v: unknown) => String(v ?? "").replace(/\D/g, "");
  const texto = (v: unknown) => String(v ?? "").trim();
  const faltando: string[] = [];
  if (texto(empresa["endereco"]).length < 2) faltando.push("endereço");
  if (texto(empresa["bairro"]).length < 2) faltando.push("bairro");
  if (texto(empresa["cidade"]).length < 2) faltando.push("cidade");
  if (digitos(empresa["cep"]).length !== 8) faltando.push("CEP");
  if (faltando.length) {
    throw new Error(
      `Complete o cadastro da empresa para emitir (faltando: ${faltando.join(", ")}).`,
    );
  }
  const fone = digitos(empresa["telefone"]);
  return {
    xFant: texto(empresa["nome_fantasia"]).slice(0, 60) || undefined,
    xLgr: texto(empresa["endereco"]).slice(0, 60),
    nro: texto(empresa["numero"]).slice(0, 60) || "S/N",
    xCpl: texto(empresa["complemento"]).slice(0, 60) || undefined,
    xBairro: texto(empresa["bairro"]).slice(0, 60),
    cMun,
    xMun: texto(empresa["cidade"]).slice(0, 60),
    UF: texto(empresa["estado"]).toUpperCase(),
    CEP: digitos(empresa["cep"]),
    fone: fone.length >= 6 && fone.length <= 14 ? fone : undefined,
  };
}
