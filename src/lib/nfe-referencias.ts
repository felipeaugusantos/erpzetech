// Quais notas a NF-e transmitida referencia (ide/NFref). Só devolução, complementar e ajuste referenciam outra
// nota; a venda normal não referencia nenhuma, nem a NFC-e: NF-e que referencia NFC-e é rejeitada pela Sefaz.

import { ideAjuste } from "./nfe-ajuste.ts";
import { ideComplementar } from "./nfe-complementar.ts";
import { ideDevolucao } from "./nfe-devolucao.ts";

export type OrigensDaNota = {
  /** Chaves das NF-e de venda, quando a nota é devolução de venda. */
  chavesVenda?: readonly string[] | null;
  /** Chave da NF-e de entrada, quando a nota é devolução de compra. */
  chaveCompra?: string | null;
  chaveComplementada?: string | null;
  chaveAjustada?: string | null;
};

/** Campos do ide que mudam quando a nota referencia outra; vazio na venda normal. */
export function ideReferencias(o: OrigensDaNota) {
  return {
    ...(o.chavesVenda ? ideDevolucao(o.chavesVenda) : {}),
    ...(o.chaveCompra ? ideDevolucao([o.chaveCompra], false) : {}),
    ...(o.chaveComplementada ? ideComplementar(o.chaveComplementada) : {}),
    ...(o.chaveAjustada ? ideAjuste(o.chaveAjustada) : {}),
  };
}
