import { EmptyState } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";

/** Primeira carga falhou: não há o que mostrar. */
export function ErroAoCarregar({
  aoTentar,
  className,
}: {
  aoTentar: () => void;
  className?: string;
}) {
  return (
    <div role="alert">
      <EmptyState
        {...(className ? { className } : {})}
        title="Não foi possível carregar"
        description="Confira a conexão e tente de novo."
        action={
          <Button variant="outline" size="sm" onClick={aoTentar}>
            Tentar de novo
          </Button>
        }
      />
    </div>
  );
}

/** A atualização falhou, mas a tela ainda tem os dados da carga anterior. */
export function AvisoDesatualizado({ aoTentar }: { aoTentar: () => void }) {
  return (
    <div role="alert" className="panel mb-4 flex flex-wrap items-center gap-3 p-3 text-sm">
      <span>Não foi possível atualizar. Os dados abaixo são da última carga.</span>
      <Button variant="outline" size="sm" onClick={aoTentar}>
        Tentar de novo
      </Button>
    </div>
  );
}
