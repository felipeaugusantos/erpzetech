/** Motor de mentira para testes e para ensaiar a integração sem certificado nem SEFAZ. */
import type {
  Ambiente,
  MotorFiscal,
  PedidoInutilizacao,
  Resultado,
  ResultadoDistribuicao,
} from "./motor.ts";
import type { NotaMontada } from "./xml.ts";

export class MotorSimulado implements MotorFiscal {
  readonly notas = new Map<string, Resultado>();
  readonly chamadas: string[] = [];
  proximoCodigo = 100;

  async enviar(nota: NotaMontada): Promise<Resultado> {
    this.chamadas.push(`enviar:${nota.chave}`);
    const codigo = this.proximoCodigo;
    const r: Resultado = {
      status: codigo === 100 ? "autorizado" : "rejeitado",
      chave: nota.chave,
      codigo_status: codigo,
      motivo: codigo === 100 ? "Autorizado o uso da NF-e (simulado)" : "Rejeição simulada",
      protocolo: codigo === 100 ? "135000000000001" : null,
      xml: nota.xml,
    };
    this.notas.set(nota.chave, r);
    return r;
  }

  async consultar(chave: string, _ambiente: Ambiente): Promise<Resultado> {
    this.chamadas.push(`consultar:${chave}`);
    const r = this.notas.get(chave);
    if (!r)
      return {
        status: "rejeitado",
        chave,
        codigo_status: 217,
        motivo: "NF-e não consta na base de dados da SEFAZ",
        protocolo: null,
      };
    return r;
  }

  async cancelar(
    chave: string,
    justificativa: string,
    _protocolo: string | null,
    _ambiente: Ambiente,
  ): Promise<Resultado> {
    this.chamadas.push(`cancelar:${chave}:${justificativa}`);
    const r: Resultado = {
      status: "cancelado",
      chave,
      codigo_status: 135,
      motivo: "Evento registrado e vinculado a NF-e (simulado)",
      protocolo: "135000000000002",
    };
    this.notas.set(chave, r);
    return r;
  }

  async cartaCorrecao(chave: string, correcao: string, sequencia: number): Promise<Resultado> {
    this.chamadas.push(`cce:${chave}:${sequencia}:${correcao}`);
    return {
      status: "registrado",
      chave,
      codigo_status: 135,
      motivo: "Evento registrado e vinculado a NF-e (simulado)",
      protocolo: "135000000000003",
    };
  }

  async inutilizar(p: PedidoInutilizacao): Promise<Resultado> {
    this.chamadas.push(`inutilizar:${p.serie}:${p.numeroInicial}-${p.numeroFinal}`);
    return {
      status: "registrado",
      chave: "",
      codigo_status: 102,
      motivo: "Inutilização de número homologada (simulado)",
      protocolo: "135000000000004",
    };
  }

  async xmlAutorizado(chave: string): Promise<string | null> {
    return this.notas.get(chave)?.status === "autorizado" ? `<nfeProc>${chave}</nfeProc>` : null;
  }

  async danfePdf(chave: string): Promise<Buffer | null> {
    return this.notas.get(chave)?.status === "autorizado"
      ? Buffer.from(`%PDF-1.4 simulado ${chave}`)
      : null;
  }

  /** Respostas da distribuição, na ordem em que serão pedidas. */
  respostasDistribuicao: ResultadoDistribuicao[] = [];
  pedidosDistribuicao: number[] = [];

  async distribuicao(
    _c: string,
    _u: string,
    _a: Ambiente,
    ultNsu: number,
  ): Promise<ResultadoDistribuicao> {
    this.pedidosDistribuicao.push(ultNsu);
    return (
      this.respostasDistribuicao.shift() ?? {
        cStat: 137,
        motivo: "Nenhum documento localizado",
        ultNSU: ultNsu,
        maxNSU: ultNsu,
        documentos: [],
      }
    );
  }

  async manifestar(
    _c: string,
    _u: string,
    _a: Ambiente,
    chave: string,
    tipo: string,
  ): Promise<Resultado> {
    this.chamadas.push(`manifestar:${chave}:${tipo}`);
    return {
      status: "registrado",
      chave,
      codigo_status: 135,
      motivo: "Evento registrado (simulado)",
      protocolo: "891000000000001",
    };
  }

  async statusServico(): Promise<{ codigo_status: number | null; motivo: string | null }> {
    return { codigo_status: 107, motivo: "Serviço em Operação (simulado)" };
  }
}
