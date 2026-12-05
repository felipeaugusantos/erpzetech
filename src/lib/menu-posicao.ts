export type PosicaoMenu = "lateral" | "superior";

export function posicaoMenuEmpresa(
  empresa: { posicao_menu?: string | null } | null | undefined,
): PosicaoMenu {
  return empresa?.posicao_menu === "superior" ? "superior" : "lateral";
}
