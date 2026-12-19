import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Screen, SoftCard } from "@/components/app/Screen";
import { Button } from "@/components/ui/button";
import { useApp } from "@/hooks/use-app";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/legal")({
  head: () => pageHead("Termos e privacidade", "Como o Mylumire trata a sua selfie e os seus dados, e os termos de uso."),
  component: Legal,
});

function Legal() {
  const { t } = useApp();
  return (
    <Screen nav={false}>
      <Button asChild variant="ghost" size="icon-touch" aria-label={t("common.back")}>
        <Link to="/auth"><ArrowLeft aria-hidden /></Link>
      </Button>
      <h1 className="mt-2 text-2xl font-semibold">{t("legal.title")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">Versão preliminar.</p>
      <SoftCard className="mt-5 space-y-3" >
        <h2 id="privacidade" className="text-lg font-semibold">Privacidade</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
          <li>A selfie é usada só durante o check-in, na memória do aparelho, e descartada ao sair do espelho.</li>
          <li>Fotos não são salvas, enviadas para armazenamento, colocadas em cache nem registradas em relatórios de uso.</li>
          <li>Com a sincronização ativa, preferências, lembretes e registros do diário ficam vinculados à sua conta. A autorização da câmera vale apenas neste aparelho.</li>
          <li>O Diário guarda apenas textos, ações, datas e a posição dos pontos.</li>
          <li>A câmera só abre depois da sua autorização, que pode ser retirada no Perfil.</li>
        </ul>
      </SoftCard>
      <SoftCard className="mt-4 space-y-3">
        <h2 id="termos" className="text-lg font-semibold">Termos de uso</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
          <li>O Mylumire oferece sugestões de autocuidado e conteúdo educativo. Não faz diagnóstico nem substitui orientação profissional.</li>
          <li>Antes de qualquer procedimento estético, consulte um dermatologista.</li>
          <li>Na demonstração, o retrato e os pontos são ilustrativos e não se referem a você.</li>
        </ul>
      </SoftCard>
    </Screen>
  );
}
