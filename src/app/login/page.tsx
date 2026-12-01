import { redirect } from "next/navigation";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { Suspense } from "react";
import { I18nProvider } from "@/components/i18n-provider";
import { getSession } from "@/lib/auth";
import { obterDestinoPosLogin } from "@/lib/contexto-assinatura-vencida";
import { obterEmpresaContexto } from "@/lib/empresa-context";
import { carregarBrandingLoginServidor } from "@/lib/login-branding-servidor";
import { caminhoRetornoSeguro } from "@/lib/retorno-apos-inatividade";
import { LoginForm } from "./LoginForm";
import { LoginLoadingFallback } from "./LoginLoadingFallback";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Props = {
  searchParams: Promise<{
    redirect?: string;
    lab?: string;
    slug?: string;
    cadastro?: string;
  }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const session = await getSession();
  const params = await searchParams;

  if (session?.empresaId) {
    try {
      const contexto = await obterEmpresaContexto({ persistirCookie: false });
      if (contexto) {
        const padrao = await obterDestinoPosLogin(session.empresaId);
        let destino = padrao;
        const retorno = caminhoRetornoSeguro(params.redirect);
        if (padrao.startsWith("/app") && retorno.startsWith("/app")) {
          destino = retorno;
        }
        // "/login" aqui significa sem acesso — deixa o formulário aparecer (sem loop).
        if (destino !== "/login") {
          redirect(destino);
        }
      }
    } catch (erro) {
      if (isRedirectError(erro)) throw erro;
      console.error("[LoginPage] destino pós-login", erro);
      // Não derruba o login; formulário aparece sem redirecionar.
    }
    // Sem contexto (ex.: assinatura vencida/RLS): mostra o formulário.
    // NUNCA redirecionar para /app nem fazer logout aqui — isso criava loop infinito.
  }

  const { brandingInicial, brandingLaboratorio, jaEntrou } =
    await carregarBrandingLoginServidor(params);

  return (
    <I18nProvider>
      <Suspense fallback={<LoginLoadingFallback />}>
        <div className="login-hero-shell flex flex-1 flex-col">
          <LoginForm
            brandingInicial={brandingInicial}
            brandingLaboratorio={brandingLaboratorio}
            jaEntrouInicial={jaEntrou}
          />
        </div>
      </Suspense>
    </I18nProvider>
  );
}
