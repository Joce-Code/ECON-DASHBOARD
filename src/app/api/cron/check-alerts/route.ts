import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { createClient } from '@supabase/supabase-js';
import { getGoldKPIs } from '@/lib/data-pipeline/aggregators';

export const dynamic = 'force-dynamic'; // Garante que essa rota não seja cacheada no build

function matchesCondition(current: number, condition: string, threshold: number): boolean {
  if (!Number.isFinite(current) || !Number.isFinite(threshold)) return false;
  if (condition === '>') return current > threshold;
  if (condition === '<') return current < threshold;
  if (condition === '=') return Math.abs(current - threshold) < 0.0001;
  return false;
}

export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && req.headers.get('Authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ error: 'Supabase environment variables are missing' }, { status: 500 });
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const resendApiKey = process.env.RESEND_API_KEY;
  const resend = resendApiKey ? new Resend(resendApiKey) : null;

  try {
    const kpis = await getGoldKPIs();
    if (kpis.error) {
      throw new Error('Data pipeline falhou, abortando alertas para não gerar falsos positivos.');
    }

    const indicatorValues: Record<string, number | undefined> = {
      IPCA: kpis.ipca?.valor,
      Selic: kpis.selicMeta?.valor ?? kpis.selic?.valor,
      'Selic Meta': kpis.selicMeta?.valor,
      Dólar: kpis.dolar?.valor,
      CDI: kpis.cdi?.valor,
    };

    const { data: rules, error: dbError } = await supabase.from('alert_rules').select('*');
    if (dbError) throw dbError;

    let triggeredCount = 0;
    let sentCount = 0;
    const errors: string[] = [];

    if (rules && rules.length > 0) {
      for (const rule of rules) {
        const currentValue = indicatorValues[rule.indicator];
        if (currentValue === undefined) continue;

        if (!matchesCondition(currentValue, rule.condition, Number(rule.threshold))) {
          continue;
        }

        triggeredCount++;

        if (!resend) {
          errors.push(`RESEND_API_KEY ausente: alerta ${rule.indicator} (${rule.email_target}) não enviado.`);
          continue;
        }

        const { error: emailError } = await resend.emails.send({
          from: 'Focus Tracker <onboarding@resend.dev>',
          to: rule.email_target,
          subject: `⚠ ALERTA INSTITUCIONAL: ${rule.indicator} rompeu limite`,
          html: `
            <h2>Atenção à Tesouraria</h2>
            <p>O indicador econômico <strong>${rule.indicator}</strong> rompeu os limites de controle do portfólio.</p>
            <ul>
              <li><strong>Valor Atual (SGS/BCB):</strong> ${currentValue}</li>
              <li><strong>Limite Configurado:</strong> ${rule.condition} ${rule.threshold}</li>
            </ul>
            <p>Recomendamos a revisão imediata dos modelos de precificação de dívida (CDI).</p>
          `,
        });

        if (emailError) {
          errors.push(`Falha ao enviar para ${rule.email_target}: ${emailError.message}`);
        } else {
          sentCount++;
        }
      }
    }

    return NextResponse.json({
      success: true,
      active_rules: rules?.length || 0,
      triggered_rules: triggeredCount,
      alerts_sent: sentCount,
      ...(errors.length > 0 ? { warnings: errors } : {}),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro interno no cron de alertas';
    console.error('Cron Error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
