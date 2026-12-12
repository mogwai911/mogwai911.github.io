import { projects, f1Notes, type Lang, type ProjectCase } from './content';

export const github = 'https://github.com/mogwai911';
export const repository = github + '/agent-failure-diagnosis-case-study';
export const externalCase = 'https://mogwai911.github.io/agent-failure-diagnosis-case-study/';
export const companion = { repo: github + '/chen-qianyu-codex-pet', page: 'https://petdex.dev/pets/chen-qianyu-3' };

export function localize(lang: Lang, path = '/') {
  return lang === 'zh' ? '/zh' + path : path;
}
export const inOrder = ['tb2-diagnostics', 'fomo-firewall', 'geoagent'] as const;
export const cases = inOrder.map(slug => projects.find(p => p.slug === slug)!);
export const film = projects.find(p => p.slug === 'aigc-pov')!;
export const projectUrl = (p: ProjectCase) => '/projects/' + p.slug + '/';
export const articleUrl = (id: string) => '/f1/' + id + '/';
export { art, num } from './prints';

type Copy = Record<Lang, string>;
interface Plate {
  image: string;
  category: Copy;
  caption: Copy;
  fact: string;
  meaning: Copy;
  summary: Copy;
}
const plates: Record<string, Plate> = {
  'tb2-diagnostics': {
    image: 'tb2',
    category: { en: 'Agent evaluation', zh: 'Agent 评测' },
    caption: { en: 'An optical sensor in cross section represents inspection of a failed trace.', zh: '概念模型 · 分层拆解的光学传感器，对应失败轨迹的逐层诊断。' },
    fact: '75%',
    meaning: { en: 'Relaxed label agreement on 20 test cases', zh: '20 例测试中，诊断标签与人工判断的宽松一致率' },
    summary: { en: 'I built a way to trace agent failures back to the decisions that caused them, with a log entry for every diagnosis.', zh: '我把 Agent 的失败轨迹拆成可复核的诊断，让每个判断都能追溯到日志中的证据。' },
  },
  'fomo-firewall': {
    image: 'fomo',
    category: { en: 'AI product', zh: 'AI 产品' },
    caption: { en: 'A stack of filters separates incoming articles into three possible actions.', zh: '概念模型 · 过滤片把收到的文章分流到三个不同的去向。' },
    fact: '3',
    meaning: { en: 'Choices for each article — learn, save for later or ignore', zh: '种选择，立即学习、稍后阅读或忽略' },
    summary: { en: 'I made an RSS reader that recommends what to learn, defer or skip, then remembers when I disagree.', zh: '我做了一个 RSS 阅读器，帮我判断哪些内容现在学、稍后读或忽略，并从我的改判中学习。' },
  },
  geoagent: {
    image: 'geo',
    category: { en: 'Geospatial AI', zh: '地理空间智能' },
    caption: { en: 'An elevation tile with four survey markers represents a verified route through a GIS task.', zh: '概念模型 · 高程切片上的四个测量点，标记 GIS 任务的验证路径。' },
    fact: '6k+',
    meaning: { en: 'GIS question and answer pairs in the knowledge base', zh: '条 GIS 知识库问答' },
    summary: { en: 'We built a GIS assistant that looks up documentation, writes code and runs it to see what needs fixing.', zh: '我们做了一个 GIS 助手。它检索文档、编写代码，再通过运行结果找出需要修复的问题。' },
  },
  'aigc-pov': {
    image: 'film',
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
  if (path === '/work/' || cases.some(p => path === projectUrl(p))) return 'work';
  if (['/hobbies/', projectUrl(film), '/pet/'].includes(path) || path.startsWith('/f1/')) return 'interests';
  return null;
}

export function siteMap(lang: Lang) {
  const zh = lang === 'zh';
  const nav = navigation(lang);
  return [
    { ...nav[0], items: [
      { title: zh ? '作品精选' : 'Selected work', path: '/#selected' },
      { title: zh ? '山水与高程' : 'Terrain prints', path: '/terrain/' },
      { title: zh ? '联系我' : 'Contact', path: '/#contact' },
    ] },
    { ...nav[1], items: cases.map(p => ({ title: p.title, path: projectUrl(p) })) },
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
