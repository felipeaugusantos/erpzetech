/** Quem abre "Usuários e perfis" (tela e item do menu). As ações da tela continuam só do administrador. */
export function podeAbrirUsuarios(roles: readonly string[] | undefined): boolean {
  return (roles ?? []).some((r) => r === "administrador" || r === "gestor");
}
