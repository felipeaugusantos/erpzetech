import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PhoneOff } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { telefoneWhatsApp } from "@/lib/contato-pet";
import { AVISO_TUTOR_SEM_TELEFONE, tutorTemTelefone } from "@/lib/tutor-novo";

/** Telefone do tutor nas listas de vacina; sem número que sirva para o WhatsApp, avisa que o lembrete não sai. */
export function TelefoneDoTutor({ telefone }: { telefone: string | null | undefined }) {
  if (telefoneWhatsApp(telefone))
    return <span className="block text-xs text-muted-foreground">{telefone}</span>;
  return (
    <span className="mt-0.5 flex items-start gap-1 text-xs font-medium text-amber-700">
      <PhoneOff className="mt-0.5 size-3 shrink-0" aria-hidden />
      <span>
        {telefone?.trim() ? `${telefone} (sem DDD ou incompleto)` : "Sem telefone"}: lembrete não
        será enviado
      </span>
    </span>
  );
}

/** Aviso no cartão vacinal quando o tutor do pet não tem telefone para receber o lembrete. Sem conexão ou sem leitura, não mostra nada. */
export function AvisoTutorSemTelefone({ petId }: { petId: string }) {
  const { data } = useQuery({
    queryKey: ["clientes", "telefone-do-tutor", petId],
    enabled: !!petId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pets")
        .select("cliente_id, clientes(telefone, whatsapp)")
        .eq("id", petId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  if (!data?.clientes) return null;
  if (tutorTemTelefone(data.clientes.telefone, data.clientes.whatsapp)) return null;
  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-warning/50 bg-warning/10 p-3 text-sm"
    >
      <PhoneOff className="size-4 shrink-0 text-amber-700" aria-hidden />
      <p className="min-w-0 flex-1 font-medium">{AVISO_TUTOR_SEM_TELEFONE}</p>
      <Link
        to="/clientes"
        search={{ editar: data.cliente_id }}
        className="font-medium text-primary underline underline-offset-2"
      >
        Informar telefone
      </Link>
    </div>
  );
}
