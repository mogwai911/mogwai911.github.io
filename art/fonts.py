"""Subset the OFL Chinese fonts locally with fonttools and Brotli.
python art/fonts.py path/to/NotoSansSC.ttf [path/to/NotoSerifSC.ttf]
Used only when the set of Chinese characters or the film titles change.
"""
from pathlib import Path
import re, sys, subprocess

root=Path(__file__).resolve().parents[1]
tmp=root/'output/fonts'
tmp.mkdir(parents=True,exist_ok=True)
def install(font, basename, letters):
    folder = root/('art/motion/fonts' if basename=='serif-sc' else 'public/fonts')
    folder.mkdir(exist_ok=True,parents=True)
    target=folder/(basename+'.woff2')
    charset=tmp/(basename+'.txt')
    charset.write_text(''.join(sorted(set(letters))), encoding='utf-8')
    subprocess.run([sys.executable,'-m','fontTools.subset',font,'--no-hinting','--flavor=woff2',
        '--layout-features=kern,liga,vert,vrt2,locl','--text-file='+str(charset),'--output-file='+str(target)],check=True)
    print(target.name, len(set(letters)), 'codepoints', target.stat().st_size, 'bytes')

# Include dynamic labels, focus states, the custom 404 and all article bodies.
all_text=''.join(p.read_text(encoding='utf-8') for p in (root/'src').rglob('*') if p.suffix in ('.astro','.ts','.css'))
chars=re.findall(r'[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]',all_text)
install(sys.argv[1],'sans-sc',chars)
# Chinese characters in the English locale, including the language switch,
# the bilingual 404 and the short film's original Chinese title.
install(sys.argv[1],'bridge-sc','中文。个也了到图地小找没站网翻这遍面页首，今休天姐山息田')
if len(sys.argv)>2:
    install(sys.argv[2],'serif-sc','黄山安徽武陵源湖南华陕西等高线山形山水与高程')
