export type Raca = { id: string; nome: string; especie: string; ativo: boolean };

export const PERFIS_CADASTRO_RACA = ["administrador", "gestor", "vendedor", "caixa", "veterinario"];
export const podeCadastrarRaca = (roles: readonly string[]) =>
  roles.some((r) => PERFIS_CADASTRO_RACA.includes(r));

export function erroDaRaca(nome: string, especie: string): string | null {
  if (!nome.trim() || nome.trim().length > 60) return "Informe a raça com até 60 letras.";
  if (!["cao", "gato", "outro"].includes(especie)) return "Escolha a espécie.";
  return null;
}

export const normalizarBuscaRaca = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

export function racasSelecionaveis(racas: readonly Raca[], especie?: string): Raca[] {
  return racas.filter((r) => r.ativo && (!especie || r.especie === especie));
}
