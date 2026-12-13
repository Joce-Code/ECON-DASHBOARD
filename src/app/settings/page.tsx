import { getAlertRules } from "./actions";
import SettingsForm from "@/components/SettingsForm";

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const alertRules = await getAlertRules();

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="apple-large-title">Central de Alertas</h1>
        <p className="text-[var(--text-secondary)] max-w-[62ch]" style={{ fontSize: 'var(--text-callout)', lineHeight: '21px' }}>
          Crie gatilhos para os indicadores do Banco Central e receba um e-mail quando o limite for cruzado.
        </p>
      </header>

      <SettingsForm initialAlertRules={alertRules || []} />
    </div>
  );
}
