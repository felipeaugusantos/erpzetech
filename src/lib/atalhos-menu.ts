export type TelaAtalho = { to: string; label: string };

export function chaveFavoritos(usuario: string, empresa: string): string {
  return `erp:favoritos:${usuario}:${empresa}`;
}

export function favoritosPermitidos(valor: unknown, telas: TelaAtalho[]): string[] {
  if (!Array.isArray(valor)) return [];
  const permitidas = new Set(telas.map((tela) => tela.to));
  return [
    ...new Set(valor.filter((to): to is string => typeof to === "string" && permitidas.has(to))),
  ];
}

export function acoesPermitidas(telas: TelaAtalho[], roles: string[]): string[] {
  return ["/pdv", "/produtos", "/clientes", "/pets"].filter(
    (to) =>
      telas.some((tela) => tela.to === to) &&
      (to !== "/pets" ||
        roles.some((role) => ["administrador", "gestor", "vendedor", "caixa"].includes(role))),
  );
}
