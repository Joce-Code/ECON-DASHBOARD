'use server'

import { createClient as createSupabaseAdmin } from '@supabase/supabase-js'
import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import {
  isAlertCondition,
  isAlertIndicator,
  isValidEmail,
  parseThreshold,
} from '@/lib/security/validation'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
  if (!url || !serviceKey) return null
  return createSupabaseAdmin(url, serviceKey)
}

// --- Portfolios ---

export async function getPortfolio() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { indicators: ['IPCA', 'Selic', 'Dólar'] }

  const { data, error } = await supabase
    .from('portfolios')
    .select('indicators')
    .eq('id', user.id)
    .maybeSingle()

  if (error || !data) {
    const defaultIndicators = ['IPCA', 'Selic', 'Dólar']
    await supabase.from('portfolios').upsert({ id: user.id, indicators: defaultIndicators })
    return { indicators: defaultIndicators }
  }

  return data
}

export async function updatePortfolio(indicators: string[]) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: true }

  const { error } = await supabase
    .from('portfolios')
    .upsert({ id: user.id, indicators })

  if (error) {
    console.error("Erro ao salvar portfolio:", error)
    return { success: false, error: error.message }
  }

  revalidatePath('/')
  revalidatePath('/settings')
  return { success: true }
}

// --- Alert Rules ---

export async function getAlertRules() {
  const admin = getAdminClient()
  if (admin) {
    const { data, error } = await admin
      .from('alert_rules')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error("Erro ao buscar alert_rules:", error)
      return []
    }
    return data || []
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data, error } = await supabase
    .from('alert_rules')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    console.error("Erro ao buscar alert_rules:", error)
    return []
  }
  return data || []
}

export type AlertActionResult = { ok: true } | { ok: false; message: string }

export async function createAlertRule(formData: FormData): Promise<AlertActionResult> {
  const rawIndicator = formData.get('indicator')
  const rawCondition = formData.get('condition')
  const rawThreshold = formData.get('threshold')
  const rawEmail = formData.get('email_target')

  // Erros esperados voltam como resultado (sem 500 nem stack trace no log).
  if (!isAlertIndicator(rawIndicator)) {
    return { ok: false, message: 'Indicador inválido. Escolha uma das séries disponíveis.' }
  }
  if (!isAlertCondition(rawCondition)) {
    return { ok: false, message: 'Condição inválida. Use maior que, menor que ou igual a.' }
  }

  const threshold = parseThreshold(rawThreshold)
  if (threshold === null) {
    return {
      ok: false,
      message: 'Limite inválido. Informe um número entre -1.000.000 e 1.000.000.',
    }
  }

  if (!isValidEmail(rawEmail)) {
    return { ok: false, message: 'E-mail inválido. Confira o endereço e tente de novo.' }
  }

  const indicator = rawIndicator
  const condition = rawCondition
  const email_target = rawEmail.trim().toLowerCase()

  const admin = getAdminClient()
  if (admin) {
    const { error } = await admin
      .from('alert_rules')
      .insert({
        user_id: null,
        indicator,
        condition,
        threshold,
        email_target,
      })

    if (error) {
      console.error('Falha ao criar regra de alerta:', error)
      return { ok: false, message: 'Não foi possível salvar a regra. Tente novamente em instantes.' }
    }
    revalidatePath('/settings')
    return { ok: true }
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { ok: false, message: 'Serviço de alertas indisponível sem chave de serviço.' }
  }

  const { error } = await supabase
    .from('alert_rules')
    .insert({
      user_id: user.id,
      indicator,
      condition,
      threshold,
      email_target,
    })

  if (error) {
    console.error('Falha ao criar regra de alerta:', error)
    return { ok: false, message: 'Não foi possível salvar a regra. Tente novamente em instantes.' }
  }

  revalidatePath('/settings')
  return { ok: true }
}

export async function deleteAlertRule(ruleId: string) {
  if (!UUID_PATTERN.test(ruleId)) {
    throw new Error('Regra inválida.')
  }

  const admin = getAdminClient()
  if (admin) {
    const { error } = await admin
      .from('alert_rules')
      .delete()
      .eq('id', ruleId)

    if (error) {
      console.error('Falha ao excluir regra de alerta:', error)
      throw new Error('Não foi possível excluir a regra. Tente novamente em instantes.')
    }
    revalidatePath('/settings')
    return
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Serviço de alertas indisponível sem chave de serviço.")

  const { error } = await supabase
    .from('alert_rules')
    .delete()
    .eq('id', ruleId)
    .eq('user_id', user.id)

  if (error) {
    console.error('Falha ao excluir regra de alerta:', error)
    throw new Error('Não foi possível excluir a regra. Tente novamente em instantes.')
  }

  revalidatePath('/settings')
}
