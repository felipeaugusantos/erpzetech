import { useState } from "react";

import { Input } from "@/components/ui/input";

type Props = { codigo: string; rotulo: string; onSalvar: (codigo: string) => void };

/**
 * Código do vendedor na lista de usuários; salva ao sair do campo. Quando o gravado muda por outro caminho (diálogo de
 * edição, outra pessoa), o campo recomeça dele: um valor antigo na tela seria gravado de volta ao passar com Tab.
 */
export function CampoCodigoVendedor(props: Props) {
  return <Campo key={props.codigo} {...props} />;
}

function Campo({ codigo, rotulo, onSalvar }: Props) {
  const [valor, setValor] = useState(codigo);
  return (
    <Input
      className="mx-auto h-9 w-20 text-center font-mono"
      value={valor}
      placeholder="001"
      aria-label={rotulo}
      onChange={(e) => setValor(e.target.value)}
      onBlur={() => {
        if (valor.trim() !== codigo.trim()) onSalvar(valor);
      }}
    />
  );
}
