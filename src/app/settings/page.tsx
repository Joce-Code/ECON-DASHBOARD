import { getAlertRules } from "./actions";
import SettingsForm from "@/components/SettingsForm";

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const alertRules = await getAlertRules();

  return (
    <div className="space-y-8">
      <div className="space-y-1.5">
        <h1 className="apple-large-title">Central de Alertas</h1>
        <p className="text-sm text-[var(--text-secondary)] max-w-[64ch]">
          Configure gatilhos numéricos para os indicadores do Banco Central e receba notificação automática por e-mail.
        </p>
      </div>

      <SettingsForm initialAlertRules={alertRules || []} />
    </div>
  );
}
