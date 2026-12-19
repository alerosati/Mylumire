import { createFileRoute } from "@tanstack/react-router";
import { RolePanel } from "@/components/app/RolePanel";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/marcas")({
  head: () => pageHead("Painel de marcas", "Área reservada a marcas autorizadas no Mylumire."),
  component: () => <RolePanel area="marcas" title="Painel de marcas" />,
});
