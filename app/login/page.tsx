import { redirect } from "next/navigation";
import { authEnabled, authorizedNow } from "@/lib/auth";
import LoginForm from "@/components/LoginForm";

export const dynamic = "force-dynamic";

/** Solo acepta rutas internas, para no servir de redirección abierta. */
function safeNext(raw: string | string[] | undefined): string {
  const v = Array.isArray(raw) ? raw[0] : raw;
  return v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : "/";
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const next = safeNext((await searchParams).next);
  if (!authEnabled() || (await authorizedNow())) redirect(next);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <div className="pattern-band rounded-2xl border border-line bg-paper px-8 pb-8 pt-7 shadow-sm">
      <p className="text-sm uppercase tracking-[0.2em] text-crimson">Sala de reuniones</p>
      <h1 className="mt-1 font-serif text-4xl">Entrar</h1>
      <p className="mt-2 text-ink-soft">
        Esta sala es privada. Pide la clave de acceso a quien te ha pasado el enlace.
      </p>
      <LoginForm next={next} />
      </div>
    </main>
  );
}
