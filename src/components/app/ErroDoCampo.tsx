export function ErroDoCampo({ id, erro }: { id: string; erro: string | undefined }) {
  if (!erro) return null;
  return (
    <p id={`${id}-erro`} className="mt-1 text-xs text-destructive">
      {erro}
    </p>
  );
}

export function Obrigatorio() {
  return <span aria-hidden> *</span>;
}
