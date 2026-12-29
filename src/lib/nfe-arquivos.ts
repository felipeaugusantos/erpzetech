import { jsPDF } from "jspdf";

import { brl, num } from "@/lib/format";
import { competenciaNfse, ibsCbsDaNfse } from "@/lib/nfse-ibs-cbs";

/** Dados da nota usados na geração do PDF e do XML. */
export type NotaArquivo = {
  id: string;
  numero: number | null;
  serie: number | null;
  situacao: string;
  ambiente: string | null;
  natureza_operacao: string | null;
  cfop: string | null;
  chave: string | null;
  protocolo: string | null;
  created_at: string;
  valor_produtos: number | string | null;
  valor_desconto: number | string | null;
  valor_frete: number | string | null;
  valor_total: number | string | null;
  base_icms?: number | string | null;
  valor_icms?: number | string | null;
  base_icms_st?: number | string | null;
  valor_icms_st?: number | string | null;
  valor_pis?: number | string | null;
  valor_cofins?: number | string | null;
  valor_iss?: number | string | null;
  /** "nfse" para nota de serviço (locação); qualquer outro valor é nota de venda. */
  modelo?: string | null;
  codigo_servico?: string | null;
  municipio_prestacao?: string | null;
  iss_retido?: boolean | null;
  emitente: unknown;
  destinatario: unknown;
  /** Para achar o regime tributário na configuração fiscal (XML da nota de serviço). */
  empresa_id?: string | null;
  filial_id?: string | null;
};

/** Nota de serviço (locação) tem documento e XML próprios. */
export const ehServico = (nota: NotaArquivo) => String(nota.modelo ?? "nfe") === "nfse";

export type ItemArquivo = {
  codigo: string | null;
  descricao: string;
  ncm: string | null;
  cfop: string | null;
  cst_csosn: string | null;
  unidade: string | null;
  quantidade: number | string;
  preco_unitario: number | string;
  total: number | string;
  aliquota_icms?: number | string | null;
  valor_icms?: number | string | null;
  valor_icms_st?: number | string | null;
  valor_pis?: number | string | null;
  valor_cofins?: number | string | null;
  valor_iss?: number | string | null;
  aliquota_iss?: number | string | null;
};

const n = (v: unknown) => Number(v ?? 0);
const txt = (o: unknown, k: string) =>
  o && typeof o === "object" ? String((o as Record<string, unknown>)[k] ?? "") : "";

function esc(valor: unknown) {
  return String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Nome base do arquivo: chave da Receita quando houver, senão número da nota. */
export function nomeArquivoNota(nota: NotaArquivo) {
  const sigla = ehServico(nota) ? "NFSe" : "NFe";
  if (nota.chave) return `${sigla}-${nota.chave}`;
  if (nota.numero)
    return `${sigla}-${String(nota.numero).padStart(6, "0")}-serie-${nota.serie ?? 1}`;
  return `${sigla}-rascunho-${nota.id.slice(0, 8)}`;
}

/** XML da nota de serviço (RPS) com prestador, tomador, serviço e ISS. */
export function gerarXmlNfse(nota: NotaArquivo, itens: ItemArquivo[], regime?: string | null) {
  const e = nota.emitente;
  const d = nota.destinatario;
  const discriminacao = itens.map((i) => `${i.descricao} — ${n(i.total).toFixed(2)}`).join(" | ");
  const competencia = competenciaNfse(nota.created_at);
  const ibsCbs = ibsCbsDaNfse({ competencia, baseCalculo: n(nota.valor_total), regime });
  const grupoIbsCbs = !ibsCbs.exigido
    ? ""
    : ibsCbs.ok
      ? `
        <IBSCBS>
          <CST>${ibsCbs.resultado.cst}</CST>
          <cClassTrib>${ibsCbs.resultado.cClassTrib}</cClassTrib>
          <vBC>${ibsCbs.resultado.vBC.toFixed(2)}</vBC>
          <pIBSUF>${ibsCbs.resultado.pIBSUF.toFixed(4)}</pIBSUF>
          <vIBSUF>${ibsCbs.resultado.vIBSUF.toFixed(2)}</vIBSUF>
          <pIBSMun>${ibsCbs.resultado.pIBSMun.toFixed(4)}</pIBSMun>
          <vIBSMun>${ibsCbs.resultado.vIBSMun.toFixed(2)}</vIBSMun>
          <vIBS>${ibsCbs.resultado.vIBS.toFixed(2)}</vIBS>
          <pCBS>${ibsCbs.resultado.pCBS.toFixed(4)}</pCBS>
          <vCBS>${ibsCbs.resultado.vCBS.toFixed(2)}</vCBS>
        </IBSCBS>`
      : `
        <!-- ${esc(ibsCbs.aviso)} -->`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<GerarNfseEnvio>
  <Rps>
    <InfDeclaracaoPrestacaoServico>
      <Rps>
        <IdentificacaoRps>
          <Numero>${nota.numero ?? ""}</Numero>
          <Serie>${nota.serie ?? ""}</Serie>
          <Tipo>1</Tipo>
        </IdentificacaoRps>
        <DataEmissao>${esc(nota.created_at)}</DataEmissao>
        <Situacao>${esc(nota.situacao)}</Situacao>
      </Rps>
      <Competencia>${esc(competencia)}</Competencia>
      <Servico>
        <Valores>
          <ValorServicos>${n(nota.valor_total).toFixed(2)}</ValorServicos>
          <ValorDeducoes>0.00</ValorDeducoes>
          <ValorPis>${n(nota.valor_pis).toFixed(2)}</ValorPis>
          <ValorCofins>${n(nota.valor_cofins).toFixed(2)}</ValorCofins>
          <ValorIcms>${n(nota.valor_icms).toFixed(2)}</ValorIcms>
          <ValorIcmsSt>${n(nota.valor_icms_st).toFixed(2)}</ValorIcmsSt>
          <ValorIss>${n(nota.valor_iss).toFixed(2)}</ValorIss>
          <Aliquota>${n(itens[0]?.aliquota_iss).toFixed(2)}</Aliquota>${grupoIbsCbs}
        </Valores>
        <IssRetido>${nota.iss_retido ? 1 : 2}</IssRetido>
        <ItemListaServico>${esc(nota.codigo_servico)}</ItemListaServico>
        <Discriminacao>${esc(discriminacao || nota.natureza_operacao)}</Discriminacao>
        <MunicipioPrestacaoServico>${esc(nota.municipio_prestacao)}</MunicipioPrestacaoServico>
      </Servico>
      <Prestador>
        <RazaoSocial>${esc(txt(e, "razao_social"))}</RazaoSocial>
        <Cnpj>${esc(txt(e, "cnpj"))}</Cnpj>
        <InscricaoMunicipal>${esc(txt(e, "inscricao_municipal"))}</InscricaoMunicipal>
        <Endereco>${esc(`${txt(e, "endereco")} ${txt(e, "numero")}`.trim())}</Endereco>
        <Bairro>${esc(txt(e, "bairro"))}</Bairro>
        <Municipio>${esc(txt(e, "cidade"))}</Municipio>
        <Uf>${esc(txt(e, "estado"))}</Uf>
        <Cep>${esc(txt(e, "cep"))}</Cep>
      </Prestador>
      <Tomador>
        <RazaoSocial>${esc(txt(d, "nome"))}</RazaoSocial>
        <Cnpj>${esc(txt(d, "cnpj"))}</Cnpj>
        <Cpf>${esc(txt(d, "cpf"))}</Cpf>
        <Endereco>${esc(`${txt(d, "endereco")} ${txt(d, "numero")}`.trim())}</Endereco>
        <Bairro>${esc(txt(d, "bairro"))}</Bairro>
        <Municipio>${esc(txt(d, "cidade"))}</Municipio>
        <Uf>${esc(txt(d, "estado"))}</Uf>
        <Cep>${esc(txt(d, "cep"))}</Cep>
        <Telefone>${esc(txt(d, "telefone"))}</Telefone>
        <Email>${esc(txt(d, "email"))}</Email>
      </Tomador>
    </InfDeclaracaoPrestacaoServico>
  </Rps>
  <Protocolo>${esc(nota.protocolo ?? "")}</Protocolo>
</GerarNfseEnvio>`;
}

/** Baixa um conteúdo de texto como arquivo. */
export function baixarTexto(nomeArquivo: string, conteudo: string, mime: string) {
  const blob = new Blob([conteudo], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeArquivo;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** XML da nota com emitente, destinatário, itens e impostos (serviço sai como RPS). */
export function gerarXmlNota(nota: NotaArquivo, itens: ItemArquivo[], regime?: string | null) {
  if (ehServico(nota)) return gerarXmlNfse(nota, itens, regime);
  const e = nota.emitente;
  const d = nota.destinatario;
  const linhas = itens
    .map(
      (i, idx) => `      <det nItem="${idx + 1}">
        <prod>
          <cProd>${esc(i.codigo)}</cProd>
          <xProd>${esc(i.descricao)}</xProd>
          <NCM>${esc(i.ncm)}</NCM>
          <CFOP>${esc(i.cfop)}</CFOP>
          <uCom>${esc(i.unidade)}</uCom>
          <qCom>${n(i.quantidade).toFixed(3)}</qCom>
          <vUnCom>${n(i.preco_unitario).toFixed(2)}</vUnCom>
          <vProd>${n(i.total).toFixed(2)}</vProd>
        </prod>
        <imposto>
          <ICMS>
            <CSOSN_CST>${esc(i.cst_csosn)}</CSOSN_CST>
            <pICMS>${n(i.aliquota_icms).toFixed(2)}</pICMS>
            <vICMS>${n(i.valor_icms).toFixed(2)}</vICMS>
            <vICMSST>${n(i.valor_icms_st).toFixed(2)}</vICMSST>
          </ICMS>
          <PIS><vPIS>${n(i.valor_pis).toFixed(2)}</vPIS></PIS>
          <COFINS><vCOFINS>${n(i.valor_cofins).toFixed(2)}</vCOFINS></COFINS>
          <ISS><vISS>${n(i.valor_iss).toFixed(2)}</vISS></ISS>
        </imposto>
      </det>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc versao="4.00">
  <NFe>
    <infNFe Id="${esc(nota.chave ?? "")}">
      <ide>
        <nNF>${nota.numero ?? ""}</nNF>
        <serie>${nota.serie ?? ""}</serie>
        <natOp>${esc(nota.natureza_operacao)}</natOp>
        <CFOP>${esc(nota.cfop)}</CFOP>
        <tpAmb>${esc(nota.ambiente)}</tpAmb>
        <dhEmi>${esc(nota.created_at)}</dhEmi>
        <situacao>${esc(nota.situacao)}</situacao>
      </ide>
      <emit>
        <xNome>${esc(txt(e, "razao_social"))}</xNome>
        <CNPJ>${esc(txt(e, "cnpj"))}</CNPJ>
        <IE>${esc(txt(e, "inscricao_estadual"))}</IE>
        <xLgr>${esc(txt(e, "endereco"))}</xLgr>
        <nro>${esc(txt(e, "numero"))}</nro>
        <xBairro>${esc(txt(e, "bairro"))}</xBairro>
        <xMun>${esc(txt(e, "cidade"))}</xMun>
        <UF>${esc(txt(e, "estado"))}</UF>
        <CEP>${esc(txt(e, "cep"))}</CEP>
        <xFil>${esc(txt(e, "filial"))}</xFil>
      </emit>
      <dest>
        <xNome>${esc(txt(d, "nome"))}</xNome>
        <CNPJ>${esc(txt(d, "cnpj"))}</CNPJ>
        <CPF>${esc(txt(d, "cpf"))}</CPF>
        <IE>${esc(txt(d, "inscricao_estadual"))}</IE>
        <xLgr>${esc(txt(d, "endereco"))}</xLgr>
        <nro>${esc(txt(d, "numero"))}</nro>
        <xBairro>${esc(txt(d, "bairro"))}</xBairro>
        <xMun>${esc(txt(d, "cidade"))}</xMun>
        <UF>${esc(txt(d, "estado"))}</UF>
        <CEP>${esc(txt(d, "cep"))}</CEP>
        <fone>${esc(txt(d, "telefone"))}</fone>
        <email>${esc(txt(d, "email"))}</email>
      </dest>
${linhas}
      <total>
        <ICMSTot>
          <vProd>${n(nota.valor_produtos).toFixed(2)}</vProd>
          <vDesc>${n(nota.valor_desconto).toFixed(2)}</vDesc>
          <vFrete>${n(nota.valor_frete).toFixed(2)}</vFrete>
          <vBC>${n(nota.base_icms).toFixed(2)}</vBC>
          <vICMS>${n(nota.valor_icms).toFixed(2)}</vICMS>
          <vBCST>${n(nota.base_icms_st).toFixed(2)}</vBCST>
          <vST>${n(nota.valor_icms_st).toFixed(2)}</vST>
          <vPIS>${n(nota.valor_pis).toFixed(2)}</vPIS>
          <vCOFINS>${n(nota.valor_cofins).toFixed(2)}</vCOFINS>
          <vISS>${n(nota.valor_iss).toFixed(2)}</vISS>
          <vNF>${n(nota.valor_total).toFixed(2)}</vNF>
        </ICMSTot>
      </total>
    </infNFe>
  </NFe>
  <protNFe><nProt>${esc(nota.protocolo ?? "")}</nProt></protNFe>
</nfeProc>`;
}

/** PDF da nota (espelho do documento) pronto para baixar. */
export function gerarPdfNota(nota: NotaArquivo, itens: ItemArquivo[]) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const e = nota.emitente;
  const d = nota.destinatario;
  let y = 14;

  doc.setFontSize(13).setFont("helvetica", "bold");
  doc.text(txt(e, "razao_social") || "Empresa", 14, y);
  y += 5;
  doc.setFontSize(8).setFont("helvetica", "normal");
  doc.text(
    [
      txt(e, "cnpj") ? `CNPJ ${txt(e, "cnpj")}` : "",
      txt(e, "inscricao_estadual") ? `IE ${txt(e, "inscricao_estadual")}` : "",
      txt(e, "filial") ? `Loja ${txt(e, "filial")}` : "",
    ]
      .filter(Boolean)
      .join(" · "),
    14,
    y,
  );
  y += 4;
  doc.text(
    [
      `${txt(e, "endereco")} ${txt(e, "numero")}`.trim(),
      txt(e, "bairro"),
      `${txt(e, "cidade")}/${txt(e, "estado")}`,
      txt(e, "cep"),
    ]
      .filter((s) => s && s !== "/")
      .join(" · "),
    14,
    y,
  );

  const servico = ehServico(nota);
  const sigla = servico ? "NFS-e" : "NF-e";

  y += 7;
  doc.setFontSize(11).setFont("helvetica", "bold");
  doc.text(
    nota.numero
      ? `${sigla} nº ${String(nota.numero).padStart(6, "0")} · série ${nota.serie ?? 1}`
      : `${sigla} em rascunho`,
    14,
    y,
  );
  doc.setFontSize(8).setFont("helvetica", "normal");
  doc.text(
    servico
      ? [
          nota.natureza_operacao ?? "",
          nota.codigo_servico ? `serviço ${nota.codigo_servico}` : "",
          nota.municipio_prestacao ? `prestação em ${nota.municipio_prestacao}` : "",
          `situação ${nota.situacao}`,
        ]
          .filter(Boolean)
          .join(" · ")
      : `${nota.natureza_operacao ?? ""} · CFOP ${nota.cfop ?? "—"} · situação ${nota.situacao}`,
    14,
    y + 4,
  );
  y += 11;

  doc.setFont("helvetica", "bold").text(servico ? "Tomador do serviço" : "Destinatário", 14, y);
  doc.setFont("helvetica", "normal");
  y += 4;
  doc.text(
    [txt(d, "nome"), txt(d, "cnpj") || txt(d, "cpf"), txt(d, "inscricao_estadual")]
      .filter(Boolean)
      .join(" · "),
    14,
    y,
  );
  y += 4;
  doc.text(
    [
      `${txt(d, "endereco")} ${txt(d, "numero")}`.trim(),
      txt(d, "bairro"),
      `${txt(d, "cidade")}/${txt(d, "estado")}`,
      txt(d, "cep"),
      txt(d, "telefone"),
    ]
      .filter((s) => s && s !== "/")
      .join(" · "),
    14,
    y,
  );

  y += 8;
  doc.setFont("helvetica", "bold");
  doc.text(servico ? "Serviço prestado" : "Produto", 14, y);
  doc.text(servico ? "Cód." : "NCM", 96, y);
  doc.text("Qtd", 122, y, { align: "right" });
  doc.text("Unit.", 148, y, { align: "right" });
  doc.text("Total", 196, y, { align: "right" });
  doc.setFont("helvetica", "normal");
  y += 2;
  doc.line(14, y, 196, y);
  y += 4;

  for (const i of itens) {
    if (y > 268) {
      doc.addPage();
      y = 16;
    }
    doc.text(String(i.descricao).slice(0, 48), 14, y);
    doc.text(String((servico ? nota.codigo_servico : i.ncm) ?? "—"), 96, y);
    doc.text(`${num(n(i.quantidade), 3)} ${i.unidade ?? ""}`, 122, y, { align: "right" });
    doc.text(brl(n(i.preco_unitario)), 148, y, { align: "right" });
    doc.text(brl(n(i.total)), 196, y, { align: "right" });
    y += 5;
  }

  y += 2;
  doc.line(14, y, 196, y);
  y += 5;

  const linhasTotais: [string, string][] = servico
    ? [
        ["Serviços", brl(n(nota.valor_produtos))],
        ["ICMS", brl(n(nota.valor_icms))],
        ["ICMS substituição", brl(n(nota.valor_icms_st))],
        ["PIS", brl(n(nota.valor_pis))],
        ["COFINS", brl(n(nota.valor_cofins))],
        ["ISS", brl(n(nota.valor_iss))],
        ["ISS retido", nota.iss_retido ? "Sim" : "Não"],
      ]
    : [
        ["Produtos", brl(n(nota.valor_produtos))],
        ["Desconto", brl(n(nota.valor_desconto))],
        ["Frete", brl(n(nota.valor_frete))],
        ["Base ICMS", brl(n(nota.base_icms))],
        ["ICMS", brl(n(nota.valor_icms))],
        ["ICMS substituição", brl(n(nota.valor_icms_st))],
        ["PIS", brl(n(nota.valor_pis))],
        ["COFINS", brl(n(nota.valor_cofins))],
        ["ISS", brl(n(nota.valor_iss))],
      ];
  for (const [rotulo, valor] of linhasTotais) {
    doc.text(rotulo, 140, y);
    doc.text(valor, 196, y, { align: "right" });
    y += 4.5;
  }
  doc.setFont("helvetica", "bold").setFontSize(10);
  doc.text("TOTAL DA NOTA", 140, y + 1);
  doc.text(brl(n(nota.valor_total)), 196, y + 1, { align: "right" });

  y += 10;
  doc.setFont("helvetica", "normal").setFontSize(7);
  if (nota.chave) {
    doc.text(`Chave de acesso: ${nota.chave}`, 14, y);
    y += 4;
  }
  if (nota.situacao !== "autorizada") {
    doc.text(
      servico
        ? "Documento sem valor fiscal — espelho da nota de serviço antes da autorização pela prefeitura."
        : "Documento sem valor fiscal — espelho da nota antes da autorização pela Receita.",
      14,
      y,
    );
  }

  doc.save(`${nomeArquivoNota(nota)}.pdf`);
}
