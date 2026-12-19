import { createFileRoute } from "@tanstack/react-router";
import { RolePanel } from "@/components/app/RolePanel";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/parceiro")({
  head: () => pageHead("Painel do parceiro", "Área reservada a parceiros autorizados no Mylumire."),
  component: () => <RolePanel area="parceiro" title="Painel do parceiro" />,
});
