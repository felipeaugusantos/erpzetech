import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { entrarComUsuarioOuEmail } from "@/lib/login-cliente";
import { pareceEmail } from "@/lib/usuario-login";
import { ZeLogo } from "@/components/app/ZeLogo";
import { BannerLogin } from "@/components/app/BannerLogin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  // ?aba=criar abre a tela de acesso direto na aba "Criar conta" (botões de teste grátis da página inicial)
  validateSearch: (busca: Record<string, unknown>): { aba?: "criar" } =>
    busca["aba"] === "criar" ? { aba: "criar" } : {},
  head: () => ({
    meta: [
      { title: "Entrar — EZRA ERP" },
      {
        name: "description",
        content:
          "Acesse o EZRA ERP para gerenciar vendas, estoque, compras, financeiro e notas fiscais da sua empresa.",
      },
      { property: "og:title", content: "Entrar no EZRA ERP" },
      {
        property: "og:description",
        content:
          "Vendas, estoque, compras, financeiro e notas fiscais da sua empresa em um só lugar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { aba } = Route.useSearch();
  const [loading, setLoading] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [nome, setNome] = useState("");
  // quem entra por usuário informa também a empresa (o link dela); quem entra por e-mail não precisa
  const [empresa, setEmpresa] = useState("");
  const [usuarioOuEmail, setUsuarioOuEmail] = useState("");

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setLoading("login");
    try {
      await entrarComUsuarioOuEmail(usuarioOuEmail, senha, empresa);
    } catch (erro) {
      setLoading(null);
      toast.error("Não foi possível entrar", { description: (erro as Error).message });
      return;
    }
    setLoading(null);
    navigate({ to: "/dashboard" });
  }

  async function criarConta(e: React.FormEvent) {
    e.preventDefault();
    setLoading("signup");
    const { data, error } = await supabase.auth.signUp({
      email,
      password: senha,
      options: { emailRedirectTo: window.location.origin, data: { nome } },
    });
    setLoading(null);
    if (error) {
      toast.error("Não foi possível criar a conta", { description: error.message });
      return;
    }
    if (!data.session) {
      toast.success("Confirme seu e-mail", {
        description: "Enviamos um link de confirmação para concluir o cadastro.",
      });
      return;
    }
    navigate({ to: "/dashboard" });
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="grid grid-cols-[auto_minmax(0,1fr)] items-stretch">
        <Link
          to="/"
          className="flex items-center gap-2 bg-sidebar px-6 py-4 text-sidebar-foreground"
        >
          <ZeLogo />
          <span className="font-display text-lg font-bold tracking-wide">EZRA ERP</span>
        </Link>
        <div className="flex items-center justify-end bg-primary px-6 text-right text-sm font-semibold text-primary-foreground">
          <span className="truncate">Gestão completa para o seu negócio crescer</span>
        </div>
      </header>
      <div className="grid flex-1 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <div className="flex items-center justify-center p-6">
          <div className="w-full max-w-sm">
            <div className="mb-6 lg:hidden">
              <ZeLogo className="size-10" />
            </div>
            <h1 className="font-display text-2xl font-bold">Bem-vindo de volta</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Informe seu usuário ou e-mail e a senha. Se entrar com usuário, informe também o
              código ou link da sua empresa.
            </p>

            <Tabs defaultValue={aba === "criar" ? "signup" : "login"} className="mt-6">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Entrar</TabsTrigger>
                <TabsTrigger value="signup">Criar conta</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={entrar} className="space-y-3">
                  <div>
                    <Label htmlFor="usuario">Usuário ou e-mail</Label>
                    <Input
                      id="usuario"
                      required
                      autoComplete="username"
                      value={usuarioOuEmail}
                      onChange={(e) => setUsuarioOuEmail(e.target.value)}
                      placeholder="seu.usuario ou voce@empresa.com.br"
                    />
                  </div>
                  {usuarioOuEmail.trim() !== "" && !pareceEmail(usuarioOuEmail) && (
                    <div>
                      <Label htmlFor="empresa">Código ou link da sua empresa</Label>
                      <Input
                        id="empresa"
                        required
                        value={empresa}
                        onChange={(e) => setEmpresa(e.target.value)}
                        placeholder="Ex: sua-empresa ou código de acesso"
                      />
                      <p className="mt-1 text-xs text-muted-foreground">
                        Peça o link personalizado ou o código de acesso ao administrador da sua
                        loja.
                      </p>
                    </div>
                  )}
                  <div>
                    <Label htmlFor="senha">Senha</Label>
                    <Input
                      id="senha"
                      type="password"
                      required
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading === "login"}>
                    {loading === "login" && <Loader2 className="mr-2 size-4 animate-spin" />}
                    Entrar
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup">
                <form onSubmit={criarConta} className="space-y-3">
                  <div>
                    <Label htmlFor="nome">Nome completo</Label>
                    <Input
                      id="nome"
                      required
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      placeholder="Seu nome"
                    />
                  </div>
                  <div>
                    <Label htmlFor="email2">E-mail</Label>
                    <Input
                      id="email2"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="senha2">Senha</Label>
                    <Input
                      id="senha2"
                      type="password"
                      required
                      minLength={6}
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading === "signup"}>
                    {loading === "signup" && <Loader2 className="mr-2 size-4 animate-spin" />}
                    Criar conta
                  </Button>
                </form>
              </TabsContent>
            </Tabs>

            <Link
              to="/ze-tech-login"
              className="mt-5 flex w-full items-center justify-center rounded-md border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              Entrar no Painel EZRA (equipe)
            </Link>

            <p className="mt-6 text-center text-xs text-muted-foreground">
              Acesso protegido e criptografado • <strong>EZRA ERP</strong>
              <br />
              Dúvidas ou problemas de acesso? Fale com o suporte EZRA no WhatsApp:{" "}
              <a
                href="https://wa.me/5516988547561"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-foreground underline-offset-2 hover:underline"
              >
                (16) 98854-7561
              </a>
              .
            </p>
            <p className="mt-2 text-center text-xs text-muted-foreground">Desenvolvido por EZRA</p>
          </div>
        </div>
        <BannerLogin />
      </div>
    </div>
  );
}
