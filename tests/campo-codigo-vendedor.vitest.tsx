import React from "react";
import { act, create } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import { CampoCodigoVendedor } from "../src/components/app/CampoCodigoVendedor";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function montar(codigo: string) {
  const onSalvar = vi.fn();
  const tela = (c: string) => (
    <CampoCodigoVendedor codigo={c} rotulo="Código de Ana" onSalvar={onSalvar} />
  );
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(tela(codigo));
  });
  const campo = () => r.root.findByType("input");
  return {
    onSalvar,
    campo,
    atualizar: (c: string) => act(() => r.update(tela(c))),
    digitar: (value: string) => act(() => campo().props.onChange({ target: { value } })),
    sair: () => act(() => campo().props.onBlur({ target: { value: campo().props.value } })),
  };
}

it("código mudado fora do campo aparece nele, e passar por ele não grava o antigo", () => {
  const t = montar("001");
  t.atualizar("002");
  expect(t.campo().props.value).toBe("002");
  t.sair();
  expect(t.onSalvar).not.toHaveBeenCalled();
});

it("salva ao sair só quando o código foi alterado", () => {
  const t = montar("001");
  t.sair();
  t.digitar(" 001 ");
  t.sair();
  expect(t.onSalvar).not.toHaveBeenCalled();
  t.digitar("007");
  t.sair();
  expect(t.onSalvar).toHaveBeenCalledExactlyOnceWith("007");
});
