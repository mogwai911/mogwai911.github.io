import { projects, f1Notes, type Lang, type ProjectCase } from './content';

export const github = 'https://github.com/mogwai911';
export const repository = github + '/agent-failure-diagnosis-case-study';
export const companion = { repo: github + '/chen-qianyu-codex-pet', page: 'https://petdex.dev/pets/chen-qianyu-3' };

export function localize(lang: Lang, path = '/') {
  return lang === 'zh' ? '/zh' + path : path;
}
export const inOrder = ['tb2-diagnostics', 'fomo-firewall', 'geoagent'] as const;
export const cases = inOrder.map(slug => projects.find(p => p.slug === slug)!);
export const film = projects.find(p => p.slug === 'aigc-pov')!;
export const projectUrl = (p: ProjectCase) => '/projects/' + p.slug + '/';
export const walkthrough = projectUrl(cases[0]) + 'walkthrough/';
/** Preserve the author’s full titles in metadata while separating long subtitles. */
export function noteHeadline(title: string) {
  const question=title.search(/[?？]/);
  const colon=title.search(/[:：]/);
  const pivot=colon>0?colon:question+1;
  if(pivot<=0 || pivot>=title.length)return {headline:title, subtitle:''};
  const rest=title.slice(pivot+(colon>0?1:0)).trim();
  return {headline:title.slice(0,pivot),subtitle:rest.charAt(0).toUpperCase()+rest.slice(1)};
}
export const articleUrl = (id: string) => '/f1/' + id + '/';
export { art, num } from './prints';

type Copy = Record<Lang, string>;
interface Plate {
  image: string;
  focus: Copy;
  contribution: Copy;
  category: Copy;
  caption: Copy;
  fact: string;
  meaning: Copy;
  summary: Copy;
}
const plates: Record<string, Plate> = {
  'tb2-diagnostics': {
    image: 'tb2',
    focus: {zh:'找出导致一次任务失败的关键决策。',en:'Find the decision that caused a task to fail.'},
    contribution: {zh:'失败分类、日志取证和人机一致性验证',en:'Error taxonomy, trace analysis and agreement testing'},
    category: { en: 'Agent evaluation', zh: 'Agent 评测' },
    caption: { en: 'An optical sensor in cross section represents inspection of a failed trace.', zh: '用拆开的镜头，表示逐层追查失败原因。' },
    fact: '75%',
    meaning: { en: 'Relaxed label agreement on 20 test cases', zh: '20 例测试的宽松标签一致率' },
    summary: { en: 'I built a way to trace agent failures back to the decisions that caused them, with a log entry for every diagnosis.', zh: '我把 Agent 的失败轨迹拆成可复核的诊断，让每个判断都能追溯到日志中的证据。' },
  },
  'fomo-firewall': {
    image: 'fomo',
    focus: {zh:'帮读者决定一篇文章值不值得现在读。',en:'Help readers decide what to read now.'},
    contribution: {zh:'独立设计阅读原型、分诊流程和偏好记忆',en:'Solo prototype, article triage and preference memory'},
    category: { en: 'AI product', zh: 'AI 产品' },
    caption: { en: 'A stack of filters separates incoming articles into three possible actions.', zh: '三层过滤片，对应文章的三种去向。' },
    fact: '3',
    meaning: { en: 'Choices for each article — learn, save for later or ignore', zh: '种去向，学习、稍后看或忽略' },
    summary: { en: 'I made an RSS reader that recommends what to learn, defer or skip, then remembers when I disagree.', zh: '我做了一个 RSS 阅读器。它建议我现在学、稍后看或忽略，也会从我的改判中学习。' },
  },
  geoagent: {
    image: 'geo',
    focus: {zh:'验证 GIS 代码的空间结果是否正确。',en:'Check what generated GIS code actually produces.'},
    contribution: {zh:'团队研究，负责检索知识库、任务数据与评估',en:'Team research on retrieval, task data and evaluation'},
    category: { en: 'Geospatial AI', zh: '地理空间智能' },
    caption: { en: 'An elevation tile with four survey markers represents a verified route through a GIS task.', zh: '地形块上的四个测点，标出 GIS 验证路径。' },
    fact: '6k+',
    meaning: { en: 'GIS question and answer pairs in the knowledge base', zh: '条 GIS 知识库问答' },
    summary: { en: 'We built a GIS assistant that looks up documentation, writes code and runs it to see what needs fixing.', zh: '我们做了一个 GIS 助手。它检索文档、编写代码，再通过运行结果找出需要修复的问题。' },
  },
  'aigc-pov': {
    image: 'film',
    focus: {zh:'让多个镜头延续同一个视角。',en:'Keep a consistent viewpoint across shots.'},
    contribution: {zh:'分镜与视频生成',en:'Storyboards and video generation'},
    category: { en: 'Generative film', zh: '生成式影像' },
    caption: { en: 'A still from my first-person short film.', zh: '我的第一人称短片中的一帧。' },
    fact: '≈ 1′40″',
    meaning: { en: 'Running time of the finished short', zh: '多场景短片时长' },
    summary: { en: 'I used a set of rules for viewpoint, motion and character identity to make separate generated shots feel like one continuous walk.', zh: '我用一套视角、动作和角色约束，让多次独立生成的镜头看起来像一段连续的经历。' },
  },
};
export const plateOf = (project: ProjectCase) => plates[project.slug];

export function navigation(lang: Lang) {
  const zh = lang === 'zh';
  return [
    { key: 'home', path: '/', title: zh ? '首页' : 'Home' },
    { key: 'work', path: '/work/', title: zh ? '作品' : 'Work' },
    { key: 'interests', path: '/hobbies/', title: zh ? '兴趣' : 'Interests' },
    { key: 'about', path: '/about/', title: zh ? '关于我' : 'About' },
  ];
}

export function sectionFor(path: string) {
  if (path === '/') return 'home';
  if (path === '/about/') return 'about';
  if (path === '/work/' || path === walkthrough || cases.some(p => path === projectUrl(p))) return 'work';
  if (['/hobbies/', projectUrl(film), '/pet/'].includes(path) || path.startsWith('/f1/')) return 'interests';
  return null;
}

export function siteMap(lang: Lang) {
  const zh = lang === 'zh';
  const nav = navigation(lang);
  return [
    { ...nav[0], items: [
      { title: zh ? '作品精选' : 'Selected work', path: '/#selected' },
      { title: zh ? '联系我' : 'Contact', path: '/#contact' },
    ] },
    { ...nav[1], items: [
      { title: cases[0].title, path: projectUrl(cases[0]) },
      { title: zh ? 'TB2 诊断详解' : 'TB2 diagnosis walkthrough', path: walkthrough, child: true },
      ...cases.slice(1).map(p => ({ title: p.title, path: projectUrl(p) })),
    ] },
    { ...nav[2], items: [
      { title: zh ? 'F1 短札' : 'F1 notes', path: '/f1/' },
      ...f1Notes.map(note => ({ title: note.title[lang], path: articleUrl(note.id), child: true })),
      { title: film.displayTitle[lang], path: projectUrl(film) },
      { title: zh ? '陈千语桌宠' : 'Chen Qianyu · Desktop pet', path: '/pet/' },
    ] },
    { ...nav[3], items: [
      { title: zh ? '经历与教育' : 'Experience & education', path: '/about/#background' },
      { title: zh ? '联系方式' : 'Contact details', path: '/about/#contact' },
    ] },
  ];
}
