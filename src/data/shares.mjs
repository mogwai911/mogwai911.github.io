/** Shared by Astro and the optional artwork exporter. */
export function sharePath(lang,path) {
  const key=path.replace(/^\/+|\/+$/g,'').replaceAll('/','-');
  if (!key || key==='404.html') return '/flight/'+lang+'-share.jpg';
  return '/share/'+lang+'-'+key+'.jpg';
}
