// bake human <glb> <points> <out.bin> <out.json> | bake land <globe-scene.js> <out.bin>
use serde_json::Value;
use std::{collections::HashMap, env, fs};
type V = [f32; 3];
fn sub(a: V, b: V) -> V { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
fn cross(a: V, b: V) -> V { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
fn len(a: V) -> f32 { (a[0] * a[0] + a[1] * a[1] + a[2] * a[2]).sqrt() }
fn ss(a: f32, b: f32, x: f32) -> f32 { let t = ((x - a) / (b - a)).clamp(0., 1.); t * t * (3. - 2. * t) }
fn mix(a: f32, b: f32, t: f32) -> f32 { a + (b - a) * t }
const BONES: [&str; 21] = ["pelvis", "spine", "chest", "neck", "head", "clavL", "armL", "foreL", "handL", "clavR", "armR", "foreR", "handR", "thighL", "shinL", "footL", "toeL", "thighR", "shinR", "footR", "toeR"];
fn group(n: &str) -> usize {
    let (l, r) = (n.ends_with(".L"), n.ends_with(".R"));
    let side = |a: usize, b: usize| if r { b } else { let _ = l; a };
    if n.starts_with("upperleg") { side(13, 17) } else if n.starts_with("lowerleg") { side(14, 18) } else if n.starts_with("foot") { side(15, 19) } else if n.starts_with("toe") { side(16, 20) }
    else if n.starts_with("clavicle") || n.starts_with("shoulder") { side(5, 9) } else if n.starts_with("upperarm") { side(6, 10) } else if n.starts_with("lowerarm") { side(7, 11) }
    else if n.starts_with("wrist") || n.starts_with("finger") || n.starts_with("metacarpal") { side(8, 12) }
    else if n.starts_with("spine04") || n.starts_with("spine03") { 1 } else if n.starts_with("spine02") || n.starts_with("spine01") || n.starts_with("breast") { 2 }
    else if n.starts_with("neck") { 3 } else if n == "root" || n.starts_with("pelvis") || n.starts_with("spine05") { 0 } else { 4 }
}
fn human(a: &[String]) {
    let b = fs::read(&a[0]).unwrap(); let u = |o: usize| u32::from_le_bytes(b[o..o + 4].try_into().unwrap()) as usize;
    let jl = u(12); let j: Value = serde_json::from_slice(&b[20..20 + jl]).unwrap(); let bin = &b[28 + jl..];
    let acc = |i: usize| -> (Vec<f32>, usize) {
        let c = &j["accessors"][i]; let v = &j["bufferViews"][c["bufferView"].as_u64().unwrap() as usize];
        let o = (v["byteOffset"].as_u64().unwrap_or(0) + c["byteOffset"].as_u64().unwrap_or(0)) as usize;
        let k = match c["type"].as_str().unwrap() { "SCALAR" => 1, "VEC2" => 2, "VEC3" => 3, "VEC4" => 4, _ => 16 };
        let ct = c["componentType"].as_u64().unwrap(); let sz = match ct { 5121 => 1, 5123 => 2, _ => 4 }; let st = v["byteStride"].as_u64().map(|x| x as usize).unwrap_or(sz * k);
        let n = c["count"].as_u64().unwrap() as usize; let mut out = Vec::with_capacity(n * k);
        for i in 0..n { for q in 0..k { let p = o + i * st + q * sz; out.push(match ct { 5121 => bin[p] as f32, 5123 => u16::from_le_bytes([bin[p], bin[p + 1]]) as f32, 5125 => u32::from_le_bytes(bin[p..p + 4].try_into().unwrap()) as f32, _ => f32::from_le_bytes(bin[p..p + 4].try_into().unwrap()) }) } }
        (out, k)
    };
    let skin = &j["skins"][0]; let names: Vec<String> = skin["joints"].as_array().unwrap().iter().map(|n| j["nodes"][n.as_u64().unwrap() as usize]["name"].as_str().unwrap().to_string()).collect();
    let ibm = acc(skin["inverseBindMatrices"].as_u64().unwrap() as usize).0;
    let head = |n: &str| -> V { let i = names.iter().position(|x| x == n).unwrap_or_else(|| panic!("no bone {n}: {names:?}")); let m = &ibm[i * 16..]; let t = [m[12], m[13], m[14]]; let s = m[0] * m[0] + m[1] * m[1] + m[2] * m[2]; let mut o = [0.; 3]; for c in 0..3 { o[c] = -(m[c * 4] * t[0] + m[c * 4 + 1] * t[1] + m[c * 4 + 2] * t[2]) / s } o };
    let hn = ["root", "spine04", "spine02", "neck01", "head", "clavicle.L", "upperarm01.L", "lowerarm01.L", "wrist.L", "clavicle.R", "upperarm01.R", "lowerarm01.R", "wrist.R", "upperleg01.L", "lowerleg01.L", "foot.L", "toe3-1.L", "upperleg01.R", "lowerleg01.R", "foot.R", "toe3-1.R"];
    let mut heads: Vec<V> = hn.iter().map(|n| head(n)).collect();
    for (n, h) in BONES.iter().zip(&heads) { eprintln!("{n:7} {:.3} {:.3} {:.3}", h[0], h[1], h[2]) }
    // Gather the mesh: position, part, reduced weights
    let (mut pos, mut part, mut wts, mut tri): (Vec<V>, Vec<u8>, Vec<[f32; 22]>, Vec<[usize; 3]>) = (vec![], vec![], vec![], vec![]);
    for (mi, m) in j["meshes"].as_array().unwrap().iter().enumerate() { for (pi, p) in m["primitives"].as_array().unwrap().iter().enumerate() {
        let at = |s: &str| acc(p["attributes"][s].as_u64().unwrap() as usize).0; let (ps, js, ws) = (at("POSITION"), at("JOINTS_0"), at("WEIGHTS_0")); let base = pos.len();
        for i in 0..ps.len() / 3 { pos.push([ps[i * 3], ps[i * 3 + 1], ps[i * 3 + 2]]); part.push(if mi == 1 { 9 } else { pi as u8 }); let mut w = [0f32; 22]; for q in 0..4 { let jn = js[i * 4 + q] as usize; w[group(&names[jn])] += ws[i * 4 + q]; if names[jn].starts_with("breast") { w[21] += ws[i * 4 + q] } } wts.push(w) }
        let ix = acc(p["indices"].as_u64().unwrap() as usize).0; for t in ix.chunks_exact(3) { tri.push([base + t[0] as usize, base + t[1] as usize, base + t[2] as usize]) }
    } }
    // Clothes. 1 skin 2 hair 3 shirt 4 trousers 5 shoes 6 eyes and brows 7 lips
    let (hipy, eye) = (heads[13][1], 1.49f32); let mut reg = vec![1u8; pos.len()];
    let chestz = pos.iter().zip(&wts).filter(|(p, w)| w[2] > 0.5 && (p[1] - 1.2).abs() < 0.03 && p[0].abs() < 0.06).fold(-9f32, |a, (p, _)| a.max(p[2])); eprintln!("chest front z {chestz:.3}");
    for i in 0..pos.len() {
        let (w, p) = (wts[i], &mut pos[i]); let arms = w[5] + w[6] + w[7] + w[8] + w[9] + w[10] + w[11] + w[12]; let s = p[0].signum(); let h = w[4] + 0.0;
        p[2] -= 0.056 * w[21]; // flatten the chest under a loose shirt
        p[0] += s * 0.016 * arms.min(1.);
        let legs: f32 = w[13..21].iter().sum(); let (sl, side) = if p[0] > 0. { (0, 13) } else { (1, 17) }; let _ = sl;
        let along = |a: V, b: V, y: f32| { let t = ((a[1] - y) / (a[1] - b[1])).clamp(0., 1.); [mix(a[0], b[0], t), y, mix(a[2], b[2], t)] };
        if part[i] == 9 { reg[i] = 6 } else if part[i] == 2 { reg[i] = 7 }
        else if h > 0.5 {
            // short hair: high at the forehead, over the ears at the sides, down to the nape
            let j = (((i * 7919) % 1000) as f32 / 1000. - 0.5) * 0.012; let f = ss(0.03, 0.105, p[2]); let side = ss(0.045, 0.068, p[0].abs());
            let line = mix(mix(1.448, 1.512, ss(-0.045, 0.035, p[2])), 1.553 - 0.012 * side, f) + j;
            if p[1] > line { reg[i] = 2; let c = [0., 1.5, 0.045]; let d = sub(*p, c); let l = len(d); let e = 0.003 + 0.019 * ss(1.50, 1.585, p[1]) + 0.006 * f * ss(1.56, 1.6, p[1]); for q in 0..3 { p[q] += d[q] / l * e } }
            else if p[2] > 0.095 && (p[1] - (eye + 0.0225 - 0.10 * (p[0].abs() - 0.03).powi(2) * 40.)).abs() < 0.0042 && p[0].abs() > 0.012 && p[0].abs() < 0.047 { reg[i] = 6 }
        } else if arms > 0.5 && (w[8] + w[12] + w[7] + w[11]) < 0.5 && { let k = if p[0] > 0. { 6 } else { 10 }; let (a, b) = (heads[k], heads[k + 1]); let ab = sub(b, a); let d = sub(*p, a); (d[0] * ab[0] + d[1] * ab[1] + d[2] * ab[2]) / (len(ab) * len(ab)) < 0.62 } || (arms + w[1] + w[2] + w[0] + w[3] > 0.5 && p[1] > hipy - 0.02 && p[1] < 1.345 + 0.03 * ss(0.03, 0.09, p[0].abs()) && legs < 0.9 && w[7] + w[8] + w[11] + w[12] < 0.5 && part[i] == 0) {
            reg[i] = 3;
            if arms > 0.5 { let k = if p[0] > 0. { 6 } else { 10 }; let (a, b) = (heads[k], heads[k + 1]); let ab = sub(b, a); let d = sub(*p, a); let t = (d[0] * ab[0] + d[1] * ab[1] + d[2] * ab[2]) / (len(ab) * len(ab)); let c = [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t]; let r = sub(*p, c); let l = len(r).max(1e-4); let e = 0.004 + 0.016 * ss(0.1, 0.6, t); for q in 0..3 { p[q] += r[q] / l * e } }
            else { // hang from the chest, straight at the sides
                let y = p[1]; let hang = ss(1.24, 1.12, y); let hem = ss(1.0, 0.9, y); let cz = 0.012; let (dx, dz) = (p[0], p[2] - cz); let r = (dx * dx + dz * dz).sqrt().max(1e-4); let (ux, uz) = (dx / r, dz / r);
                let (ax, az) = (0.150 + 0.012 * hem, 0.101 + 0.006 * hem); let el = 1. / ((ux / ax).powi(2) + (uz / az).powi(2)).sqrt(); let want = (r + 0.010).max(el * hang); p[0] = ux * want; p[2] = cz + uz * want }
        } else if legs + w[0] > 0.5 && (w[15] + w[16] + w[19] + w[20] < 0.55 || p[1] > 0.085) && p[1] > 0.072 {
            reg[i] = 4; let k = side; let y = p[1]; let c = if y > heads[k + 1][1] { along(heads[k], heads[k + 1], y) } else { along(heads[k + 1], heads[k + 2], y) };
            if y < hipy - 0.05 { let (dx, dz) = (p[0] - c[0], p[2] - c[2]); let r = (dx * dx + dz * dz).sqrt().max(1e-4); let cut = if y > heads[k + 1][1] { mix(0.066, 0.082, ss(heads[k + 1][1], hipy, y)) } else { mix(0.058, 0.066, ss(0.08, heads[k + 1][1], y)) }; let f = ss(hipy - 0.05, hipy - 0.14, y); let want = mix(r, (r + 0.006).max(cut), f); p[0] = c[0] + dx / r * want; p[2] = c[2] + dz / r * want } else { p[0] *= 0.97 }
        } else if legs > 0.5 { reg[i] = 5; let k = side; let c = heads[k + 2]; let toe = heads[k + 3]; let t = ss(c[2] - 0.05, toe[2] + 0.05, p[2]); let cx = mix(c[0], toe[0], t); p[0] = cx + (p[0] - cx) * 1.10; if p[1] > 0.02 { p[1] += 0.010 } p[2] += 0.012 * t }
    }
    for h in heads.iter_mut().enumerate().filter(|(i, _)| (6..=8).contains(i) || (10..=12).contains(i)).map(|x| x.1) { h[0] += h[0].signum() * 0.016 }
    // Smooth normals and weld by position
    let key = |p: V| ((p[0] * 2e4).round() as i32, (p[1] * 2e4).round() as i32, (p[2] * 2e4).round() as i32);
    let mut nm: HashMap<_, V> = HashMap::new(); let ok = |t: &[usize; 3]| ![1u8, 3, 4].contains(&part[t[0]]) && !(part[t[0]] == 5);
    for t in &tri { let n = cross(sub(pos[t[1]], pos[t[0]]), sub(pos[t[2]], pos[t[0]])); for v in t { let e = nm.entry(key(pos[*v])).or_insert([0.; 3]); for q in 0..3 { e[q] += n[q] } } }
    let _ = ok;
    let dens = |t: &[usize; 3]| -> f32 { if [1, 3, 4, 5].contains(&part[t[0]]) { return 0. } match reg[t[0]] { 6 => 9., 7 => 7., 2 => 2.2, 5 => 1.6, 1 => if wts[t[0]][4] > 0.5 { 4.2 } else { 2.2 }, _ => 1. } };
    let mut cum = Vec::with_capacity(tri.len()); let mut tot = 0f64; for t in &tri { tot += (len(cross(sub(pos[t[1]], pos[t[0]]), sub(pos[t[2]], pos[t[0]]))) * dens(t)) as f64; cum.push(tot) }
    let n: usize = a[1].parse().unwrap(); let mut seed = 99991u64; let mut rnd = || { seed ^= seed << 13; seed ^= seed >> 7; seed ^= seed << 17; (seed >> 11) as f64 / (1u64 << 53) as f64 };
    let mut rows: Vec<[u8; 16]> = vec![]; let mut tally = [0; 10];
    for i in 0..n { let x = (i as f64 + rnd()) / n as f64 * tot; let t = tri[cum.partition_point(|c| *c < x).min(tri.len() - 1)]; let (mut r, mut s) = (rnd() as f32, rnd() as f32); if r + s > 1. { r = 1. - r; s = 1. - s } let q = [1. - r - s, r, s];
        let (mut p, mut nn, mut w) = ([0f32; 3], [0f32; 3], [0f32; 21]); for k in 0..3 { let m = nm[&key(pos[t[k]])]; let l = len(m).max(1e-9); for c in 0..3 { p[c] += pos[t[k]][c] * q[k]; nn[c] += m[c] / l * q[k] } for c in 0..21 { w[c] += wts[t[k]][c] * q[k] } }
        let l = len(nn).max(1e-6); let mut o: Vec<usize> = (0..21).collect(); o.sort_by(|a, b| w[*b].partial_cmp(&w[*a]).unwrap()); let sum = w[o[0]] + w[o[1]] + w[o[2]]; tally[reg[t[0]] as usize] += 1;
        let mut e = [0u8; 16]; for c in 0..3 { e[c * 2..c * 2 + 2].copy_from_slice(&((p[c] * 16000.) as i16).to_le_bytes()); e[6 + c] = (nn[c] / l * 127.) as i8 as u8; e[9 + c] = o[c] as u8 } e[12] = (w[o[0]] / sum * 255.) as u8; e[13] = (w[o[1]] / sum * 255.) as u8; e[14] = reg[t[0]]; e[15] = (rnd() * 255.) as u8; rows.push(e) }
    eprintln!("regions {tally:?}"); fs::write(&a[2], rows.concat()).unwrap();
    fs::write(&a[3], serde_json::to_string(&heads.iter().map(|h| h.iter().map(|x| (x * 1e4).round() / 1e4).collect::<Vec<f32>>()).collect::<Vec<_>>()).unwrap()).unwrap();
}
fn land(a: &[String]) {
    let js = fs::read_to_string(&a[0]).unwrap(); let mut best = ""; for s in js.split('\'') { if s.len() > best.len() && s.bytes().all(|c| c.is_ascii_alphanumeric() || b"+/=".contains(&c)) { best = s } }
    let val = |c: u8| match c { b'A'..=b'Z' => c - 65, b'a'..=b'z' => c - 71, b'0'..=b'9' => c + 4, b'+' => 62, _ => 63 } as u32; let mut by = vec![]; let (mut ac, mut bt) = (0u32, 0);
    for c in best.bytes().filter(|c| *c != b'=') { ac = ac << 6 | val(c); bt += 6; if bt >= 8 { bt -= 8; by.push((ac >> bt) as u8); ac &= (1 << bt) - 1 } }
    let v: Vec<f32> = by.chunks_exact(2).map(|b| i16::from_le_bytes([b[0], b[1]]) as f32 / 32767.).collect(); let d: Vec<V> = v.chunks_exact(2).map(|p| { let (l, a) = ((p[0] * 180.).to_radians(), (p[1] * 90.).to_radians()); [a.cos() * l.cos(), a.sin(), a.cos() * l.sin()] }).collect();
    let (w, h) = (1024usize, 512usize); let near = 0.82f32.to_radians().cos(); let mut m = vec![vec![false; w]; h];
    for r in 0..h { let la = ((r as f32 + 0.5) / h as f32 * 180. - 90.).to_radians(); let band: Vec<_> = d.iter().filter(|q| (q[1].asin() - la).abs() < 0.0145).collect(); for c in 0..w { let lo = ((c as f32 + 0.5) / w as f32 * 360. - 180.).to_radians(); let q = [la.cos() * lo.cos(), la.sin(), la.cos() * lo.sin()]; m[r][c] = band.iter().any(|x| x[0] * q[0] + x[1] * q[1] + x[2] * q[2] > near) } }
    let row = |la: f32| ((la + 90.) / 180. * h as f32) as usize; for (lo, hi) in [(-18.6f32, -14.2f32), (63.6, 67.2)] { let (a, b) = (row(lo), row(hi)); let (ra, rb) = (m[a].clone(), m[b].clone()); for r in a..=b { m[r] = if r * 2 < a + b { ra.clone() } else { rb.clone() } } }
    let mut o = vec![0u8; w * h / 8]; for r in 0..h { for c in 0..w { if m[r][c] { o[(r * w + c) / 8] |= 1 << (c % 8) } } } fs::write(&a[1], o).unwrap();
}
fn main() { let a: Vec<String> = env::args().skip(1).collect(); if a[0] == "human" { human(&a[1..]) } else { land(&a[1..]) } }
