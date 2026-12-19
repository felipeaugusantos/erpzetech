/**
 * Notas recebidas: distribuição DF-e por NSU e manifestação do destinatário, com o histórico guardado em disco
 * (substitui o que a ACBr API guardava). Um diretório por CNPJ + ambiente:
 *   estado.json (NSU e próxima consulta permitida), docs.json (índice das notas), consultas.json (últimas 50),
 *   manifestacoes.json (resultado de cada evento), config.json (busca/ciência automáticas).
 * A SEFAZ bloqueia o CNPJ que consulta além do permitido (656): depois de "sem documentos novos" (137) ou de
 * alcançar o último NSU, nada é consultado por 1 hora, mesmo que o ERP peça.
 */
import { randomUUID } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import type { Ambiente, DocumentoDistribuido, MotorFiscal } from "./motor.ts";

export type DocumentoRecebido = DocumentoDistribuido & { manifestacoes: string[] };

export type Consulta = {
  id: string;
  status: "concluido" | "aguardando" | "erro";
  created_at: string;
  data_hora_resposta: string | null;
  motivo_status: string | null;
  ultimo_nsu: number | null;
  max_nsu: number | null;
  documentos: string[];
};

export type ConfigDistribuicao = {
  distribuicao_automatica: boolean;
  distribuicao_intervalo_horas: number;
  ciencia_automatica: boolean;
};

type Estado = {
  ultimoNsu: number;
  maxNsu: number;
  proximaConsulta: string | null;
  ultimaConsulta: string | null;
};

const UMA_HORA = 3_600_000;
const CONCLUSIVAS = new Set(["210200", "210220", "210240"]);

export class Distribuicao {
  private readonly raiz: string;
  private readonly motor: MotorFiscal;
  private readonly agora: () => Date;

  constructor(opcoes: { pasta: string; motor: MotorFiscal; agora?: () => Date }) {
    this.raiz = opcoes.pasta;
    this.motor = opcoes.motor;
    this.agora = opcoes.agora ?? (() => new Date());
    mkdirSync(this.raiz, { recursive: true, mode: 0o700 });
  }

  private dir(cnpj: string, ambiente: Ambiente): string {
    if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj)) throw new Error("CNPJ inválido.");
    const d = join(this.raiz, `${cnpj}-${ambiente}`);
    mkdirSync(d, { recursive: true, mode: 0o700 });
    return d;
  }

  private ler<T>(cnpj: string, ambiente: Ambiente, arquivo: string, padrao: T): T {
    const caminho = join(this.dir(cnpj, ambiente), arquivo);
    if (!existsSync(caminho)) return padrao;
    return JSON.parse(readFileSync(caminho, "utf8")) as T;
  }

  private gravar(cnpj: string, ambiente: Ambiente, arquivo: string, valor: unknown): void {
    const caminho = join(this.dir(cnpj, ambiente), arquivo);
    const temp = `${caminho}.${randomUUID()}.tmp`;
    writeFileSync(temp, JSON.stringify(valor), { mode: 0o600 });
    renameSync(temp, caminho); // troca atômica: queda no meio não deixa o índice pela metade
  }

  config(cnpj: string, ambiente: Ambiente): ConfigDistribuicao {
    return this.ler(cnpj, ambiente, "config.json", {
      distribuicao_automatica: false,
      distribuicao_intervalo_horas: 24,
      ciencia_automatica: false,
    });
  }

  salvarConfig(cnpj: string, ambiente: Ambiente, c: ConfigDistribuicao): ConfigDistribuicao {
    const horas = Math.trunc(Number(c.distribuicao_intervalo_horas));
    if (!Number.isFinite(horas) || horas < 1 || horas > 24)
      throw new Error("O intervalo vai de 1 a 24 horas.");
    const nova = {
      distribuicao_automatica: c.distribuicao_automatica === true,
      distribuicao_intervalo_horas: horas,
      ciencia_automatica: c.ciencia_automatica === true,
    };
    this.gravar(cnpj, ambiente, "config.json", nova);
    return nova;
  }

  consultas(cnpj: string, ambiente: Ambiente, limite = 10): Consulta[] {
    return this.ler<Consulta[]>(cnpj, ambiente, "consultas.json", []).slice(0, limite);
  }

  consulta(cnpj: string, ambiente: Ambiente, id: string): Consulta | null {
    return this.consultas(cnpj, ambiente, 50).find((c) => c.id === id) ?? null;
  }

  /**
   * Busca notas novas. Respeita a espera da SEFAZ: dentro dela devolve "aguardando" sem consultar.
   * `uf` é a UF do destinatário (cUFAutor).
   */
  async buscar(cnpj: string, uf: string, ambiente: Ambiente): Promise<Consulta> {
    const agora = this.agora();
    const estado = this.ler<Estado>(cnpj, ambiente, "estado.json", {
      ultimoNsu: 0,
      maxNsu: 0,
      proximaConsulta: null,
      ultimaConsulta: null,
    });
    const nova: Consulta = {
      id: randomUUID(),
      status: "concluido",
      created_at: agora.toISOString(),
      data_hora_resposta: null,
      motivo_status: null,
      ultimo_nsu: estado.ultimoNsu,
      max_nsu: estado.maxNsu,
      documentos: [],
    };
    if (estado.proximaConsulta && agora < new Date(estado.proximaConsulta)) {
      nova.status = "aguardando";
      nova.motivo_status = `Nova consulta liberada em ${estado.proximaConsulta} (limite da SEFAZ).`;
      return nova; // não vai para o histórico: não houve consulta
    }

    const indice = this.ler<Record<string, DocumentoRecebido>>(cnpj, ambiente, "docs.json", {});
    let espera = 0;
    try {
      for (let volta = 0; volta < 10; volta++) {
        const r = await this.motor.distribuicao(cnpj, uf, ambiente, estado.ultimoNsu);
        nova.motivo_status = r.motivo;
        if (r.cStat === 656) {
          espera = UMA_HORA; // consumo indevido: a SEFAZ mandou esperar
          break;
        }
        if (r.cStat === 137) {
          espera = UMA_HORA; // sem documentos novos
          break;
        }
        if (r.cStat !== 138) {
          nova.status = "erro";
          break;
        }
        for (const d of r.documentos) {
          const antigo = indice[d.chave];
          // a nota completa vale mais que o resumo; as manifestações já feitas não se perdem
          if (antigo && !antigo.resumo && d.resumo) continue;
          indice[d.chave] = { ...d, manifestacoes: antigo?.manifestacoes ?? [] };
          if (!nova.documentos.includes(d.chave)) nova.documentos.push(d.chave);
        }
        const anterior = estado.ultimoNsu;
        estado.ultimoNsu = r.ultNSU ?? estado.ultimoNsu;
        estado.maxNsu = r.maxNSU ?? estado.maxNsu;
        if (estado.ultimoNsu >= estado.maxNsu || estado.ultimoNsu <= anterior) {
          espera = UMA_HORA;
          break;
        }
      }
    } catch (e) {
      nova.status = "erro";
      nova.motivo_status = e instanceof Error ? e.message : "Falha na consulta.";
      espera = 15 * 60_000;
    }

    const fim = this.agora();
    estado.ultimaConsulta = fim.toISOString();
    estado.proximaConsulta = espera ? new Date(fim.getTime() + espera).toISOString() : null;
    nova.data_hora_resposta = fim.toISOString();
    nova.ultimo_nsu = estado.ultimoNsu;
    nova.max_nsu = estado.maxNsu;
    this.gravar(cnpj, ambiente, "docs.json", indice);
    this.gravar(cnpj, ambiente, "estado.json", estado);
    this.gravar(cnpj, ambiente, "consultas.json", [nova, ...this.consultas(cnpj, ambiente, 49)]);
    return nova;
  }

  /** Lista no formato da ACBr API (`data`, `@count`). `conclusiva`: só notas sem manifestação conclusiva. */
  listar(
    cnpj: string,
    ambiente: Ambiente,
    o: { semConclusiva: boolean; top: number; skip: number },
  ) {
    const todas = Object.values(
      this.ler<Record<string, DocumentoRecebido>>(cnpj, ambiente, "docs.json", {}),
    )
      .filter((d) => !o.semConclusiva || !d.manifestacoes.some((m) => CONCLUSIVAS.has(m)))
      .sort((a, b) => String(b.data_emissao ?? "").localeCompare(String(a.data_emissao ?? "")));
    const pagina = todas.slice(o.skip, o.skip + o.top).map(({ manifestacoes: _m, ...resto }) => ({
      chave_acesso: resto.chave,
      ...resto,
    }));
    return { data: pagina, "@count": todas.length };
  }

  /** Manifesta e guarda o resultado; o tipo entra no índice só quando a SEFAZ registrou. */
  async manifestar(
    cnpj: string,
    uf: string,
    ambiente: Ambiente,
    chave: string,
    tipo: string,
    justificativa: string | null,
  ) {
    const r = await this.motor.manifestar(cnpj, uf, ambiente, chave, tipo, justificativa);
    const id = randomUUID();
    const resultado = {
      id,
      status:
        r.status === "registrado"
          ? "registrado"
          : r.status === "processando"
            ? "pendente"
            : "rejeitado",
      numero_protocolo: r.protocolo,
      motivo_status: r.motivo,
      chave_acesso: chave,
      tipo_evento: tipo,
    };
    const todos = this.ler<Record<string, unknown>>(cnpj, ambiente, "manifestacoes.json", {});
    todos[id] = resultado;
    this.gravar(cnpj, ambiente, "manifestacoes.json", todos);
    if (resultado.status === "registrado") {
      const indice = this.ler<Record<string, DocumentoRecebido>>(cnpj, ambiente, "docs.json", {});
      const doc = indice[chave];
      if (doc && !doc.manifestacoes.includes(tipo)) {
        doc.manifestacoes.push(tipo);
        this.gravar(cnpj, ambiente, "docs.json", indice);
      }
    }
    return resultado;
  }

  manifestacao(cnpj: string, ambiente: Ambiente, id: string): unknown | null {
    return this.ler<Record<string, unknown>>(cnpj, ambiente, "manifestacoes.json", {})[id] ?? null;
  }

  /** Empresas com pasta de distribuição (para o agendador). */
  pares(): { cnpj: string; ambiente: Ambiente }[] {
    return readdirSync(this.raiz)
      .map((n: string) => /^([0-9A-Z]{14})-(homologacao|producao)$/.exec(n))
      .filter((m: RegExpExecArray | null): m is RegExpExecArray => m !== null)
      .map((m: RegExpExecArray) => ({ cnpj: m[1] as string, ambiente: m[2] as Ambiente }));
  }

  estado(cnpj: string, ambiente: Ambiente) {
    return this.ler<Estado>(cnpj, ambiente, "estado.json", {
      ultimoNsu: 0,
      maxNsu: 0,
      proximaConsulta: null,
      ultimaConsulta: null,
    });
  }

  semCiencia(cnpj: string, ambiente: Ambiente): string[] {
    return Object.values(
      this.ler<Record<string, DocumentoRecebido>>(cnpj, ambiente, "docs.json", {}),
    )
      .filter((d) => d.manifestacoes.length === 0)
      .map((d) => d.chave);
  }
}
