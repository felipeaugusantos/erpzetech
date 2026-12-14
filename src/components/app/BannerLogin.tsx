import { MessageCircle } from "lucide-react";

/**
 * Espaço de destaque da tela de login. Por enquanto divulga um módulo adicional do
 * próprio sistema; o mesmo espaço poderá receber banners de parceiros depois.
 */
export function BannerLogin() {
  return (
    <aside className="hidden p-8 lg:flex">
      <a
        href="https://wa.me/5516988547561?text=Quero%20saber%20do%20Assistente%20WhatsApp"
        target="_blank"
        rel="noopener noreferrer"
        className="relative flex flex-1 flex-col justify-center overflow-hidden rounded-xl bg-sidebar p-12 text-sidebar-foreground"
      >
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-sidebar-primary/20" />
        <div className="absolute -bottom-32 right-24 size-80 rounded-full bg-sidebar-primary/10" />
        <div className="relative max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sidebar-foreground/70">
            Novidade no sistema
          </p>
          <MessageCircle className="mt-6 size-12 text-sidebar-primary" />
          <h2 className="mt-4 font-display text-4xl font-bold leading-tight">
            Lembretes automáticos pelo WhatsApp
          </h2>
          <p className="mt-4 text-lg text-sidebar-foreground/80">
            Seus clientes recebem avisos de vacinas, consultas e retornos sem você precisar digitar
            nada.
          </p>
          <span className="mt-8 inline-block rounded-md bg-sidebar-primary px-6 py-3 font-semibold text-sidebar-primary-foreground">
            Quero conhecer
          </span>
          <p className="mt-10 text-xs text-sidebar-foreground/50">Adicional na mensalidade.</p>
        </div>
      </a>
    </aside>
  );
}
