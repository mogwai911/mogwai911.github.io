import { markers } from './markers';
export function describeSample(file:string,lang:'zh'|'en') {
  const {metres,latitude,longitude}=markers[file];
  return lang==='zh'
    ? `样点海拔 ${metres} 米，北纬 ${latitude.toFixed(4)} 度，东经 ${longitude.toFixed(4)} 度`
    : `Sample at ${metres} metres, ${latitude.toFixed(4)} degrees north and ${longitude.toFixed(4)} degrees east`;
}
export const num = (i: number) => String(i + 1).padStart(2, '0');
export const art = [
  {
    file: 'huangshan',
    name: { en: 'Huangshan', zh: '黄山' },
    province: { en: 'Anhui', zh: '安徽' },
    coords: '30.140° N  118.165° E',
    alt: { en: 'Ink study of Huangshan with a vermilion sun behind the summits.', zh: '黄山高程数据渲染的青绿山岭，朱日半隐在山巅后。' },
  },
  {
    file: 'wuling',
    name: { en: 'Wulingyuan', zh: '武陵源' },
    province: { en: 'Hunan', zh: '湖南' },
    coords: '29.350° N  110.470° E',
    alt: { en: 'Pale green ridges emerge from the mist in Wulingyuan.', zh: '武陵源的浅青峰丛从云海中浮现。' },
  },
  {
    file: 'huashan',
    name: { en: 'Huashan', zh: '华山' },
    province: { en: 'Shaanxi', zh: '陕西' },
    coords: '34.484° N  110.080° E',
    alt: { en: 'A red sun rises behind the black ink slopes of Huashan.', zh: '华山群峰呈浓淡相间的墨色，朱日从峰后升起。' },
  },
];

