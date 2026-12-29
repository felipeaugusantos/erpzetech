import { erroDoUsuario } from "./usuario-login.ts";

export type CampoUsuario = "nome" | "usuario" | "email" | "senha" | "perfis";
export type ErrosUsuario = Partial<Record<CampoUsuario, string>>;

export function erroDaSenha(senha: string): string | undefined {
  return senha.length < 8 ? "A senha deve ter pelo menos 8 caracteres" : undefined;
}

/** Mesmas regras do servidor (`usuario-admin.functions`), para o aviso aparecer no campo antes de enviar. */
export function errosDoFormulario(
  f: { nome: string; usuario: string; email: string; senha?: string; perfis: readonly string[] },
  { novo }: { novo: boolean },
): ErrosUsuario {
  const erros: ErrosUsuario = {};
  const nome = f.nome.trim();
  // o mínimo de 3 letras é só do cadastro; na edição o nome só não pode ficar vazio
  if (!nome || (novo && nome.length < 3)) erros.nome = "Informe o nome do operador";
  const usuario = erroDoUsuario(f.usuario);
  if (usuario) erros.usuario = usuario;
  const email = f.email.trim();
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    erros.email = "E-mail de contato inválido";
  const senha = novo ? erroDaSenha(f.senha ?? "") : undefined;
  if (senha) erros.senha = senha;
  if (f.perfis.length === 0) erros.perfis = "Escolha pelo menos um perfil de acesso";
  return erros;
}
