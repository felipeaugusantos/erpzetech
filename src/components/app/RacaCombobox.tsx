import { useState, useSyncExternalStore } from "react";
import { onlineManager } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RacaCadastroDialog } from "@/components/app/RacaCadastroDialog";
import { useRacas } from "@/hooks/useRacas";
import { useSessionData } from "@/hooks/useSessionData";
import { ESPECIES, rotulo } from "@/lib/pet";
import { normalizarBuscaRaca, podeCadastrarRaca, racasSelecionaveis } from "@/lib/pet-racas";

export function RacaCombobox({
  id,
  value,
  onChange,
  especie,
  vazio = "Não informado",
}: {
  id: string;
  value: string;
  onChange: (nome: string) => void;
  especie?: string;
  vazio?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [cadastro, setCadastro] = useState(false);
  const [nomeCriado, setNomeCriado] = useState("");
  const { data: racas = [], isLoading, error, refetch } = useRacas();
  const { data: session } = useSessionData();
  const online = useSyncExternalStore(
    (cb) => onlineManager.subscribe(cb),
    () => onlineManager.isOnline(),
    () => true,
  );
  const lista = racasSelecionaveis(racas, especie);
  const podeCadastrar = podeCadastrarRaca(session?.roles ?? []);
  function escolher(nome: string) {
    onChange(nome);
    setAberto(false);
  }
  // Keep the existing offline clinical draft/queue flow; new online catalog writes require a confirmed response.
  if (!online)
    return (
      <div className="grid gap-1">
        <Input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={60}
          list={`${id}-opcoes`}
        />
        <datalist id={`${id}-opcoes`}>
          {lista.map((r) => (
            <option key={r.id} value={r.nome} />
          ))}
        </datalist>
        <span className="text-xs text-muted-foreground">
          Sem conexão · cadastro de raças indisponível
        </span>
      </div>
    );
  return (
    <>
      <Popover
        open={aberto}
        onOpenChange={(o) => {
          setAberto(o);
          if (o) setBusca("");
        }}
      >
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={aberto}
            className="w-full justify-between font-normal min-w-0"
          >
            <span className="truncate">{value || vazio}</span>
            <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[min(22rem,90vw)] p-0">
          <Command
            filter={(v, s) => (normalizarBuscaRaca(v).includes(normalizarBuscaRaca(s)) ? 1 : 0)}
          >
            <CommandInput placeholder="Buscar raça…" value={busca} onValueChange={setBusca} />
            <CommandList>
              <CommandEmpty>
                {isLoading
                  ? "Carregando raças…"
                  : error
                    ? "Não foi possível consultar as raças."
                    : "Nenhuma raça encontrada."}
              </CommandEmpty>
              <CommandGroup>
                <CommandItem value="__limpar" forceMount onSelect={() => escolher("")}>
                  {vazio}
                </CommandItem>
                {value && !lista.some((r) => r.nome === value) && value !== nomeCriado && (
                  <CommandItem value={value} onSelect={() => escolher(value)}>
                    {value} · cadastro anterior
                  </CommandItem>
                )}
                {nomeCriado === value && value && !lista.some((r) => r.nome === value) && (
                  <CommandItem value={value} onSelect={() => escolher(value)}>
                    {value}
                    <Check className="ml-auto size-4" />
                  </CommandItem>
                )}
                {lista.map((r) => (
                  <CommandItem
                    key={r.id}
                    value={`${r.nome} ${r.especie}`}
                    onSelect={() => escolher(r.nome)}
                  >
                    <span className="truncate">
                      {r.nome}
                      {!especie && (
                        <span className="text-muted-foreground">
                          {" "}
                          · {rotulo(ESPECIES, r.especie)}
                        </span>
                      )}
                    </span>
                    {value === r.nome && <Check className="ml-auto size-4 shrink-0" />}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
          {error && (
            <Button type="button" variant="ghost" className="w-full" onClick={() => void refetch()}>
              Tentar novamente
            </Button>
          )}
          {podeCadastrar && (
            <Button
              type="button"
              variant="ghost"
              className="w-full justify-start border-t"
              onClick={() => {
                setAberto(false);
                setCadastro(true);
              }}
            >
              <Plus className="size-4 shrink-0" />
              <span className="truncate">
                {busca.trim() ? `Cadastrar “${busca.trim()}”` : "Cadastrar nova raça"}
              </span>
            </Button>
          )}
        </PopoverContent>
      </Popover>
      {cadastro && (
        <RacaCadastroDialog
          nomeInicial={busca.trim()}
          especieInicial={especie || "cao"}
          especieFixa={Boolean(especie)}
          onFechar={() => setCadastro(false)}
          onSalva={(r) => {
            setNomeCriado(r.nome);
            onChange(r.nome);
            setCadastro(false);
          }}
        />
      )}
    </>
  );
}
