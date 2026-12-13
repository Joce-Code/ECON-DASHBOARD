import { describe, expect, it } from 'vitest';
import {
  ALERT_CONDITIONS,
  ALERT_INDICATORS,
  escapeHtml,
  isAlertCondition,
  isAlertIndicator,
  isValidEmail,
  normalizeTicker,
  parseThreshold,
} from './validation';
import { clientIpFrom, rateLimit } from './rate-limit';

describe('normalizeTicker', () => {
  it('aceita símbolos da B3 e do Yahoo', () => {
    expect(normalizeTicker('petr4')).toBe('PETR4');
    expect(normalizeTicker(' BOVA11 ')).toBe('BOVA11');
    expect(normalizeTicker('^BVSP')).toBe('^BVSP');
    expect(normalizeTicker('USDBRL=X')).toBe('USDBRL=X');
  });

  it('recusa injeção, caminhos e entradas longas', () => {
    expect(normalizeTicker('<script>alert(1)</script>')).toBeNull();
    expect(normalizeTicker('../../etc/passwd')).toBeNull();
    expect(normalizeTicker('A'.repeat(13))).toBeNull();
    expect(normalizeTicker('PETR 4')).toBeNull();
    expect(normalizeTicker('')).toBeNull();
  });

  it('recusa tipos que não são texto', () => {
    expect(normalizeTicker(undefined)).toBeNull();
    expect(normalizeTicker(42)).toBeNull();
    expect(normalizeTicker({ ticker: 'PETR4' })).toBeNull();
  });
});

describe('isValidEmail', () => {
  it('aceita endereços comuns', () => {
    expect(isValidEmail('jocemar.rocha13@gmail.com')).toBe(true);
    expect(isValidEmail('tesouraria+alertas@empresa.com.br')).toBe(true);
  });

  it('recusa formatos inválidos e cabeçalhos injetados', () => {
    expect(isValidEmail('sem-arroba')).toBe(false);
    expect(isValidEmail('a@b')).toBe(false);
    expect(isValidEmail('a@b.c')).toBe(false);
    expect(isValidEmail('nome@dominio.com\nBcc: outro@dominio.com')).toBe(false);
    expect(isValidEmail('"nome"@dominio.com')).toBe(false);
    expect(isValidEmail('a@dominio.com, b@dominio.com')).toBe(false);
    expect(isValidEmail(`${'a'.repeat(250)}@dominio.com`)).toBe(false);
  });
});

describe('indicadores e condições', () => {
  it('só aceita valores da allowlist', () => {
    for (const indicator of ALERT_INDICATORS) expect(isAlertIndicator(indicator)).toBe(true);
    expect(isAlertIndicator('BRL')).toBe(false);
    expect(isAlertIndicator('<img src=x>')).toBe(false);

    for (const condition of ALERT_CONDITIONS) expect(isAlertCondition(condition)).toBe(true);
    expect(isAlertCondition('>=')).toBe(false);
    expect(isAlertCondition('DROP TABLE')).toBe(false);
  });
});

describe('parseThreshold', () => {
  it('converte números e textos numéricos', () => {
    expect(parseThreshold('4.5')).toBe(4.5);
    expect(parseThreshold('13,75')).toBe(13.75);
    expect(parseThreshold(-1)).toBe(-1);
  });

  it('recusa valores não finitos ou fora da faixa', () => {
    expect(parseThreshold('')).toBeNull();
    expect(parseThreshold('abc')).toBeNull();
    expect(parseThreshold(Infinity)).toBeNull();
    expect(parseThreshold(2_000_000)).toBeNull();
  });
});

describe('escapeHtml', () => {
  it('neutraliza tags em conteúdo de e-mail', () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'
    );
    expect(escapeHtml("O'Reilly & Cia")).toBe('O&#39;Reilly &amp; Cia');
  });
});

describe('rateLimit', () => {
  it('permite até o limite e bloqueia depois', () => {
    const key = `teste-${Math.random()}`;
    for (let i = 0; i < 3; i++) {
      expect(rateLimit(key, 3, 10_000).ok).toBe(true);
    }

    const blocked = rateLimit(key, 3, 10_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.resetAt).toBeGreaterThan(Date.now() - 1);
  });

  it('janelas e chaves diferentes não se misturam', () => {
    expect(rateLimit(`a-${Math.random()}`, 1, 10_000).ok).toBe(true);
    expect(rateLimit(`b-${Math.random()}`, 1, 10_000).ok).toBe(true);
  });
});

describe('clientIpFrom', () => {
  it('usa o primeiro IP do x-forwarded-for', () => {
    const req = new Request('https://exemplo.com', {
      headers: { 'x-forwarded-for': '203.0.113.10, 10.0.0.1' },
    });
    expect(clientIpFrom(req)).toBe('203.0.113.10');
  });

  it('cai para x-real-ip e depois para unknown', () => {
    expect(clientIpFrom(new Request('https://exemplo.com', { headers: { 'x-real-ip': '198.51.100.7' } }))).toBe(
      '198.51.100.7'
    );
    expect(clientIpFrom(new Request('https://exemplo.com'))).toBe('unknown');
  });
});
