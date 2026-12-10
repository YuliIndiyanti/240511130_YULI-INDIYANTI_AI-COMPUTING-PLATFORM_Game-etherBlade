"""
process_v2_assets.py
Builds the Stylized 3D Dark Fantasy asset set in assets/processed/ from:
  - Real multi-frame 3D Baddie Shadow Assassin sheets in assets/v2/hero/:
      portrait.jpg, idle.png, walk.png, run.png, jump_fall.png,
      sword_defend.png, cast_wave.png, throw_dagger.png, cast_ice.png, hurt_die.jpg
  - 3D Obsidian Shadow Knight reference in assets/v2/enemy/enemy_ref.jpg
  - Backgrounds: assets/v2/backgrounds/forest.jpg, assets/background/cave.jpeg,
      assets/background/muse-image_a_Create_image_backgro (1).webp

Run:  python tools/process_v2_assets.py
Needs: Pillow + numpy
"""
import os, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageOps, ImageEnhance, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V2 = os.path.join(ROOT, 'assets', 'v2')
RAW_BG = os.path.join(ROOT, 'assets', 'background')
OUT = os.path.join(ROOT, 'assets', 'processed')

CANVAS_W, CANVAS_H = 640, 420
FEET_Y = 400
BODY_H = 300


def dilate(mask, r):
    out = mask.copy()
    for _ in range(r):
        o = out.copy()
        o[1:, :] |= out[:-1, :]; o[:-1, :] |= out[1:, :]
        o[:, 1:] |= out[:, :-1]; o[:, :-1] |= out[:, 1:]
        out = o
    return out


def label(mask):
    """4-connected component labels on a small mask."""
    h, w = mask.shape
    flat = mask.ravel().tolist()
    lab = [0] * (h * w)
    n = 0
    for start in range(h * w):
        if not flat[start] or lab[start]:
            continue
        n += 1
        lab[start] = n
        stack = [start]
        while stack:
            i = stack.pop()
            y, x = divmod(i, w)
            if x > 0 and flat[i - 1] and not lab[i - 1]:
                lab[i - 1] = n; stack.append(i - 1)
            if x < w - 1 and flat[i + 1] and not lab[i + 1]:
                lab[i + 1] = n; stack.append(i + 1)
            if y > 0 and flat[i - w] and not lab[i - w]:
                lab[i - w] = n; stack.append(i - w)
            if y < h - 1 and flat[i + w] and not lab[i + w]:
                lab[i + w] = n; stack.append(i + w)
    return np.array(lab, dtype=np.int32).reshape(h, w), n


def remove_white_bg(img, lum_min=232, sat_max=20, enclosed_min_area=140):
    """Removes border-connected near-white background + enclosed pure-white pockets,
    while preserving glowing purple/cyan magic effects."""
    rgb = np.asarray(img.convert('RGB')).astype(np.int16)
    mn, mx = rgb.min(axis=2), rgb.max(axis=2)
    cand = (mn >= lum_min) & ((mx - mn) <= sat_max)

    h, w = cand.shape
    f = 2 if max(h, w) <= 1600 else 4
    m = Image.fromarray((cand * 255).astype(np.uint8), 'L').reduce(f)
    sm = np.asarray(m) > 200
    lab, _ = label(sm)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    small_bg = (np.isin(lab, list(edge))).astype(np.uint8) * 255
    up = np.asarray(Image.fromarray(small_bg, 'L').resize((w, h), Image.NEAREST)) > 0
    bg = up & cand
    for _ in range(5):
        bg = dilate(bg, 1) & cand

    # Enclosed pure-white pockets (between legs, under arms, ponytail loops)
    pure = (mn >= 242) & ((mx - mn) <= 12) & ~bg
    sm_pure = np.asarray(Image.fromarray((pure * 255).astype(np.uint8)).reduce(f)) > 140
    plab, pn = label(sm_pure)
    if pn > 0:
        areas = np.bincount(plab.ravel(), minlength=pn + 1)
        keep_ids = [k for k in range(1, pn + 1) if areas[k] * (f * f) >= enclosed_min_area]
        if keep_ids:
            enc_sm = (np.isin(plab, keep_ids)).astype(np.uint8) * 255
            enc_up = np.asarray(Image.fromarray(enc_sm, 'L').resize((w, h), Image.NEAREST)) > 0
            enc = enc_up & pure
            for _ in range(3):
                enc = dilate(enc, 1) & (mn >= 235) & ((mx - mn) <= 18)
            bg |= enc

    alpha = np.where(bg, 0, 255).astype(np.float32)
    band = dilate(bg, 2) & ~bg
    lum = rgb.mean(axis=2)
    # Only feather near-white neutral pixels, keep saturated purple/blue glow edges crisp
    neutral = (mx - mn) <= 32
    soft = np.clip((255 - lum) / (255 - lum_min + 26), 0, 1) * 255
    alpha[band & neutral] = np.minimum(alpha[band & neutral], soft[band & neutral])

    edge_rgb = rgb.copy()
    fringe = band & neutral & (lum > 185)
    edge_rgb[fringe] = (edge_rgb[fringe] * 0.72).astype(np.int16)

    out = np.dstack([np.clip(edge_rgb, 0, 255).astype(np.uint8), alpha.astype(np.uint8)])
    return Image.fromarray(out, 'RGBA')


def slice_row_smart(rgba_row, n_frames, forward_fx=False):
    """Splits a single horizontal sprite-sheet row into n_frames cells by assigning
    every connected component to its owning character body (zero clipped blasts,
    zero stray boot tips from neighbour frames)."""
    arr = np.asarray(rgba_row)
    H, W = arr.shape[:2]
    alpha = arr[:, :, 3] > 28
    lum = arr[:, :, :3].mean(axis=2)
    dark = alpha & (lum < 155)

    # 1. Locate the n_frames main character bodies at 1/2 resolution
    f = 2
    sm_dark = np.asarray(Image.fromarray((dark * 255).astype(np.uint8)).reduce(f)) > 50
    sm_dark = dilate(sm_dark, 2)
    dlab, dn = label(sm_dark)
    bodies = []
    if dn > 0:
        areas = np.bincount(dlab.ravel(), minlength=dn + 1)
        for k in np.argsort(-areas):
            if k == 0 or areas[k] < 60:
                continue
            ys, xs = np.nonzero(dlab == k)
            bodies.append({
                'mask': dlab == k,
                'x0': int(xs.min()),
                'x1': int(xs.max()),
                'cx': float(np.median(xs)),
                'y0': int(ys.min()),
                'y1': int(ys.max()),
            })
            if len(bodies) == n_frames:
                break

    if len(bodies) != n_frames:
        return [rgba_row.crop((round(i * W / n_frames), 0, round((i + 1) * W / n_frames), H))
                for i in range(n_frames)]

    bodies.sort(key=lambda b: b['cx'])

    # 2. Label ALL opaque components at 1/2 resolution and assign each to a body
    sm_all = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).reduce(f)) > 35
    alab, an = label(sm_all)
    owners = [np.zeros_like(sm_all) for _ in range(n_frames)]

    for k in range(1, an + 1):
        comp = alab == k
        # Check direct overlap with the n_frames bodies first
        overlaps = [int((comp & b['mask']).sum()) for b in bodies]
        best_ov = max(overlaps)
        if best_ov > 0:
            # If one component bridges two bodies, split at the lowest-ink valley between them
            touched = [i for i, ov in enumerate(overlaps) if ov > 15]
            if len(touched) == 1:
                owners[touched[0]] |= comp
            else:
                ys, xs = np.nonzero(comp)
                for idx_pos, i in enumerate(touched):
                    left_cut = 0 if idx_pos == 0 else int((bodies[touched[idx_pos - 1]]['cx'] + bodies[i]['cx']) / 2)
                    right_cut = sm_all.shape[1] if idx_pos == len(touched) - 1 else int((bodies[i]['cx'] + bodies[touched[idx_pos + 1]]['cx']) / 2)
                    sub = comp.copy()
                    sub[:, :left_cut] = False
                    sub[:, right_cut:] = False
                    owners[i] |= sub
        else:
            # Detached piece (thrown dagger, frostball, flying sparks)
            ys, xs = np.nonzero(comp)
            cx = float(np.median(xs))
            if forward_fx:
                # Forward spell/projectile always belongs to the nearest caster on its LEFT
                left_casters = [i for i, b in enumerate(bodies) if b['cx'] <= cx]
                owner_i = left_casters[-1] if left_casters else 0
            else:
                owner_i = min(range(n_frames), key=lambda i: abs(cx - bodies[i]['cx']))
            owners[owner_i] |= comp

    cells = []
    for i in range(n_frames):
        m = dilate(owners[i], 2)
        up = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((W, H), Image.NEAREST)) > 0
        out_arr = arr.copy()
        out_arr[:, :, 3] = np.where(up, out_arr[:, :, 3], 0)
        ys, xs = np.nonzero(out_arr[:, :, 3] > 0)
        if len(xs) == 0:
            cells.append(Image.new('RGBA', (16, 16), (0, 0, 0, 0)))
        else:
            pad = 4
            x0, x1 = max(0, int(xs.min()) - pad), min(W, int(xs.max()) + pad + 1)
            y0, y1 = max(0, int(ys.min()) - pad), min(H, int(ys.max()) + pad + 1)
            cells.append(Image.fromarray(out_arr[y0:y1, x0:x1], 'RGBA'))
    return cells


def body_metrics(cell, torso_anchor=False):
    """Measures body centre x, top y, and feet y from DARK body pixels (armor/hair/boots)
    so glowing spells or energy shields do not pull the anchor or shrink the character.
    When torso_anchor=True, anchors cx on the waist/hips band (42%..76%) so swinging
    ponytails or outstretched boots never cause horizontal frame jitter."""
    arr = np.asarray(cell).astype(np.int16)
    alpha = arr[:, :, 3] > 128
    lum = arr[:, :, :3].mean(axis=2)
    sat = arr[:, :, :3].max(axis=2) - arr[:, :, :3].min(axis=2)
    dark = alpha & (lum < 140) & (sat < 90)
    if dark.sum() < 80:
        dark = alpha
    ys, xs = np.nonzero(dark)
    top = float(np.percentile(ys, 0.3))
    feet = float(np.percentile(ys, 99.7))
    bh = max(1.0, feet - top)
    if torso_anchor:
        row_idx = np.arange(arr.shape[0])[:, None]
        core = dark & (row_idx >= top + 0.42 * bh) & (row_idx <= top + 0.76 * bh)
        if core.sum() >= 60:
            _, cxs = np.nonzero(core)
            cx = float(np.median(cxs))
        else:
            cx = float(np.median(xs))
    else:
        cx = float(np.median(xs))
    return cx, feet, bh


def place_cell(cell, scale, cx, feet):
    w = max(1, int(round(cell.width * scale)))
    h = max(1, int(round(cell.height * scale)))
    img = cell.resize((w, h), Image.LANCZOS)
    ax, ay = cx * scale, feet * scale
    canvas = Image.new('RGBA', (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    canvas.alpha_composite(img, (int(round(CANVAS_W / 2 - ax)), int(round(FEET_Y - ay))))
    return canvas


def fit_on_canvas(cutout, target_body_h=BODY_H):
    bbox = cutout.getbbox()
    if not bbox:
        return Image.new('RGBA', (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    crop = cutout.crop(bbox)
    cx, feet, h = body_metrics(crop)
    return place_cell(crop, target_body_h / h, cx, feet)


def transform(frame, angle=0.0, sx=1.0, sy=1.0, dx=0, dy=0, pivot=None):
    px, py = pivot or (CANVAS_W / 2, FEET_Y)
    img = frame
    if sx != 1 or sy != 1:
        w, h = max(1, int(round(CANVAS_W * sx))), max(1, int(round(CANVAS_H * sy)))
        scaled = frame.resize((w, h), Image.LANCZOS)
        img = Image.new('RGBA', frame.size, (0, 0, 0, 0))
        img.alpha_composite(scaled, (int(round(px - px * sx)), int(round(py - py * sy))))
    if angle:
        img = img.rotate(angle, resample=Image.BICUBIC, center=(px, py))
    if dx or dy:
        moved = Image.new('RGBA', frame.size, (0, 0, 0, 0))
        moved.alpha_composite(img, (int(round(dx)), int(round(dy))))
        img = moved
    return img


def tint(frame, color=(255, 70, 90), amount=0.35):
    arr = np.asarray(frame).astype(np.float32)
    for i in range(3):
        arr[:, :, i] = arr[:, :, i] * (1 - amount) + color[i] * amount
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGBA')


def fade(frame, k):
    arr = np.asarray(frame).copy()
    arr[:, :, 3] = (arr[:, :, 3] * k).astype(np.uint8)
    return Image.fromarray(arr, 'RGBA')


def add_glow_arc(frame, color=(239, 68, 68), core=(254, 202, 202), cx_off=88, cy_off=-165, radius=135, width=26):
    ov = Image.new('RGBA', frame.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    cx, cy = CANVAS_W // 2 + cx_off, FEET_Y + cy_off
    bbox = [cx - radius, cy - radius, cx + radius, cy + radius]
    d.arc(bbox, start=-68, end=52, fill=color + (210,), width=width)
    d.arc([cx - radius + 6, cy - radius + 6, cx + radius - 6, cy + radius - 6],
          start=-58, end=42, fill=core + (235,), width=max(4, width // 3))
    ov = ov.filter(ImageFilter.GaussianBlur(1.5))
    out = frame.copy()
    out.alpha_composite(ov)
    return out


def add_frost_shield(frame, scale_k=1.0):
    """Composites a glowing translucent hexagonal ice-crystal barrier shield in front of Lyra."""
    ov = Image.new('RGBA', frame.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    cx, cy = CANVAS_W // 2 + 86, FEET_Y - 155
    rx, ry = int(42 * scale_k), int(86 * scale_k)
    outer = [
        (cx - rx // 2, cy - ry),
        (cx + rx // 2, cy - ry),
        (cx + rx, cy),
        (cx + rx // 2, cy + ry),
        (cx - rx // 2, cy + ry),
        (cx - rx, cy),
    ]
    inner = [(int(cx + (px - cx) * 0.68), int(cy + (py - cy) * 0.68)) for px, py in outer]
    d.polygon(outer, fill=(56, 189, 248, int(92 * min(1.0, scale_k))), outline=(186, 230, 253, 235))
    d.polygon(inner, fill=(186, 230, 253, int(105 * min(1.0, scale_k))), outline=(255, 255, 255, 240))
    d.line([(cx - rx + 6, cy), (cx + rx - 6, cy)], fill=(224, 242, 254, 190), width=2)
    ov = ov.filter(ImageFilter.GaussianBlur(0.8))
    out = frame.copy()
    out.alpha_composite(ov)
    return out


def save_anim_dir(subpath, name, frames, count_dict):
    folder = os.path.join(OUT, subpath)
    os.makedirs(folder, exist_ok=True)
    for i, f in enumerate(frames):
        f.save(os.path.join(folder, f'{name}_{i + 1:02d}.png'), optimize=True)
    count_dict[name] = len(frames)


def save_anim(char, name, frames, manifest):
    save_anim_dir(char, name, frames, manifest.setdefault(char, {}))


def process_sheet(folder, filename, rows_spec, pose_k=1.0, ref_row_idx=0, forward_fx=False, target_h=BODY_H, torso_anchor=False):
    """Processes a 1-row or 2-row sprite sheet from assets/v2/<folder>/<filename>."""
    img = Image.open(os.path.join(V2, folder, filename))
    rgba = remove_white_bg(img)
    W, H = rgba.size
    n_rows = len(rows_spec)
    row_cells = []
    row_metrics = []
    for r, (name, n_frames) in enumerate(rows_spec):
        y0 = round(r * H / n_rows)
        y1 = round((r + 1) * H / n_rows)
        row_img = rgba.crop((0, y0, W, y1))
        cells = slice_row_smart(row_img, n_frames, forward_fx=forward_fx)
        metrics = [body_metrics(c, torso_anchor=torso_anchor) for c in cells]
        row_cells.append((name, cells))
        row_metrics.append(metrics)

    ref_heights = [m[2] for m in row_metrics[ref_row_idx]]
    ref_h = float(np.median(ref_heights))
    scale = (target_h * pose_k) / ref_h

    out = {}
    for r, (name, cells) in enumerate(row_cells):
        frames = []
        for c, (cx, feet, _) in zip(cells, row_metrics[r]):
            frames.append(place_cell(c, scale, cx, feet))
        out[name] = frames
    return out


def process_hero_sheet(filename, rows_spec, pose_k=1.0, ref_row_idx=0, forward_fx=False, torso_anchor=False):
    return process_sheet('hero', filename, rows_spec, pose_k=pose_k, ref_row_idx=ref_row_idx, forward_fx=forward_fx, target_h=BODY_H, torso_anchor=torso_anchor)


def smooth_cycle_8(frames, curve):
    """Expands a 4-frame cyclic locomotion set into a fluid 8-frame micro-tweened cycle."""
    out = []
    for i in range(4):
        f = frames[i % len(frames)]
        ang_a, dy_a, sy_a, dx_a = curve[2 * i]
        ang_b, dy_b, sy_b, dx_b = curve[2 * i + 1]
        out.append(transform(f, angle=ang_a, dy=dy_a, sy=sy_a, dx=dx_a))
        out.append(transform(f, angle=ang_b, dy=dy_b, sy=sy_b, dx=dx_b))
    return out


def save_transparent_gif(frames, out_path, duration_ms=100):
    """Saves an RGBA frame sequence as a clean transparent looping animated GIF."""
    if not frames:
        return
    # Compute tight union bounding box across all frames
    bboxes = [f.getbbox() for f in frames if f.getbbox()]
    if not bboxes:
        return
    pad = 12
    x0 = max(0, min(b[0] for b in bboxes) - pad)
    y0 = max(0, min(b[1] for b in bboxes) - pad)
    x1 = min(frames[0].width, max(b[2] for b in bboxes) + pad)
    y1 = min(frames[0].height, max(b[3] for b in bboxes) + pad)

    pal_frames = []
    for f in frames:
        cropped = f.crop((x0, y0, x1, y1))
        arr = np.asarray(cropped)
        alpha = arr[:, :, 3]
        # Quantize RGB to 255 colors leaving index 255 as pure transparent
        rgb_img = Image.fromarray(arr[:, :, :3], 'RGB').quantize(colors=255, method=Image.Quantize.MEDIANCUT)
        p_arr = np.asarray(rgb_img).copy()
        pal = rgb_img.getpalette()[:255 * 3]
        pal += [255, 255, 255] * (256 - len(pal) // 3)
        p_arr[alpha < 96] = 255
        pf = Image.fromarray(p_arr, mode='P')
        pf.putpalette(pal)
        pf.info['transparency'] = 255
        pal_frames.append(pf)

    pal_frames[0].save(
        out_path,
        save_all=True,
        append_images=pal_frames[1:],
        duration=duration_ms,
        loop=0,
        disposal=2,
        transparency=255
    )


def build_hero(manifest):
    # All real multi-frame animation sheets
    anims = {}
    anims.update(process_hero_sheet('idle.png', [('idle', 4)], pose_k=1.00, torso_anchor=True))

    # Silky 8-frame torso-anchored biomechanical walk cycle (no horizontal jitter)
    raw_walk = process_hero_sheet('walk.png', [('walk', 4)], pose_k=0.99, torso_anchor=True)['walk']
    walk_curve = [
        (-0.2,  0, 1.000, 0),
        (-0.5,  2, 0.992, 3),
        (-0.6,  1, 0.996, 1),
        (-0.3, -2, 1.006, 3),
        ( 0.2, -3, 1.012, 0),
        ( 0.4,  0, 1.002, 3),
        ( 0.1,  2, 0.992, 1),
        (-0.1,  0, 1.000, 3),
    ]
    anims['walk'] = smooth_cycle_8(raw_walk, walk_curve)

    # Silky 8-frame torso-anchored elastic sprint cycle
    raw_run = process_hero_sheet('run.png', [('run', 4)], pose_k=0.94, torso_anchor=True)['run']
    run_curve = [
        (-1.5,  2, 0.986, -2),
        (-2.4,  4, 0.976,  3),
        (-3.0, -2, 0.998, -1),
        (-3.6, -7, 1.016,  4),
        (-3.2, -9, 1.018,  0),
        (-2.6, -4, 1.000,  4),
        (-2.0,  1, 0.988, -1),
        (-1.6, -2, 1.002,  3),
    ]
    anims['run'] = smooth_cycle_8(raw_run, run_curve)

    anims.update(process_hero_sheet('jump_fall.png', [('jump', 3), ('fall', 3)], pose_k=0.94, ref_row_idx=0))

    # True back-view 8-frame rung-by-rung ladder climb cycle (zero sideways mirror!)
    climb_sheet = os.path.join(V2, 'hero', 'climb.png')
    if os.path.exists(climb_sheet):
        raw_climb = process_hero_sheet('climb.png', [('climb', 4)], pose_k=1.08, torso_anchor=True)['climb']
        climb_curve = [
            (0.0,  0, 1.000, 0),
            (0.0, -4, 1.005, 0),
            (0.0, -2, 1.000, 0),
            (0.0, -6, 1.006, 0),
            (0.0,  0, 1.000, 0),
            (0.0, -4, 1.005, 0),
            (0.0, -2, 1.000, 0),
            (0.0, -6, 1.006, 0),
        ]
        anims['climb'] = smooth_cycle_8(raw_climb, climb_curve)
    else:
        c0 = transform(anims['idle'][0], dy=0)
        c1 = transform(anims['idle'][1], dy=-5, sy=0.99)
        anims['climb'] = [c0, c1, c0, c1]

    anims.update(process_hero_sheet('sword_defend.png', [('sword', 4), ('defend', 4)], pose_k=0.93, ref_row_idx=1))
    anims.update(process_hero_sheet('cast_wave.png', [('cast', 4)], pose_k=0.96, forward_fx=True))
    anims.update(process_hero_sheet('throw_dagger.png', [('throw', 4)], pose_k=0.96, forward_fx=True))
    # Clear tiny neighbour dagger tip on left edge of throw frame 4
    arr_t4 = np.asarray(anims['throw'][3]).copy()
    arr_t4[:, :195, 3] = 0
    anims['throw'][3] = Image.fromarray(arr_t4, 'RGBA')
    anims.update(process_hero_sheet('cast_ice.png', [('ice', 4)], pose_k=0.97, forward_fx=True))
    # hurt_die.jpg: top row has 2 standing hurt frames -> sets scale so kneeling/lying die frames stay exact size!
    anims.update(process_hero_sheet('hurt_die.jpg', [('hurt', 2), ('die', 4)], pose_k=0.97, ref_row_idx=0))

    for name, frames in anims.items():
        save_anim('hero', name, frames, manifest)

    # Export tightly-cropped peak VFX pose for Nyx Hero Select card
    card_specs = [
        ('card_shadow.png', anims.get('sword', [None]*3)[2]),
    ]
    for card_fn, frame in card_specs:
        if frame is not None and frame.getbbox():
            bb = frame.getbbox()
            pad = 10
            box = (max(0, bb[0] - pad), max(0, bb[1] - pad), min(frame.width, bb[2] + pad), min(frame.height, bb[3] + pad))
            frame.crop(box).save(os.path.join(OUT, 'hero', card_fn), optimize=True)
    return anims


def build_lyra(manifest):
    """Builds Lyra (Frost Valkyrie) sprites from generated 3D sheets into assets/processed/heroes/lyra/."""
    hero_sub = os.path.join('heroes', 'lyra')
    out_dir = os.path.join(OUT, hero_sub)
    os.makedirs(out_dir, exist_ok=True)

    # Clean old files inside heroes/lyra without rmtree
    for fn in os.listdir(out_dir):
        try:
            os.remove(os.path.join(out_dir, fn))
        except OSError:
            pass

    anims = {}
    # 1. Walk & Run (2x4 sheet -> 8-frame torso-anchored smooth cycles)
    wr = process_sheet(hero_sub, 'walk_run.png', [('walk', 4), ('run', 4)], pose_k=0.98, ref_row_idx=0, target_h=BODY_H, torso_anchor=True)
    walk_curve = [
        (-0.2,  0, 1.000, 0), (-0.4,  2, 0.992, 2),
        (-0.5,  1, 0.996, 1), (-0.2, -2, 1.006, 2),
        ( 0.2, -3, 1.010, 0), ( 0.4,  0, 1.002, 2),
        ( 0.1,  2, 0.992, 1), ( 0.0,  0, 1.000, 2),
    ]
    run_curve = [
        (-1.2,  2, 0.988, -2), (-2.0,  4, 0.978, 3),
        (-2.6, -2, 0.998, -1), (-3.2, -7, 1.014, 3),
        (-2.8, -8, 1.016,  0), (-2.2, -3, 1.000, 3),
        (-1.6,  1, 0.988, -1), (-1.2, -1, 1.002, 2),
    ]
    anims['walk'] = smooth_cycle_8(wr['walk'], walk_curve)
    anims['run'] = smooth_cycle_8(wr['run'], run_curve)

    # 3. Combat: Sword Slash & Frost Crystal Cast
    cb = process_sheet(hero_sub, 'combat.png', [('sword', 4), ('cast', 4)], pose_k=0.98, ref_row_idx=1, forward_fx=True, target_h=BODY_H, torso_anchor=True)
    anims['sword'] = cb['sword']
    anims['cast'] = cb['cast']
    anims['ice'] = cb['cast']
    anims['throw'] = cb['cast']

    # 4. Jump & Fall
    jf = process_sheet(hero_sub, 'jump_fall.png', [('jump', 3), ('fall', 3)], pose_k=0.96, ref_row_idx=1, target_h=BODY_H, torso_anchor=True)
    anims['jump'] = jf['jump']
    anims['fall'] = jf['fall']

    # 5. Back-view Ladder Climb (8-frame rung-by-rung)
    cl = process_sheet(hero_sub, 'climb.png', [('climb', 4)], pose_k=1.08, target_h=BODY_H, torso_anchor=True)
    climb_curve = [
        (0.0,  0, 1.000, 0), (0.0, -4, 1.005, 0),
        (0.0, -2, 1.000, 0), (0.0, -6, 1.006, 0),
        (0.0,  0, 1.000, 0), (0.0, -4, 1.005, 0),
        (0.0, -2, 1.000, 0), (0.0, -6, 1.006, 0),
    ]
    anims['climb'] = smooth_cycle_8(cl['climb'], climb_curve)

    # 6. Idle (clean breathing stance), Defend (frost crystal shield), Hurt & Die
    base_stand = anims['cast'][0]
    anims['idle'] = [transform(base_stand, sy=s) for s in (1.0, 0.988, 0.978, 0.988)]
    anims['defend'] = [add_frost_shield(transform(base_stand, sy=sy), sk) for sy, sk in [(0.99, 0.58), (0.98, 0.85), (0.975, 1.02), (0.985, 1.12)]]
    anims['hurt'] = [
        tint(transform(anims['jump'][0], angle=8, dy=2), color=(255, 110, 140), amount=0.25),
        tint(transform(anims['jump'][0], angle=14, dy=4), color=(255, 110, 140), amount=0.35),
    ]
    base_fall = anims['fall'][2]
    anims['die'] = [
        transform(base_fall, angle=14, dy=10),
        transform(base_fall, angle=38, dy=28),
        transform(base_fall, angle=66, dy=52),
        fade(transform(base_fall, angle=84, dy=70), 0.9),
    ]

    lyra_counts = {}
    for name, frames in anims.items():
        save_anim_dir(hero_sub, name, frames, lyra_counts)

    # Tightly cropped peak VFX card pose for Hero Select
    card_frame = anims['cast'][2]
    if card_frame.getbbox():
        bb = card_frame.getbbox()
        pad = 10
        box = (max(0, bb[0] - pad), max(0, bb[1] - pad), min(card_frame.width, bb[2] + pad), min(card_frame.height, bb[3] + pad))
        card_frame.crop(box).save(os.path.join(out_dir, 'card.png'), optimize=True)

    return anims, lyra_counts


def build_kael(manifest):
    """Builds Kael (Arcane Blade) sprites from generated 3D sheets into assets/processed/heroes/kael/."""
    hero_sub = os.path.join('heroes', 'kael')
    out_dir = os.path.join(OUT, hero_sub)
    os.makedirs(out_dir, exist_ok=True)

    for fn in os.listdir(out_dir):
        try:
            os.remove(os.path.join(out_dir, fn))
        except OSError:
            pass

    anims = {}
    wr = process_sheet(hero_sub, 'walk_run.png', [('walk', 4), ('run', 4)], pose_k=0.98, ref_row_idx=0, target_h=BODY_H, torso_anchor=True)
    walk_curve = [
        (-0.2,  0, 1.000, 0), (-0.4,  2, 0.992, 2),
        (-0.5,  1, 0.996, 1), (-0.2, -2, 1.006, 2),
        ( 0.2, -3, 1.010, 0), ( 0.4,  0, 1.002, 2),
        ( 0.1,  2, 0.992, 1), ( 0.0,  0, 1.000, 2),
    ]
    run_curve = [
        (-1.2,  2, 0.988, -2), (-2.0,  4, 0.978, 3),
        (-2.6, -2, 0.998, -1), (-3.2, -7, 1.014, 3),
        (-2.8, -8, 1.016,  0), (-2.2, -3, 1.000, 3),
        (-1.6,  1, 0.988, -1), (-1.2, -1, 1.002, 2),
    ]
    anims['walk'] = smooth_cycle_8(wr['walk'], walk_curve)
    anims['run'] = smooth_cycle_8(wr['run'], run_curve)

    cb = process_sheet(hero_sub, 'combat.png', [('sword', 4), ('cast', 4)], pose_k=0.98, ref_row_idx=1, forward_fx=True, target_h=BODY_H, torso_anchor=True)
    anims['sword'] = cb['sword']
    anims['cast'] = cb['cast']
    anims['ice'] = cb['cast']
    anims['throw'] = cb['cast']

    jf = process_sheet(hero_sub, 'jump_fall.png', [('jump', 3), ('fall', 3)], pose_k=0.98, ref_row_idx=1, target_h=BODY_H, torso_anchor=True)
    anims['jump'] = jf['jump']
    anims['fall'] = jf['fall']

    cl = process_sheet(hero_sub, 'climb.png', [('climb', 4)], pose_k=1.08, target_h=BODY_H, torso_anchor=True)
    climb_curve = [
        (0.0,  0, 1.000, 0), (0.0, -4, 1.005, 0),
        (0.0, -2, 1.000, 0), (0.0, -6, 1.006, 0),
        (0.0,  0, 1.000, 0), (0.0, -4, 1.005, 0),
        (0.0, -2, 1.000, 0), (0.0, -6, 1.006, 0),
    ]
    anims['climb'] = smooth_cycle_8(cl['climb'], climb_curve)

    dd = process_sheet(hero_sub, 'defend_die.png', [('defend', 4), ('die', 4)], pose_k=0.98, ref_row_idx=0, forward_fx=True, target_h=BODY_H, torso_anchor=True)
    anims['defend'] = dd['defend']
    anims['die'] = dd['die']
    base_stand = anims['defend'][0]
    anims['idle'] = [transform(base_stand, sy=s) for s in (1.0, 0.988, 0.978, 0.988)]
    anims['hurt'] = [dd['die'][0], dd['die'][1]]

    kael_counts = {}
    for name, frames in anims.items():
        save_anim_dir(hero_sub, name, frames, kael_counts)

    # Choose peak VFX frame (cast[2] vs sword[2]) for Kael Hero Select card
    def vfx_score(im):
        a = np.asarray(im)
        sat = a[:, :, :3].max(axis=2).astype(int) - a[:, :, :3].min(axis=2).astype(int)
        return int(((a[:, :, 3] > 80) & (sat > 55) & (a[:, :, :3].max(axis=2) > 150)).sum())

    card_frame = max((anims['cast'][2], anims['sword'][2]), key=vfx_score)
    if card_frame.getbbox():
        bb = card_frame.getbbox()
        pad = 10
        box = (max(0, bb[0] - pad), max(0, bb[1] - pad), min(card_frame.width, bb[2] + pad), min(card_frame.height, bb[3] + pad))
        card_frame.crop(box).save(os.path.join(out_dir, 'card.png'), optimize=True)

    return anims, kael_counts


def build_enemy(manifest):
    # Real multi-frame Obsidian Shadow Knight sheets with torso-anchored smooth 8-frame locomotion
    enemy_h = int(BODY_H * 1.05)
    anims = {}

    # Armed combat-ready idle breathing from strict side_view.jpg
    side_cut = remove_white_bg(Image.open(os.path.join(V2, 'enemy', 'side_view.jpg')))
    base_idle = fit_on_canvas(side_cut, enemy_h)
    anims['idle'] = [transform(base_idle, sy=s) for s in (1.0, 0.986, 0.974, 0.986)]

    raw_walk = process_sheet('enemy', 'walk.jpg', [('walk', 4)], pose_k=0.99, target_h=enemy_h, torso_anchor=True)['walk']
    e_walk_curve = [
        (0.0,  0, 1.000, 0), (-0.4,  2, 0.992, 2),
        (-0.5, 1, 0.996, 1), (-0.2, -2, 1.006, 2),
        (0.2, -3, 1.010, 0), ( 0.4,  0, 1.002, 2),
        (0.1,  2, 0.992, 1), ( 0.0,  0, 1.000, 2),
    ]
    anims['walk'] = smooth_cycle_8(raw_walk, e_walk_curve)

    raw_run = process_sheet('enemy', 'run.jpg', [('run', 4)], pose_k=0.93, target_h=enemy_h, torso_anchor=True)['run']
    e_run_curve = [
        (-1.0,  2, 0.986, -2), (-2.0,  4, 0.978, 3),
        (-2.5, -2, 0.996, -1), (-3.0, -6, 1.014, 3),
        (-2.6, -7, 1.014,  0), (-2.0, -3, 1.000, 3),
        (-1.4,  1, 0.988, -1), (-1.0, -1, 1.000, 2),
    ]
    anims['run'] = smooth_cycle_8(raw_run, e_run_curve)

    anims.update(process_sheet('enemy', 'attack.jpg', [('attack', 4)], pose_k=0.98, forward_fx=True, target_h=enemy_h))
    # Clear neighbour purple slash sliver on far left of attack frame 4
    arr_a4 = np.asarray(anims['attack'][3]).copy()
    arr_a4[:, :175, 3] = 0
    anims['attack'][3] = Image.fromarray(arr_a4, 'RGBA')
    anims.update(process_sheet('enemy', 'hurt_die.jpg', [('hurt', 2), ('die', 4)], pose_k=0.98, ref_row_idx=0, target_h=enemy_h))

    for name, frames in anims.items():
        save_anim('orc', name, frames, manifest)
    return anims


def build_gifs(hero_anims, enemy_anims, manifest, lyra_anims=None, kael_anims=None):
    gdir = os.path.join(OUT, 'gifs')
    os.makedirs(gdir, exist_ok=True)
    specs = [
        ('hero_walk', hero_anims.get('walk'), 100),
        ('hero_run', hero_anims.get('run'), 75),
        ('hero_climb', hero_anims.get('climb'), 125),
        ('enemy_walk', enemy_anims.get('walk'), 110),
        ('enemy_run', enemy_anims.get('run'), 85),
    ]
    if lyra_anims:
        specs.extend([
            ('lyra_walk', lyra_anims.get('walk'), 100),
            ('lyra_run', lyra_anims.get('run'), 75),
            ('lyra_climb', lyra_anims.get('climb'), 125),
        ])
    if kael_anims:
        specs.extend([
            ('kael_walk', kael_anims.get('walk'), 100),
            ('kael_run', kael_anims.get('run'), 75),
            ('kael_climb', kael_anims.get('climb'), 125),
        ])
    gif_map = {}
    for name, frames, dur in specs:
        if frames:
            out_path = os.path.join(gdir, f'{name}.gif')
            save_transparent_gif(frames, out_path, duration_ms=dur)
            gif_map[name] = f'gifs/{name}.gif'
    manifest['gifs'] = gif_map


def build_projectiles_and_items(manifest):
    pdir = os.path.join(OUT, 'projectiles')
    os.makedirs(pdir, exist_ok=True)
    S = 96
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)

    def radial_orb(core, mid, outer):
        cx, cy = 62.0, 48.0
        dx = np.where(xx < cx, (xx - cx) / 52.0, (xx - cx) / 28.0)
        dy = (yy - cy) / 22.0
        r = np.sqrt(dx * dx + dy * dy)
        a = np.clip(1.0 - r, 0.0, 1.0) ** 1.25
        t1 = np.clip(1.0 - r * 1.3, 0.0, 1.0)
        t2 = np.clip(1.0 - r * 2.4, 0.0, 1.0)
        rgb = np.zeros((S, S, 3), dtype=np.float32)
        for i in range(3):
            c = outer[i] * (1 - t1) + mid[i] * t1
            c = c * (1 - t2) + core[i] * t2
            rgb[:, :, i] = c
        return Image.fromarray(np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), (a * 255).astype(np.uint8)]), 'RGBA')

    radial_orb((255, 240, 255), (185, 95, 255), (90, 25, 180)).save(os.path.join(pdir, 'arcane.png'), optimize=True)

    ice = radial_orb((245, 255, 255), (105, 210, 255), (30, 110, 220))
    d = ImageDraw.Draw(ice)
    d.polygon([(88, 48), (58, 34), (44, 48), (58, 62)], fill=(210, 248, 255, 235), outline=(255, 255, 255, 255))
    ice.save(os.path.join(pdir, 'ice.png'), optimize=True)

    dag = Image.new('RGBA', (110, 48), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dag)
    dd.polygon([(4, 24), (58, 12), (96, 24), (58, 36)], fill=(170, 75, 255, 125))
    dd.polygon([(42, 24), (66, 15), (104, 24), (66, 33)], fill=(230, 220, 245, 255), outline=(95, 45, 140, 255))
    dd.polygon([(46, 24), (68, 18), (98, 24)], fill=(255, 250, 255, 245))
    dd.rectangle([(24, 21), (44, 27)], fill=(65, 50, 75, 255))
    dd.ellipse([(14, 18), (26, 30)], outline=(185, 165, 215, 255), width=3)
    dag.save(os.path.join(pdir, 'dagger.png'), optimize=True)

    pot_dir = os.path.join(OUT, 'potions')
    os.makedirs(pot_dir, exist_ok=True)
    pot = Image.new('RGBA', (64, 80), (0, 0, 0, 0))
    pd = ImageDraw.Draw(pot)
    pd.rounded_rectangle([(24, 8), (40, 18)], radius=3, fill=(165, 115, 65, 255), outline=(85, 55, 30, 255), width=2)
    pd.rectangle([(26, 18), (38, 28)], fill=(200, 230, 245, 190), outline=(140, 180, 200, 255), width=2)
    pd.ellipse([(10, 26), (54, 72)], fill=(200, 230, 245, 140), outline=(220, 245, 255, 230), width=3)
    pd.pieslice([(14, 30), (50, 68)], start=0, end=180, fill=(235, 45, 65, 240))
    pd.rectangle([(14, 46), (50, 52)], fill=(255, 85, 100, 240))
    pd.ellipse([(18, 36), (26, 48)], fill=(255, 255, 255, 180))
    pot.save(os.path.join(pot_dir, 'health.png'), optimize=True)

    manifest['projectiles'] = {
        'arcane': 'projectiles/arcane.png',
        'ice': 'projectiles/ice.png',
        'dagger': 'projectiles/dagger.png'
    }
    manifest['potions'] = {'health': 'potions/health.png'}


def build_backgrounds(manifest):
    folder = os.path.join(OUT, 'backgrounds')
    os.makedirs(folder, exist_ok=True)
    bg_map = {}

    for name in ('forest', 'cave', 'dungeon', 'sakura', 'sky'):
        src = os.path.join(V2, 'backgrounds', f'{name}.jpg')
        if not os.path.exists(src):
            continue
        im = Image.open(src).convert('RGB').resize((1920, 1080), Image.LANCZOS)
        im.save(os.path.join(folder, f'{name}.jpg'), quality=92, optimize=True)
        bg_map[name] = f'backgrounds/{name}.jpg'

    manifest['backgrounds'] = bg_map


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for sub in ('hero', 'orc', 'projectiles', 'potions', 'backgrounds', 'gifs'):
        d = os.path.join(OUT, sub)
        if os.path.isdir(d):
            for fn in os.listdir(d):
                try:
                    os.remove(os.path.join(d, fn))
                except OSError:
                    pass
    manifest = {'canvas': {'w': CANVAS_W, 'h': CANVAS_H, 'feetY': FEET_Y, 'bodyH': BODY_H}}
    hero_anims = build_hero(manifest)
    print('v2 real hero (Nyx) sheets done')
    lyra_anims, lyra_counts = build_lyra(manifest)
    print('v2 real hero (Lyra) sheets done')
    kael_anims, kael_counts = build_kael(manifest)
    print('v2 real hero (Kael) sheets done')
    manifest['heroes'] = {
        'nyx': {'base': 'hero', 'anims': manifest.get('hero', {})},
        'lyra': {'base': 'heroes/lyra', 'anims': lyra_counts},
        'kael': {'base': 'heroes/kael', 'anims': kael_counts},
    }
    enemy_anims = build_enemy(manifest)
    print('v2 enemy done')
    build_gifs(hero_anims, enemy_anims, manifest, lyra_anims=lyra_anims, kael_anims=kael_anims)
    print('gifs exported')
    build_projectiles_and_items(manifest)
    build_backgrounds(manifest)
    with open(os.path.join(OUT, 'manifest.json'), 'w') as f:
        json.dump(manifest, f, indent=2)
    print(json.dumps(manifest, indent=2))
