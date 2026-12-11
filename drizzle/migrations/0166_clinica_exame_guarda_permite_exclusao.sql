CREATE OR REPLACE FUNCTION public._clinica_exame_guarda()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  IF TG_OP = 'DELETE' AND public._clinica_exclusao_autorizada(OLD.id) THEN RETURN OLD; END IF;
  IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'O exame não se apaga: cancele com motivo'; END IF;
  IF OLD.situacao = 'fechado' THEN RAISE EXCEPTION 'Exame fechado não pode ser alterado: registre um adendo'; END IF;
  IF OLD.situacao = 'cancelado' THEN RAISE EXCEPTION 'Exame cancelado não muda'; END IF;
  IF NEW.tenant_id IS DISTINCT FROM OLD.tenant_id OR NEW.pet_id IS DISTINCT FROM OLD.pet_id
     OR (NEW.atendimento_id IS DISTINCT FROM OLD.atendimento_id
         AND NOT (OLD.atendimento_id IS NULL AND current_setting('app.vincular_exame', true) = 'on'))
     OR NEW.modelo_id IS DISTINCT FROM OLD.modelo_id OR NEW.veterinario_id IS DISTINCT FROM OLD.veterinario_id OR NEW.crmv IS DISTINCT FROM OLD.crmv
     OR NEW.crmv_uf IS DISTINCT FROM OLD.crmv_uf OR NEW.nome IS DISTINCT FROM OLD.nome OR NEW.tipo IS DISTINCT FROM OLD.tipo
     OR NEW.aberto_em IS DISTINCT FROM OLD.aberto_em THEN
    RAISE EXCEPTION 'Estes dados do exame não mudam';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $function$;