// Keys are stable even when the page titles in the portfolio change.
export const pages = [
  ['home', '首页', '/'],
  ['work', '作品对比', '/work/'],
  ['tb2', 'TB2 Diagnostics', '/projects/tb2-diagnostics/'],
  ['walkthrough', 'TB2 · 诊断详解', '/projects/tb2-diagnostics/walkthrough/'],
  ['fomo', 'FOMO Firewall', '/projects/fomo-firewall/'],
  ['geo', 'GeoAgent', '/projects/geoagent/'],
  ['hobbies', '工作之外', '/hobbies/'],
  ['f1', 'F1 短札', '/f1/'],
  ['sport', '短札 · 赛事公平', '/f1/sporting-fairness/'],
  ['business', '短札 · 商业', '/f1/global-business/'],
  ['tech', '短札 · 技术规则', '/f1/technical-boundaries/'],
  ['film', '多镜头影像实验', '/projects/aigc-pov/'],
  ['pet', '桌宠', '/pet/'],
  ['about', '关于我', '/about/'],
  ['map', '网站地图', '/map/'],
  ['error', '404 · 迷路页', '/404.html'],
];
export const routes=pages.flatMap(([key,name,path])=>
  (key==='error'?['both']:['zh','en']).map(lang=>({
    key, lang, name, id:lang+'-'+key, url:lang==='zh'?'/zh'+path:path
  }))
);
