// After editing either homepage run node _tools/build-cases.mjs.
// The shareable articles and their metadata come from the bilingual homepage files.
// Pass --check to detect content drift without modifying any files.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const base = 'https://the-alexliu.github.io/The-AlexLiu/';
const checking = process.argv.includes('--check');
const summary = {
  aimcodes: [
    '月新增用户超过 1 万。选择一个搜索词，看看我如何把玩家带到选手页、样式合集或操作指南。',
    'Over 10,000 new users a month. Try a query to see how I matched players with a profile, a collection or a guide.'
  ]
};
function take(text,pattern) {
  const match = pattern.exec(text);
  if (!match) throw Error('Missing source markup ' + pattern);
  return match[1];
}
const plain = text => text.replace(/<[^>]+>/g,'').trim();
const escape = text => text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');

for (const lang of ['zh-CN','en']) {
  const en = lang === 'en';
  const prefix = en ? 'en/' : '';
  const folder = new URL(prefix,root);
  const home = readFileSync(new URL('index.html',folder),'utf8');
  // Old shared links point to the one result on the portfolio, including without JS.
  const legacy = new URL('picknewai/index.html', folder);
  const targetUrl = base + prefix + '#picknewai';
  const metric = take(home, /<p class="result" id="result-picknewai">([\s\S]*?)<\/p>/);
  const result = 'PickNewAI · ' + escape(plain(metric).replace(/\s+/g, ' '));
  const icons = [...home.matchAll(/<link rel="icon"[^>]+>/g)]
    .map(([tag]) => tag.replace('href="', 'href="../'))
    .join('\n  ');
  const bridge = `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <meta name="robots" content="noindex">
  <title>${result} · Alex Liu</title>
  ${icons}
  <link rel="canonical" href="${targetUrl}">
  <meta property="og:title" content="${result}">
  <meta property="og:url" content="${targetUrl}">
  <meta property="og:image" content="${base}assets/featured/picknewai${en ? '-en' : ''}-share.jpg?v=2">
  <meta property="og:image:alt" content="${result}">
  <meta http-equiv="refresh" content="0;url=../#picknewai">
</head>
<body>
  <main><h1><a href="../#picknewai">${result}</a></h1></main>
</body>
</html>
`;
  if (checking) {
    if (readFileSync(legacy, 'utf8') !== bridge) throw Error('Outdated link to ' + targetUrl);
  } else {
    mkdirSync(new URL('.', legacy), {recursive: true});
    writeFileSync(legacy, bridge);
  }
  for (const slug of Object.keys(summary)) {
    const cnUrl = base + slug + '/';
    const enUrl = base + 'en/' + slug + '/';
    const url = en ? enUrl : cnUrl;
    const alternate = (en ? '../../' : '../en/') + slug + '/';
    const art = take(home,new RegExp(`(<article class="case ${slug}"[^>]*>[\\s\\S]+?</article>)`));
    const name = plain(take(art, /<p class="label".*?>(.*?)<\/p>/));
    const headline = plain(take(art, /<h2.*?>(.*?)<\/h2>/));
    const title = escape(name+' · '+headline+' · Alex Liu');
    const desc = summary[slug][Number(en)];
    const card = base+'assets/featured/'+slug+(en?'-en':'')+'-share.jpg';
    const cardText = escape('Alex Liu · '+name+' · '+plain(take(art, /<p class="impact">(.*?)<\/p>/)));
    const css = take(home, /(<link rel="icon"[\s\S]*?<script defer src="[^"]*portfolio\.js[^"]*"><\/script>)/);
    const assets = html => html.replace(/(href|src)="(?!https?:|#)/g,'$1="../');
    const logo = take(home,/(<a class="wordmark" .*?<\/a>)/).replace('href="#top"','href="../"');
    const download = assets(take(home,/(<a class="file-link".*?<\/a>)/));
    const language = take(art,/(<a class="case-language".*?<\/a>)/).replace(/href="[^"]*"/,`href="${alternate}"`);
    const share = take(art,/(<button type="button" class="share".*?<\/button>)/);
    const address = assets(take(art,/(<a class="paper-address".*?<\/a>)/)).replace('loading="lazy"', 'fetchpriority="low"');
    const labels = [...art.matchAll(/<label><input type="radio"[^>]*><span>(.*?)<\/span>/g)].map(m => m[1]);
    const printed = [...art.matchAll(/<span class="paper-option">(.*?)<\/span>/g)].map(m => m[1]);
    if (!labels.length || JSON.stringify(labels) !== JSON.stringify(printed)) throw Error('Unmatched example '+slug);
    const body = assets(take(art,/((?:<div class="reader">)[\s\S]*?)\s*<\/article>/))
      .replace(/<(\/?)h2/g, '<$1h1').replace(/<(\/?)h3/g, '<$1h2')
      .replace('href="#projects"', 'href="../#projects"')
      .replace('loading="lazy"', 'fetchpriority="high"');
    const data = {
      '@context':'https://schema.org','@type':'Article',url, inLanguage:lang, headline, description:desc,
      image:card, author:{'@type':'Person','@id':base+'#alex-liu',name:'Alex Liu',url:base+prefix}
    };
    const page = `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="color-scheme" content="light dark">
  <meta name="theme-color" content="#0d1117" media="(prefers-color-scheme: dark)">
  <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
  <meta name="referrer" content="no-referrer">
  <meta name="description" content="${escape(desc)}">
  <link rel="canonical" href="${url}">
  <link rel="alternate" hreflang="zh-CN" href="${cnUrl}">
  <link rel="alternate" hreflang="en" href="${enUrl}">
  <link rel="alternate" hreflang="x-default" href="${cnUrl}">
  <meta property="og:type" content="article">
  <meta property="og:locale" content="${en?'en_US':'zh_CN'}">
  <meta property="og:locale:alternate" content="${en?'zh_CN':'en_US'}">
  <meta property="og:site_name" content="Alex Liu">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${escape(desc)}">
  <meta property="og:image" content="${card}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${cardText}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${escape(desc)}">
  <meta name="twitter:image" content="${card}">
  <meta name="twitter:image:alt" content="${cardText}">
  <script type="application/ld+json">
    ${JSON.stringify(data).replaceAll('<','\\u003c')}
  </script>
  ${assets(css)}
</head>
<body>
  <a class="skip" href="#${slug}-title">${en?'Skip to case study':'跳至案例正文'}</a>
  <main class="case ${slug} story-page" id="${slug}" aria-labelledby="${slug}-title">
      <div class="case-bar">
        ${logo}
        ${address}
        ${language}
        ${download}
        ${share}
      </div>
      ${body}
  </main>
</body>
</html>
`;
    const target = new URL(slug+'/index.html',folder);
    if (checking) {
      if (page !== readFileSync(target,'utf8')) throw Error('Outdated article: '+url);
    } else {
      mkdirSync(new URL('.',target),{recursive:true});
      writeFileSync(target,page);
    }
  }
}
