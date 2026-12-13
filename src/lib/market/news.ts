import type { NewsCategory, NewsImpact, RealNewsItem } from '@/domain/market';

const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

export function classifyHeadlineCategory(title: string): NewsCategory {
  const lower = title.toLowerCase();
  if (
    /(fiscal|governo|arcabouço|tributo|imposto|orçamento|fazenda|haddad|dívida|gasto|superávit|déficit)/.test(
      lower
    )
  ) {
    return 'Fiscal';
  }
  if (
    /(selic|copom|juros|ipca|inflação|bc\b|banco central|galípolo|câmbio|dólar|ptax|cdi|tesouro)/.test(
      lower
    )
  ) {
    return 'Juros/Selic';
  }
  return 'Ações/FIIs';
}

export function classifyHeadlineImpact(title: string): NewsImpact {
  const lower = title.toLowerCase();
  const hasPos =
    /(sobe|alta|avança|valoriza|lucro|supera|recorde|cresce|dividendo|aprova|desacelera inflação)/.test(
      lower
    );
  const hasNeg =
    /(cai|queda|recua|baixa|prejuízo|despenca|pressiona|derrete|corte de|rombo|desvaloriza)/.test(
      lower
    );
  if (hasPos && !hasNeg) return 'POSITIVO';
  if (hasNeg && !hasPos) return 'NEGATIVO';
  return 'NEUTRO';
}

async function fetchRssByQuery(query: string, ticker: string): Promise<RealNewsItem[]> {
  const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(
    query
  )}&hl=pt-BR&gl=BR&ceid=BR:pt-419`;

  const res = await fetch(rssUrl, {
    headers: {
      'User-Agent': BROWSER_UA,
    },
    signal: AbortSignal.timeout(8000),
    next: { revalidate: 300 },
  });

  if (!res.ok) return [];

  const xml = await res.text();
  const newsItems: RealNewsItem[] = [];
  const regex =
    /<item>[\s\S]*?<title>(.*?)<\/title>[\s\S]*?<link>(.*?)<\/link>[\s\S]*?<pubDate>(.*?)<\/pubDate>/g;

  let match: RegExpExecArray | null;
  let count = 0;
  while ((match = regex.exec(xml)) !== null && count < 5) {
    const rawTitle = decodeHtmlEntities(
      match[1].replace(/<!\[CDATA\[/g, '').replace(/\]\]>/g, '').trim()
    );
    const rawLink = match[2].trim();
    const rawDate = match[3].trim();

    const titleParts = rawTitle.split(' - ');
    const sourceName =
      titleParts.length > 1 ? titleParts.pop() || 'Imprensa Financeira' : 'Imprensa Financeira';
    const cleanTitle = titleParts.join(' - ');

    const formattedDate = new Date(rawDate).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    const category = classifyHeadlineCategory(cleanTitle);
    const impact = classifyHeadlineImpact(cleanTitle);

    newsItems.push({
      id: `rss-${count}-${ticker}`,
      title: cleanTitle,
      summary: `Publicado por ${sourceName} em ${formattedDate}.`,
      link: rawLink,
      impact,
      impactDetail: `Consulta para ${ticker} • ${category}`,
      category,
      source: sourceName,
      pubDate: formattedDate,
    });
    count++;
  }

  return newsItems;
}

export async function fetchRealGoogleNews(ticker: string): Promise<RealNewsItem[]> {
  try {
    const specificQuery =
      ticker === 'DOLAR' || ticker === 'USDBRL'
        ? 'dólar câmbio PTAX hoje Brasil'
        : ticker === 'SELIC'
        ? 'taxa Selic Copom Banco Central'
        : ticker === 'IPCA'
        ? 'IPCA inflação IBGE Brasil'
        : ticker === 'IBOV'
        ? 'Ibovespa B3 bolsa hoje'
        : `${ticker} B3 ações`;

    const specificItems = await fetchRssByQuery(specificQuery, ticker);
    if (specificItems.length >= 2) {
      return specificItems;
    }

    const broaderItems = await fetchRssByQuery(`${ticker} OR Ibovespa B3`, ticker);
    return broaderItems.length > 0 ? broaderItems : specificItems;
  } catch (err) {
    console.warn('Erro ao buscar RSS de notícias reais:', err);
  }

  return [];
}
