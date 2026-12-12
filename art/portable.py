"""Make relocatable copies of the seven editable scenes without rendering.
Run Blender in background with --python-exit-code 1 -P art/portable.py.
After the complete render pass, this writes output/portable/output.
"""
from pathlib import Path
import shutil
import bpy

source=Path(__file__).resolve().parent.parent/'output'
target=source/'portable'/'output'
projects={
    'plates/geo.blend': 'GeoAgent • relief tile',
    'plates/tb2.blend': 'TB2 Diagnostics • exploded view',
    'plates/fomo.blend': 'FOMO Firewall • three filters',
    'plates/helmet.blend': 'Kylian • race helmet',
    'topo/static/topo.blend': 'Topo • greeting',
    'topo/lost/topo.blend': 'Topo • wrong turn',
    'motion/huangshan.blend': 'Huangshan • Terrain in ink',
}

def include(path):
    output=target/path.relative_to(source)
    output.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(path,output)

# Only the assets used in the scenes, no render farm scratch files.
for pattern in [
        'motion/camera/land???.png','motion/type/*.png','motion/fonts/*.ttf',
        'motion/fibre.png','motion/print.png','plates/*.png',
        'topo/static/topo-001.png','topo/lost/topo-007.png','elevation/*.bin']:
    for item in source.glob(pattern):
        include(item)
assert len(list((target/'motion/camera').glob('land???.png')))==72

bpy.context.preferences.filepaths.save_version=0
for path,label in projects.items():
    bpy.ops.wm.open_mainfile(filepath=str(source/path),load_ui=False)
    scene=bpy.context.scene
    scene.name=label
    if path.startswith('plates/'):
        scene.frame_end=1
        scene.render.filepath='//renders/'+Path(path).stem+'.png'
    elif path.startswith('motion/'):
        scene.render.filepath='//renders/huangshan-'
        # The kit resolves bare file names in BLENDER2DKITS_FONT_DIRS.
        # The saved layers use local PNGs even when the kit isn't installed.
        for obj in scene.objects:
            font=obj.get('k2d_text_font')
            if font:
                filename=Path(font).name
                assert (target/'motion/fonts'/filename).is_file(),filename
                obj['k2d_text_font']=filename
        for frame,title in ((1,'Contours'),(17,'Tilt'),(82,'Reveal'),(126,'Huangshan')):
            scene.timeline_markers.new(title,frame=frame)
    else:
        scene.render.filepath='//renders/pose-'
    # Retain the original clocks and keyframes. Open in the camera composition.
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D': continue
            space=area.spaces.active
            space.region_3d.view_perspective='CAMERA'
            space.overlay.show_overlays=False
            space.shading.color_type='MATERIAL'
            if path.startswith('motion/'):
                space.shading.color_type='TEXTURE'
    dest=target/path
    dest.parent.mkdir(parents=True,exist_ok=True)
    for asset in bpy.utils.blend_paths(absolute=False):
        if not asset:continue
        assert asset.startswith('//'),asset
        resolved=(dest.parent/asset[2:]).resolve()
        assert resolved.is_relative_to(target) and resolved.is_file(),(path,asset)
    bpy.ops.wm.save_as_mainfile(filepath=str(dest),relative_remap=False,compress=True)
    print('Ready',path,scene.render.filepath,len(scene.objects),len(bpy.utils.blend_paths()))
