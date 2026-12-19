import { createFileRoute } from "@tanstack/react-router";
import { RolePanel } from "@/components/app/RolePanel";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => pageHead("Administração", "Área reservada a administradores no Mylumire."),
  component: () => <RolePanel area="admin" title="Administração" />,
});
