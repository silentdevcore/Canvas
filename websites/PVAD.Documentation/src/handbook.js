// Only reviewed handbook content is passed here. Maintenance registers stay outside the bundle.
export function selectHandbookLocale(search, locales, fallback = 'en') {
  const requested = new URLSearchParams(search).get('lang')?.toLowerCase().split('-')[0];
  return locales.includes(requested) ? requested : fallback;
}
function appendText(document, node, text) {
  for (const [index, part] of text.split(/(C#(?: Model| PDF)?)/g).entries()) {
    if (index % 2) {
      const codeName = document.createElement('bdi'); codeName.dir = 'ltr'; codeName.textContent = part; node.append(codeName);
    } else node.append(document.createTextNode(part));
  }
}
export function mountHandbookGuides(document, manifest, sources, search = '') {
  const locale = selectHandbookLocale(search, manifest.locales, manifest.defaultLocale);
  for (const article of manifest.articles) {
    const content = sources[`${article.topicId}/${locale}`];
    const fallback = sources[`${article.topicId}/${manifest.defaultLocale}`];
    const selected = content ?? fallback;
    if (!selected) throw new Error(`Missing handbook source ${article.topicId}`);
    for (const section of article.sections) {
      const target = document.getElementById(section.target.slice(1));
      if (!target) throw new Error(`Missing handbook destination ${section.target}`);
      if (document.getElementById(section.id)) continue;
      const part = selected.handbook.parts[section.partIndex];
      if (!part) throw new Error(`Missing handbook section ${section.id}`);
      const block = document.createElement('article');
      block.id = section.id;
      block.lang = selected.locale;
      block.dir = selected.locale === 'ar' ? 'rtl' : 'ltr';
      block.dataset.handbookTopic = article.topicId;
      const title = document.createElement('h4');
      title.textContent = part.title;
      block.append(title);
      if (!content) {
        const note = document.createElement('p');
        note.textContent = 'English fallback — this guide is not available in the requested language.';
        note.lang = 'en'; note.dir = 'ltr';
        block.append(note);
      }
      const body = document.createElement('p');
      appendText(document, body, part.body);
      block.append(body);
      const instructions = (part.instructions ?? '').split('\n').filter(step => step.trim());
      if (instructions.length) {
        const list = document.createElement('ol');
        for (const instruction of instructions) {
          const item = document.createElement('li');
          appendText(document, item, instruction);
          list.append(item);
        }
        block.append(list);
      }
      target.append(block);
    }
  }
  return locale;
}
