import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Plus, Star, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";
import {
  acoesPermitidas,
  chaveFavoritos,
  favoritosPermitidos,
  type TelaAtalho,
} from "@/lib/atalhos-menu";

export function AtalhosMenu({
  usuario,
  empresa,
  telas,
  roles,
}: {
  usuario: string;
  empresa: string;
  telas: TelaAtalho[];
  roles: string[];
}) {
  const navigate = useNavigate();
  const chave = chaveFavoritos(usuario, empresa);
  const [salvos, setSalvos] = useState<string[]>([]);
  const [busca, setBusca] = useState("");
  useEffect(() => {
    try {
      const valor: unknown = JSON.parse(localStorage.getItem(chave) ?? "[]");
      setSalvos(
        Array.isArray(valor) ? valor.filter((v): v is string => typeof v === "string") : [],
      );
    } catch {
      setSalvos([]);
    }
    setBusca("");
  }, [chave]);
  const favoritos = favoritosPermitidos(salvos, telas);
  const acoes = acoesPermitidas(telas, roles);
  function marcar(to: string) {
    const proximo = salvos.includes(to) ? salvos.filter((item) => item !== to) : [...salvos, to];
    setSalvos(proximo);
    try {
      localStorage.setItem(chave, JSON.stringify(proximo));
    } catch {
      /* permanece nesta sessão */
    }
  }
  function novo(to: string) {
    if (to === "/produtos") void navigate({ to: "/produtos", search: { criar: true } });
    if (to === "/clientes") void navigate({ to: "/clientes", search: { criar: true } });
    if (to === "/pets") void navigate({ to: "/pets", search: { criar: true } });
    if (to === "/pdv") void navigate({ to: "/pdv" });
  }
  const nomes: Record<string, string> = {
    "/produtos": "Novo produto",
    "/clientes": "Novo cliente",
    "/pets": "Novo pet / tutor",
    "/pdv": "Nova venda",
  };
  return (
    <div className="flex shrink-0 items-center gap-1">
      {acoes.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Ações rápidas" title="Ações rápidas">
              <Plus />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {acoes.map((to) => (
              <DropdownMenuItem key={to} onSelect={() => novo(to)}>
                <Plus className="mr-2 size-4" />
                {nomes[to]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Favoritos" title="Favoritos">
            <Star className={favoritos.length ? "fill-primary text-primary" : ""} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72 max-w-[calc(100vw-2rem)]">
          <DropdownMenuLabel>Favoritos</DropdownMenuLabel>
          {favoritos.length === 0 && (
            <p className="px-2 py-2 text-sm text-muted-foreground">Nenhum favorito</p>
          )}
          {favoritos.map((to) => (
            <DropdownMenuItem key={to} asChild>
              <Link to={to}>{telas.find((tela) => tela.to === to)?.label}</Link>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Fixar telas</DropdownMenuLabel>
          <div className="relative mx-2 mb-2">
            <Search className="absolute left-2 top-2.5 size-4 text-muted-foreground" />
            <Input
              aria-label="Buscar tela para favoritar"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="pl-8"
              placeholder="Buscar tela"
            />
          </div>
          <div className="max-h-60 overflow-y-auto">
            {telas
              .filter((tela) => tela.label.toLocaleLowerCase().includes(busca.toLocaleLowerCase()))
              .map((tela) => (
                <DropdownMenuCheckboxItem
                  key={tela.to}
                  checked={favoritos.includes(tela.to)}
                  onCheckedChange={() => marcar(tela.to)}
                  onSelect={(e) => e.preventDefault()}
                  className="whitespace-normal"
                >
                  {tela.label}
                </DropdownMenuCheckboxItem>
              ))}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
