"""Build original Hanoi riverfront props with Blender.

From the repo root: blender -b --python tools/build_riverfront.py
"""
from pathlib import Path
from math import cos, pi, sin

import bpy

OUTPUT = Path(__file__).resolve().parents[1] / 'assets' / 'models' / 'riverfront'
OUTPUT.mkdir(parents=True, exist_ok=True)

PALETTE = {
    'limestone': ((.58, .54, .45), .02, .67),
    'plaster': ((.72, .55, .32), 0, .73),
    'sage': ((.26, .43, .4), 0, .64),
    'terra': ((.49, .13, .073), .03, .61),
    'roof': ((.095, .19, .25), .57, .32),
    'metal': ((.32, .47, .54), .62, .29),
    'glass': ((.068, .23, .33), .27, .22),
    'light': ((.31, .76, .73), .14, .36),
    'gold': ((.87, .53, .18), .18, .39),
    'water': ((.059, .37, .57), .17, .23),
    'wood': ((.25, .12, .067), .04, .63),
    'foliage': ((.085, .33, .19), 0, .73),
}
MATERIALS = {}


def material(label):
    if label in MATERIALS:
        return MATERIALS[label]
    rgb, metallic, roughness = PALETTE[label]
    mat = bpy.data.materials.new(label)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*rgb, 1)
    shader.inputs['Metallic'].default_value = metallic
    shader.inputs['Roughness'].default_value = roughness
    if label in ('light', 'gold'):
        shader.inputs['Emission Color'].default_value = (*rgb, 1)
        shader.inputs['Emission Strength'].default_value = .19
    MATERIALS[label] = mat
    return mat


def finish(name, tint):
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material(tint))
    return obj


def box(name, x, y, z, w, d, h, tint, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z+h/2))
    obj = finish(name, tint)
    obj.scale = (w, d, h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        modifier = obj.modifiers.new('Bevel', 'BEVEL')
        modifier.width = bevel
        modifier.segments = 1
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    return obj


def cylinder(name, x, y, z, radius, height, tint, segments=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=segments, radius=radius,
                                       depth=height, location=(x, y, z+height/2))
    return finish(name, tint)


def canopy_strip(name, profile, left, right, thickness, tint):
    vertices = [(x, y, z+offset) for offset in (0, -thickness)
                for x in (left, right) for y, z in profile]
    m = len(profile)
    faces = []
    for i in range(m-1):
        faces.extend([
            (i, m+i, m+i+1, i+1), (2*m+i+1, 3*m+i+1, 3*m+i, 2*m+i),
            (i+1, 2*m+i+1, 2*m+i, i), (m+i, 3*m+i, 3*m+i+1, m+i+1),
        ])
    faces.extend([(0, 2*m, 3*m, m), (m-1, 2*m-1, 4*m-1, 3*m-1)])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material(tint))


def station():
    for side in (-1, 1):
        y = side * 1.92
        box('platform', 0, y, 4.50, 15, 1.55, .26, 'limestone', .07)
        box('platform warning strip', 0, side*1.26, 4.76, 14.8, .13, .035, 'gold')
        box('outer glass screen', 0, side*2.66, 5.10, 14.7, .09, .9, 'glass')
        box('platform edge light', 0, side*2.71, 4.69, 14.6, .08, .09, 'light')
        for x in (-6, -3, 0, 3, 6):
            box('canopy column', x, side*2.64, 4.2, .18, .2, 3.15, 'metal', .02)
        for x in (-5, 0, 5):
            box('bench', x, side*2.13, 5.02, 1.8, .42, .12, 'wood', .03)
    profile = [(y, 8.3-.17*y*y) for y in (-3.1, -2.45, -1.7, -.85, 0, .85, 1.7, 2.45, 3.1)]
    for left, right, tint in [(-7.8,-5.2,'roof'),(-5.2,-3.0,'glass'),(-3,3,'roof'),(3,5.2,'glass'),(5.2,7.8,'roof')]:
        canopy_strip('arched canopy', profile, left, right, .19, tint)
    for x in (-7.7, -5.2, -3, 0, 3, 5.2, 7.7):
        canopy_strip('canopy rib', [(y,z-.18) for y,z in profile], x-.045, x+.045, .13, 'metal')
    for y in (-2.96, 2.96):
        box('canopy light', 0, y, 6.67, 15.25, .06, .065, 'light')
    for x in (-5.5, 5.5):
        box('station footing', x, 2.0, -.18, 1.2, 1.25, .25, 'limestone')
        box('station column', x, 2.0, .07, .7, .76, 4.45, 'metal', .07)


def rowhouses():
    for x, y, h, tone in [(-2.05, 0, 5.0, 'plaster'), (1.65, -.2, 6.0, 'sage')]:
        box('threshold', x, y, -.05, 3.5, 4.1, .2, 'limestone', .06)
        box('townhouse body', x, y, .13, 3.15, 3.75, h, tone, .07)
        for front in (-1, 1):
            face = y+front*1.89
            box('shop glass', x, face, .24, 2.24, .09, 1.46, 'glass')
            box('shop mullion', x, face+front*.08, .24, .1, .12, 1.46, 'metal')
            box('awning', x, face+front*.3, 1.91, 2.73, .66, .2, 'terra', .035)
            box('awning trim', x, face+front*.65, 1.91, 2.73, .06, .11, 'gold')
            for floor in range(2, int(h), 2):
                for offset in (-.76,.76):
                    box('recessed window', x+offset, face, floor+.7, .86, .07, 1.03, 'glass')
                    box('window crossbar', x+offset, face+front*.055, floor+1.16, .89, .05, .055, 'light')
                box('balcony deck', x, face+front*.33, floor+.53, 2.55, .76, .14, 'limestone')
                box('balcony railing', x, face+front*.71, floor+.7, 2.47, .065, .42, 'metal')
        box('roof cornice', x, y, h+.12, 3.38, 4, .17, 'terra', .035)
        box('roof terrace', x, y, h+.29, 2.96, 3.35, .14, 'roof')
        for offset in (-1.38,1.38):
            box('roof parapet', x+offset, y, h+.38, .12, 3.43, .31, 'terra')
        box('rooftop housing', x+.55, y+.4, h+.37, 1.08, 1.2, .81, 'roof', .04)
    box('connecting walkway', -.17, 0, -.03, .7, 4.0, .16, 'limestone')


def plaza():
    cylinder('plaza paving', 0, 0, 0, 4.55, .19, 'limestone', 32)
    cylinder('basin coping', 0, 0, .18, 2.45, .42, 'metal', 32)
    cylinder('reflecting pool', 0, 0, .60, 2.24, .07, 'water', 32)
    cylinder('fountain island', 0, 0, .65, .79, .2, 'limestone')
    for angle in range(0, 360, 30):
        a = angle*pi/180
        x,y = 2.33*cos(a),2.33*sin(a)
        cylinder('rim light',x,y,.6,.065,.055,'light',8)
    for x, y in [(-2.65,-2.19),(2.65,-2.19),(-2.65,2.19),(2.65,2.19)]:
        box('bench foot',x,y,.18,1.35,.26,.22,'metal')
        box('bench seat',x,y,.40,1.58,.39,.12,'wood',.04)
        cylinder('planter',x,y+(.56 if y>0 else -.56),.17,.38,.34,'terra',10)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=.41,location=(x,y+(.56 if y>0 else -.56),.63))
        finish('planter leaves','foliage')
    for y in (-3.87, 3.87):
        box('pergola lintel',0,y,2.55,4.9,.18,.22,'roof',.035)
        for x in (-2.22,2.22):
            box('pergola column',x,y,.18,.16,.2,2.43,'metal')
        box('pergola light',0,y,2.51,4.66,.07,.055,'light')
    cylinder('fountain centre',0,0,.84,.22,1.28,'light',10)


def export(name, build):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    build()
    objects = list(bpy.context.scene.objects)
    groups = [(mat, [obj for obj in objects if obj.active_material == mat]) for mat in MATERIALS.values()]
    for mat, group in groups:
        if not group:
            continue
        bpy.ops.object.select_all(action='DESELECT')
        for obj in group:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = group[0]
        if len(group)>1:
            bpy.ops.object.join()
        merged = bpy.context.object
        merged.name = f'{name}-{mat.name}'
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        # Validate the winding of procedural shell surfaces.
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.normals_make_consistent(inside=False)
        bpy.ops.object.mode_set(mode='OBJECT')
    path = OUTPUT / f'{name}.glb'
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_apply=True,
                             export_yup=True, export_animations=False, export_cameras=False,
                             export_lights=False)
    print(f'{path.name}: {path.stat().st_size} bytes', flush=True)


for name, build in [('metro-station', station), ('townhouses', rowhouses), ('riverside-plaza', plaza)]:
    export(name, build)
