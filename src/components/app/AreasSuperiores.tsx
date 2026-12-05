import { useEffect, useRef, useState } from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type AreaSuperior = { label: string; icon: LucideIcon };

export function AreasSuperiores({
  areas,
  atual,
  aberta,
  aoSelecionar,
}: {
  areas: AreaSuperior[];
  atual: string | undefined;
  aberta: string | undefined;
  aoSelecionar: (label: string) => void;
}) {
  const container = useRef<HTMLElement>(null);
  const medidas = useRef<HTMLDivElement>(null);
  const [quantidade, setQuantidade] = useState(0);

  useEffect(() => {
    const nav = container.current;
    const medidor = medidas.current;
    if (!nav || !medidor) return;
    const atualizar = () => {
      const larguras = Array.from(medidor.children).map(
        (item) => item.getBoundingClientRect().width,
      );
      const disponivel = nav.clientWidth;
      const total = larguras.reduce((soma, largura) => soma + largura, 0);
      if (total <= disponivel) {
        setQuantidade(areas.length);
        return;
      }
      // Reserva o espaço do seletor de áreas que não couberem na barra.
      let usado = 104;
      let cabem = 0;
      for (const largura of larguras) {
        if (usado + largura > disponivel) break;
        usado += largura;
        cabem += 1;
      }
      setQuantidade(cabem);
    };
    atualizar();
    const observer = new ResizeObserver(atualizar);
    observer.observe(nav);
    observer.observe(medidor);
    return () => observer.disconnect();
  }, [areas]);

  const visiveis = areas.slice(0, quantidade);
  const restantes = areas.slice(quantidade);
  const ativaNoMenu = restantes.some((area) => area.label === atual);
  return (
    <nav
      ref={container}
      aria-label="Áreas do sistema"
      className="relative flex h-12 min-w-0 items-center overflow-hidden bg-rail text-rail-foreground"
    >
      <div
        ref={medidas}
        aria-hidden="true"
        className="pointer-events-none invisible absolute flex w-max text-sm font-medium"
      >
        {areas.map((area) => (
          <span key={area.label} className="flex items-center gap-2 whitespace-nowrap px-3">
            <area.icon className="size-4 shrink-0" />
            {area.label}
          </span>
        ))}
      </div>
      {visiveis.map((area) => (
        <Button
          key={area.label}
          variant="ghost"
          onClick={() => aoSelecionar(area.label)}
          aria-current={area.label === atual ? "page" : undefined}
          aria-expanded={area.label === aberta}
          className={cn(
            "h-12 shrink-0 rounded-none px-3 text-rail-foreground hover:bg-rail-foreground/10 hover:text-rail-foreground",
            area.label === atual
              ? "bg-rail-active text-rail-active-foreground hover:bg-rail-active hover:text-rail-active-foreground"
              : area.label === aberta && "bg-rail-foreground/10",
          )}
        >
          <area.icon />
          {area.label}
        </Button>
      ))}
      {restantes.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              aria-label="Mais áreas"
              className={cn(
                "h-12 w-[104px] shrink-0 rounded-none text-rail-foreground hover:bg-rail-foreground/10 hover:text-rail-foreground",
                ativaNoMenu &&
                  "bg-rail-active text-rail-active-foreground hover:bg-rail-active hover:text-rail-active-foreground",
              )}
            >
              Mais <ChevronDown />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-h-[65dvh] w-64 overflow-y-auto">
            {restantes.map((area) => (
              <DropdownMenuItem
                key={area.label}
                onSelect={() => aoSelecionar(area.label)}
                className={cn(
                  "gap-2 whitespace-normal py-2",
                  area.label === atual && "bg-accent font-semibold text-accent-foreground",
                )}
              >
                <area.icon className="size-4 shrink-0" />
                {area.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </nav>
  );
}
