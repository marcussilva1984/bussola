// Busca a reflexão diária do AARJ e retorna o texto parseado.
// Cache de 6h via Cache-Control para não sobrecarregar o site deles.
export default async function handler(req, res) {
  try {
    const r = await fetch('https://www.aarj.org.br/reflexao-diaria', {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Bussola/1.0)' },
      next: { revalidate: 21600 },
    })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    const html = await r.text()

    // Título e data
    const titulo = (html.match(/<h3[^>]*text-primary[^>]*text-center[^>]*>\s*([\s\S]*?)\s*<\/h3>/) || [])[1]?.replace(/&quot;/g, '"').replace(/&#8220;/g, '"').replace(/&#8221;/g, '"').trim() || ''
    const data   = (html.match(/<h3[^>]*text-primary[^>]*style="[^"]*margin-right[^"]*"[^>]*>\s*([\s\S]*?)\s*<\/h3>/) || [])[1]?.trim() || ''

    // Citação do livro (div.text-primary.text-center dentro de <p>)
    const citacao = (html.match(/<p>\s*<div[^>]*text-primary[^>]*text-center[^>]*>\s*([\s\S]*?)\s*<\/div>\s*<\/p>/) || [])[1]?.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() || ''

    // Fonte (div com text-align: right)
    const fonte = (html.match(/<p>\s*<div[^>]*text-primary[^>]*text-align:\s*right[^>]*>\s*([\s\S]*?)\s*<\/div>\s*<\/p>/) || [])[1]?.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() || ''

    // Reflexão pessoal (último div.text-primary sem inline style)
    const reflexaoMatches = [...html.matchAll(/<p>\s*<div class="text-primary">\s*([\s\S]*?)\s*<\/div>\s*<\/p>/g)]
    const reflexao = reflexaoMatches.at(-1)?.[1]?.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() || ''

    res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=3600')
    res.json({ titulo, data, citacao, fonte, reflexao })
  } catch (err) {
    res.status(502).json({ error: err.message })
  }
}
