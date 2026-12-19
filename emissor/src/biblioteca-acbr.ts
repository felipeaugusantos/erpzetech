/**
 * Ponte com a ACBrLibNFe (biblioteca nativa .so/.dll) via FFI (koffi).
 *
 * ATENÇÃO: os nomes e assinaturas das funções NFE_* seguem a documentação da ACBrLib (versão sem "MT").
 * A biblioteca só é baixada por quem tem o ACBr Pro e NÃO foi testada aqui: rode `npm run verificar`
 * na máquina com a biblioteca instalada (chama o status do serviço da SEFAZ) antes de qualquer emissão.
 * Se a sua versão tiver outra assinatura (ex.: variante MT, que recebe um "handle"), só este arquivo muda.
 */

type Funcao = (...args: unknown[]) => number;

export type FuncoesAcbr = {
  inicializar: Funcao;
  finalizar: Funcao;
  nome: Funcao;
  configGravarValor: Funcao;
  carregarXml: Funcao;
  assinar: Funcao;
  validar: Funcao;
  enviar: Funcao;
  consultar: Funcao;
  cancelar: Funcao;
  statusServico: Funcao;
  ultimoRetorno: Funcao;
};

const TAMANHO_INICIAL = 64 * 1024;

export class BibliotecaAcbr {
  private readonly f: FuncoesAcbr;

  private constructor(f: FuncoesAcbr) {
    this.f = f;
  }

  static async carregar(caminho: string): Promise<BibliotecaAcbr> {
    type Koffi = { load(caminho: string): { func(assinatura: string): unknown } };
    const modulo = (await import("koffi")) as unknown as { default?: Koffi } & Koffi;
    const koffi: Koffi = modulo.default ?? modulo;
    const lib = koffi.load(caminho);
    const fn = (assinatura: string): Funcao => lib.func(assinatura) as Funcao;
    return new BibliotecaAcbr({
      inicializar: fn("int NFE_Inicializar(const char *arqConfig, const char *chaveCrypt)"),
      finalizar: fn("int NFE_Finalizar()"),
      nome: fn("int NFE_Nome(_Out_ uint8_t *resposta, _Inout_ int *tamanho)"),
      configGravarValor: fn(
        "int NFE_ConfigGravarValor(const char *sessao, const char *chave, const char *valor)",
      ),
      carregarXml: fn("int NFE_CarregarXML(const char *arquivoOuXml)"),
      assinar: fn("int NFE_Assinar()"),
      validar: fn("int NFE_Validar()"),
      enviar: fn(
        "int NFE_Enviar(const char *lote, bool imprimir, bool sincrono, bool zipado, _Out_ uint8_t *resposta, _Inout_ int *tamanho)",
      ),
      consultar: fn(
        "int NFE_Consultar(const char *chaveOuXml, bool extrairEventos, _Out_ uint8_t *resposta, _Inout_ int *tamanho)",
      ),
      cancelar: fn(
        "int NFE_Cancelar(const char *chave, const char *justificativa, const char *cnpj, int lote, _Out_ uint8_t *resposta, _Inout_ int *tamanho)",
      ),
      statusServico: fn("int NFE_StatusServico(_Out_ uint8_t *resposta, _Inout_ int *tamanho)"),
      ultimoRetorno: fn("int NFE_UltimoRetorno(_Out_ uint8_t *resposta, _Inout_ int *tamanho)"),
    });
  }

  /** Para testes: injeta funções já prontas. */
  static deFuncoes(f: FuncoesAcbr): BibliotecaAcbr {
    return new BibliotecaAcbr(f);
  }

  /** Chama uma função com o protocolo "buffer + tamanho". Nunca repete a operação para ler resposta grande. */
  private comResposta(funcao: Funcao, ...args: unknown[]): string {
    const buf = Buffer.alloc(TAMANHO_INICIAL);
    const tam = [TAMANHO_INICIAL];
    const rc = funcao(...args, buf, tam);
    const total = Number(tam[0] ?? 0);
    if (rc < 0) throw new Error(this.mensagemDeErro(rc));
    if (total < TAMANHO_INICIAL) return buf.toString("utf8", 0, total);
    return this.lerUltimoRetorno(total + 1);
  }

  private lerUltimoRetorno(capacidade: number): string {
    const buf = Buffer.alloc(capacidade);
    const tam = [capacidade];
    this.f.ultimoRetorno(buf, tam);
    return buf.toString("utf8", 0, Math.min(Number(tam[0] ?? 0), capacidade));
  }

  private mensagemDeErro(codigo: number): string {
    let detalhe = "";
    try {
      detalhe = this.lerUltimoRetorno(TAMANHO_INICIAL).trim();
    } catch {
      // sem detalhe
    }
    return `ACBrLibNFe retornou erro ${codigo}${detalhe ? `: ${detalhe}` : ""}`;
  }

  private simples(rc: number): void {
    if (rc < 0) throw new Error(this.mensagemDeErro(rc));
  }

  inicializar(arquivoConfig: string, chaveCrypt = ""): void {
    this.simples(this.f.inicializar(arquivoConfig, chaveCrypt));
  }
  finalizar(): void {
    this.f.finalizar();
  }
  nome(): string {
    return this.comResposta(this.f.nome);
  }
  config(sessao: string, chave: string, valor: string): void {
    this.simples(this.f.configGravarValor(sessao, chave, valor));
  }
  carregarXml(xml: string): void {
    this.simples(this.f.carregarXml(xml));
  }
  assinar(): void {
    this.simples(this.f.assinar());
  }
  validar(): void {
    this.simples(this.f.validar());
  }
  enviar(lote: string): string {
    return this.comResposta(this.f.enviar, lote, false, true, false);
  }
  consultar(chave: string): string {
    return this.comResposta(this.f.consultar, chave, false);
  }
  cancelar(chave: string, justificativa: string, cnpj: string, lote = 1): string {
    return this.comResposta(this.f.cancelar, chave, justificativa, cnpj, lote);
  }
  statusServico(): string {
    return this.comResposta(this.f.statusServico);
  }
}
