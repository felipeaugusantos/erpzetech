/** Motor fiscal sobre a ACBrLibNFe. Uma operação por vez (a biblioteca guarda estado global). */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { BibliotecaAcbr } from "./biblioteca-acbr.ts";
import type { ProvedorCertificado } from "./cofre.ts";
import { cnpjDaChave } from "./chave.ts";
import {
  type Ambiente,
  type MotorFiscal,
  type Resultado,
  UF_POR_CODIGO,
  statusDoCodigo,
} from "./motor.ts";
import { interpretarDistribuicao, interpretarEvento, interpretarResposta } from "./resposta.ts";
import { type NotaMontada, dataHoraNfe } from "./xml.ts";

/**
 * Sessão/chave do ACBrLib.ini de cada ajuste. Confira contra o ACBrLib.ini que a sua versão gera
 * (NFE_ConfigGravar) se a biblioteca recusar algum valor: é o único lugar que depende desses nomes.
 */
export const CONFIG = {
  tipoResposta: ["Principal", "TipoResposta", "2"], // 0 INI, 1 XML, 2 JSON
  arquivoPfx: ["DFe", "ArquivoPFX"],
  senhaPfx: ["DFe", "Senha"],
  uf: ["DFe", "UF"],
  ambiente: ["NFe", "Ambiente"], // 0 produção, 1 homologação
  salvarArquivos: ["NFe", "SalvarGer", "1"],
  pastaXml: ["NFe", "PathSalvar"], // onde a biblioteca grava <chave>-nfe.xml (nota com protocolo)
  pastaPdf: ["DANFE", "PathPDF"], // onde ImprimirPDF grava o DANFE
} as const;

function dataHoraEvento(): string {
  return dataHoraNfe(new Date());
}

function codigoDaUf(uf: string): number {
  const achado = Object.entries(UF_POR_CODIGO).find(([, sigla]) => sigla === uf.toUpperCase());
  if (!achado) throw new Error(`UF desconhecida: ${uf}`);
  return Number(achado[0]);
}

export type OpcoesAcbrLib = {
  biblioteca: BibliotecaAcbr;
  /** De onde vem o certificado A1 de cada CNPJ (cofre criptografado em produção). */
  certificados: ProvedorCertificado;
  arquivoConfig: string;
  /** Pastas onde a biblioteca grava o XML autorizado e o DANFE (as mesmas de CONFIG.pastaXml e pastaPdf). */
  pastaXml: string;
  pastaPdf: string;
};

export class MotorAcbrLib implements MotorFiscal {
  private readonly o: OpcoesAcbrLib;
  private fila: Promise<unknown> = Promise.resolve();
  private iniciado = false;

  constructor(opcoes: OpcoesAcbrLib) {
    this.o = opcoes;
  }

  /** Serializa: a ACBrLib não é reentrante e o certificado/UF são configuração global. */
  private serie<T>(trabalho: () => T | Promise<T>): Promise<T> {
    const proximo = this.fila.then(trabalho, trabalho);
    this.fila = proximo.catch(() => undefined);
    return proximo;
  }

  /** Configura biblioteca, certificado, UF e ambiente e roda `trabalho` enquanto o certificado está disponível. */
  private comCertificado<T>(cnpj: string, uf: string, ambiente: Ambiente, trabalho: () => T): T {
    const lib = this.o.biblioteca;
    if (!this.iniciado) {
      lib.inicializar(this.o.arquivoConfig);
      lib.config(CONFIG.tipoResposta[0], CONFIG.tipoResposta[1], CONFIG.tipoResposta[2]);
      lib.config(CONFIG.salvarArquivos[0], CONFIG.salvarArquivos[1], CONFIG.salvarArquivos[2]);
      lib.config(CONFIG.pastaXml[0], CONFIG.pastaXml[1], this.o.pastaXml);
      lib.config(CONFIG.pastaPdf[0], CONFIG.pastaPdf[1], this.o.pastaPdf);
      this.iniciado = true;
    }
    return this.o.certificados.usar(cnpj, (pfx, senha) => {
      lib.config(CONFIG.arquivoPfx[0], CONFIG.arquivoPfx[1], pfx);
      lib.config(CONFIG.senhaPfx[0], CONFIG.senhaPfx[1], senha);
      lib.config(CONFIG.uf[0], CONFIG.uf[1], uf);
      lib.config(CONFIG.ambiente[0], CONFIG.ambiente[1], ambiente === "producao" ? "0" : "1");
      try {
        return trabalho();
      } finally {
        // não deixa caminho e senha do certificado na configuração da biblioteca depois da operação
        lib.config(CONFIG.arquivoPfx[0], CONFIG.arquivoPfx[1], "");
        lib.config(CONFIG.senhaPfx[0], CONFIG.senhaPfx[1], "");
      }
    });
  }

  private ufDaChave(chave: string): string {
    const uf = UF_POR_CODIGO[chave.slice(0, 2)];
    if (!uf) throw new Error("UF da chave de acesso desconhecida.");
    return uf;
  }

  private resultado(bruto: string, chave: string, xml?: string | null): Resultado {
    const r = interpretarResposta(bruto, chave);
    return {
      status: statusDoCodigo(r.cStat),
      chave: r.chNFe ?? chave,
      codigo_status: r.cStat,
      motivo: r.xMotivo,
      protocolo: r.nProt,
      xml: xml ?? null,
    };
  }

  enviar(nota: NotaMontada): Promise<Resultado> {
    return this.serie(() => {
      const lib = this.o.biblioteca;
      const cnpj = cnpjDaChave(nota.chave);
      return this.comCertificado(cnpj, this.ufDaChave(nota.chave), nota.ambiente, () => {
        lib.carregarXml(nota.xml);
        lib.assinar();
        lib.validar(); // recusa aqui, sem ir à SEFAZ, quando o XML foge do schema
        return this.resultado(lib.enviar("1"), nota.chave);
      });
    });
  }

  consultar(chave: string, ambiente: Ambiente): Promise<Resultado> {
    return this.serie(() => {
      return this.comCertificado(cnpjDaChave(chave), this.ufDaChave(chave), ambiente, () =>
        this.resultado(this.o.biblioteca.consultar(chave), chave),
      );
    });
  }

  cancelar(
    chave: string,
    justificativa: string,
    _protocolo: string | null,
    ambiente: Ambiente,
  ): Promise<Resultado> {
    return this.serie(() => {
      const cnpj = cnpjDaChave(chave);
      return this.comCertificado(cnpj, this.ufDaChave(chave), ambiente, () =>
        this.resultado(this.o.biblioteca.cancelar(chave, justificativa, cnpj), chave),
      );
    });
  }

  cartaCorrecao(
    chave: string,
    correcao: string,
    sequencia: number,
    ambiente: Ambiente,
  ): Promise<Resultado> {
    return this.serie(() => {
      const cnpj = cnpjDaChave(chave);
      // Uma linha só: quebra de linha no texto quebraria o INI.
      const texto = correcao.replace(/[\r\n]+/g, " ").trim();
      const ini = [
        "[EVENTO]",
        "idLote=1",
        "[EVENTO001]",
        `chNFe=${chave}`,
        `cOrgao=${chave.slice(0, 2)}`,
        `CNPJ=${cnpj}`,
        `dhEvento=${dataHoraEvento()}`,
        "tpEvento=110110",
        `nSeqEvento=${sequencia}`,
        "versaoEvento=1.00",
        `detEvento.xCorrecao=${texto}`,
      ].join("\n");
      const r = interpretarEvento(
        this.comCertificado(cnpj, this.ufDaChave(chave), ambiente, () =>
          this.o.biblioteca.enviarEvento(1, ini),
        ),
      );
      return {
        status: statusDoEvento(r.cStat),
        chave,
        codigo_status: r.cStat,
        motivo: r.xMotivo,
        protocolo: r.nProt,
      };
    });
  }

  inutilizar(p: PedidoInutilizacao): Promise<Resultado> {
    return this.serie(() => {
      const bruto = this.comCertificado(p.cnpj, p.uf, p.ambiente, () =>
        this.o.biblioteca.inutilizar(
          p.cnpj,
          p.justificativa,
          p.ano,
          p.modelo,
          p.serie,
          p.numeroInicial,
          p.numeroFinal,
        ),
      );
      const r = interpretarEvento(bruto);
      return {
        status: statusDoEvento(r.cStat),
        chave: "",
        codigo_status: r.cStat,
        motivo: r.xMotivo,
        protocolo: r.nProt,
      };
    });
  }

  xmlAutorizado(chave: string): Promise<string | null> {
    return this.serie(() => this.xmlAutorizadoSemFila(chave));
  }

  danfePdf(chave: string, ambiente: Ambiente): Promise<Buffer | null> {
    return this.serie(() => {
      const destino = join(this.o.pastaPdf, `${chave}-nfe.pdf`);
      if (existsSync(destino)) return readFileSync(destino);
      const xml = this.xmlAutorizadoSemFila(chave);
      if (!xml) return null;
      return this.comCertificado(cnpjDaChave(chave), this.ufDaChave(chave), ambiente, () => {
        this.o.biblioteca.limparLista();
        this.o.biblioteca.carregarXml(xml);
        this.o.biblioteca.imprimirPdf();
        return existsSync(destino) ? readFileSync(destino) : null;
      });
    });
  }

  private xmlAutorizadoSemFila(chave: string): string | null {
    for (const nome of [`${chave}-nfe.xml`, `${chave}-procNFe.xml`, `${chave}.xml`]) {
      const caminho = join(this.o.pastaXml, nome);
      if (existsSync(caminho)) return readFileSync(caminho, "utf8");
    }
    return null;
  }

  distribuicao(
    cnpj: string,
    uf: string,
    ambiente: Ambiente,
    ultNsu: number,
  ): Promise<ResultadoDistribuicao> {
    return this.serie(() => {
      const bruto = this.comCertificado(cnpj, uf, ambiente, () =>
        this.o.biblioteca.distribuicaoPorUltNsu(codigoDaUf(uf), cnpj, ultNsu),
      );
      const r = interpretarDistribuicao(bruto);
      return {
        cStat: r.cStat,
        motivo: r.xMotivo,
        ultNSU: r.ultNSU,
        maxNSU: r.maxNSU,
        documentos: r.documentos,
      };
    });
  }

  manifestar(
    cnpj: string,
    uf: string,
    ambiente: Ambiente,
    chave: string,
    tipo: string,
    justificativa: string | null,
  ): Promise<Resultado> {
    return this.serie(() => {
      if (!["210200", "210210", "210220", "210240"].includes(tipo))
        throw new Error("Tipo de manifestação inválido.");
      const ini = [
        "[EVENTO]",
        "idLote=1",
        "[EVENTO001]",
        `chNFe=${chave}`,
        "cOrgao=91", // Ambiente Nacional
        `CNPJ=${cnpj}`,
        `dhEvento=${dataHoraEvento()}`,
        `tpEvento=${tipo}`,
        "nSeqEvento=1",
        "versaoEvento=1.00",
        ...(justificativa
          ? [`detEvento.xJust=${justificativa.replace(/[\r\n]+/g, " ").trim()}`]
          : []),
      ].join("\n");
      const r = interpretarEvento(
        this.comCertificado(cnpj, uf, ambiente, () => this.o.biblioteca.enviarEvento(1, ini)),
      );
      return {
        status: statusDoEvento(r.cStat),
        chave,
        codigo_status: r.cStat,
        motivo: r.xMotivo,
        protocolo: r.nProt,
      };
    });
  }

  statusServico(cnpj: string, uf: string, ambiente: Ambiente) {
    return this.serie(() => {
      const bruto = this.comCertificado(cnpj, uf, ambiente, () =>
        this.o.biblioteca.statusServico(),
      );
      const r = interpretarResposta(bruto, "");
      return { codigo_status: r.cStat, motivo: r.xMotivo };
    });
  }
}
