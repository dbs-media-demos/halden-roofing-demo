import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng } from "./geometry";
import { leafTexture, blobTexture } from "./textures";

/*
 * Trees and shrubs as layered leaf cards: each crown is a handful of lobes, every lobe a dark
 * leafy core wrapped in alpha-tested cards painted with leaf sprays (textures.ts). The cards'
 * normals point out of their lobe, so light wraps the crown like a volume instead of flickering
 * card by card, and inner and lower cards are darker (vertex colour) for depth. Everything is
 * merged: all cards are one draw call, all cores one instanced mesh, all contact shadows one mesh.
 */

type Lobe = { c: THREE.Vector3; r: THREE.Vector3; cards: number; size: number; core: number };

export type Foliage = {
  objects: THREE.Object3D[];
  geos: THREE.BufferGeometry[];
  mats: THREE.Material[];
  texs: THREE.Texture[];
};

/** Lumpy unit sphere (merged so the bumps stay smooth): the dark core inside each lobe. */
function lumpySphere() {
  const ico = new THREE.IcosahedronGeometry(1, 2);
  ico.deleteAttribute("normal");
  ico.deleteAttribute("uv");
  const g = mergeVertices(ico);
  ico.dispose();
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 5.1 + 1.3) * Math.sin(v.y * 4.3 + 0.7) * Math.sin(v.z * 5.7 + 2.1);
    v.multiplyScalar(1 + n * 0.16);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

export function buildFoliage({
  oaks,
  shrubs,
  seed = 21,
}: {
  oaks: { x: number; z: number; s: number }[];
  shrubs: { x: number; z: number; s: number }[];
  seed?: number;
}): Foliage {
  const r = rng(seed);
  const lobes: Lobe[] = [];
  const shadows: { x: number; z: number; w: number; d: number; o: number }[] = [];
  const bark: THREE.BufferGeometry[] = [];

  // ── live oaks: a short trunk, limbs reaching out to a wide, flat crown of 6-8 lobes ──
  for (const { x, z, s } of oaks) {
    const lean = (r() - 0.5) * 0.18;
    const trunkTop = new THREE.Vector3(x + Math.sin(lean) * 2.6 * s, 2.7 * s, z);
    const trunk = new THREE.CylinderGeometry(0.2 * s, 0.34 * s, 2.9 * s, 9);
    trunk.translate(0, 1.45 * s, 0);
    trunk.rotateZ(-lean);
    trunk.translate(x, 0, z);
    bark.push(trunk);
    const n = 6 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.6;
      const d = (i === 0 ? 0 : 1.5 + r() * 1.9) * s;
      const c = new THREE.Vector3(x + Math.cos(a) * d, (4.5 + r() * 1.4) * s - d * d * 0.04, z + Math.sin(a) * d * 0.85);
      if (i === 0) c.y += 0.9 * s;
      const k = (1.5 + r() * 0.6) * s;
      lobes.push({ c, r: new THREE.Vector3(k * 1.2, k * 0.78, k * 1.1), cards: 44, size: 2.3 * s, core: 0.58 });
      // a limb from the trunk into the lobe
      const to = c.clone().lerp(trunkTop, 0.25);
      const dir = to.clone().sub(trunkTop);
      const limb = new THREE.CylinderGeometry(0.07 * s, 0.15 * s, dir.length(), 6);
      limb.translate(0, dir.length() / 2, 0);
      limb.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
      limb.translate(trunkTop.x, trunkTop.y, trunkTop.z);
      bark.push(limb);
    }
    shadows.push({ x, z, w: 9 * s, d: 8 * s, o: 0.42 });
  }

  // ── shrubs: boxwood mounds, two or three lobes each, smaller sprays ──
  for (const { x, z, s } of shrubs) {
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Vector3(x + (r() - 0.5) * s, s * 0.5, z + (r() - 0.5) * s * 0.5);
      lobes.push({ c, r: new THREE.Vector3(s * (0.62 + r() * 0.25), s * (0.5 + r() * 0.18), s * (0.55 + r() * 0.25)), cards: 11, size: s * 1.0, core: 0.72 });
    }
    shadows.push({ x, z, w: s * 3.2, d: s * 2.2, o: 0.55 });
  }

  // ── cards ──
  const total = lobes.reduce((t, l) => t + l.cards, 0);
  const pos = new Float32Array(total * 12);
  const nor = new Float32Array(total * 12);
  const uv = new Float32Array(total * 8);
  const col = new Float32Array(total * 12);
  const idx: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const n = new THREE.Vector3(),
    t1 = new THREE.Vector3(),
    t2 = new THREE.Vector3(),
    p = new THREE.Vector3(),
    q = new THREE.Vector3(),
    soft = new THREE.Vector3();
  let k = 0;
  for (const L of lobes) {
    for (let i = 0; i < L.cards; i++, k++) {
      // a point near the lobe's surface, more of them on top
      n.set(r() * 2 - 1, r() * 1.6 - 0.6, r() * 2 - 1).normalize();
      const depth = 0.62 + r() * 0.42;
      p.set(n.x * L.r.x, n.y * L.r.y, n.z * L.r.z).multiplyScalar(depth).add(L.c);
      // the card faces roughly outward, tipped at random
      q.copy(n)
        .add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.3))
        .normalize();
      t1.crossVectors(q, Math.abs(q.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up).normalize();
      t2.crossVectors(q, t1).normalize();
      const roll = r() * Math.PI * 2;
      const a = t1.clone().multiplyScalar(Math.cos(roll)).addScaledVector(t2, Math.sin(roll));
      const b = q.clone().cross(a);
      const h = (L.size * (0.75 + r() * 0.5)) / 2;
      // lighting normal: out of the lobe, lifted a little towards the sky
      soft.copy(n).addScaledVector(up, 0.35).normalize();
      // depth shading: inner and lower cards darker
      const shade = 0.42 + 0.4 * (depth - 0.62) / 0.42 + 0.24 * (n.y * 0.5 + 0.5);
      const cell = Math.floor(r() * 4);
      const u0 = (cell % 2) * 0.5,
        v0 = Math.floor(cell / 2) * 0.5;
      const flip = r() < 0.5;
      const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ];
      corners.forEach(([sx, sy], j) => {
        const o = k * 4 + j;
        pos[o * 3] = p.x + (a.x * sx + b.x * sy) * h;
        pos[o * 3 + 1] = p.y + (a.y * sx + b.y * sy) * h;
        pos[o * 3 + 2] = p.z + (a.z * sx + b.z * sy) * h;
        nor[o * 3] = soft.x;
        nor[o * 3 + 1] = soft.y;
        nor[o * 3 + 2] = soft.z;
        uv[o * 2] = u0 + ((flip ? -sx : sx) * 0.5 + 0.5) * 0.5;
        uv[o * 2 + 1] = v0 + (sy * 0.5 + 0.5) * 0.5;
        col[o * 3] = col[o * 3 + 1] = col[o * 3 + 2] = shade;
      });
      const o = k * 4;
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  }
  const cardGeo = new THREE.BufferGeometry();
  cardGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  cardGeo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  cardGeo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  cardGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  cardGeo.setIndex(idx);
  cardGeo.computeBoundingSphere();

  const leaves = leafTexture();
  const leafMat = new THREE.MeshStandardMaterial({
    map: leaves,
    vertexColors: true,
    alphaTest: 0.45,
    alphaToCoverage: true,
    side: THREE.DoubleSide,
    roughness: 0.88,
    color: 0xc9d0b8,
  });
  const cards = new THREE.Mesh(cardGeo, leafMat);
  cards.castShadow = cards.receiveShadow = true;
  // shadows follow the leaf shapes, not the card squares
  cards.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leaves, alphaTest: 0.45 });

  // ── cores: one instanced lumpy sphere per lobe, a little inside the cards ──
  const core = lumpySphere();
  const coreMat = new THREE.MeshStandardMaterial({ color: 0x27321c, roughness: 0.95 });
  const cores = new THREE.InstancedMesh(core, coreMat, lobes.length);
  const m4 = new THREE.Matrix4();
  lobes.forEach((L, i) => cores.setMatrixAt(i, m4.compose(L.c, new THREE.Quaternion(), L.r.clone().multiplyScalar(L.core))));
  cores.castShadow = cores.receiveShadow = true;

  // ── bark ──
  const barkGeo = mergeGeos(bark);
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x3a2f26, roughness: 1 });
  const trunks = new THREE.Mesh(barkGeo, barkMat);
  trunks.castShadow = trunks.receiveShadow = true;

  // ── soft contact shadows on the lawn under every shrub and tree ──
  const blob = blobTexture();
  const shadowGeo = mergeGeos(
    shadows.map(({ x, z, w, d, o }) => {
      const g = new THREE.PlaneGeometry(w, d);
      g.rotateX(-Math.PI / 2);
      g.translate(x, 0.016, z);
      const c = new Float32Array(g.attributes.position.count * 3).fill(o);
      g.setAttribute("color", new THREE.BufferAttribute(c, 3));
      return g;
    }),
  );
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: blob, transparent: true, depthWrite: false });
  // the per-blob strength rides in the vertex colour and scales the alpha
  shadowMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 color;\nvarying float vShade;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvShade = color.r;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vShade;")
      .replace("#include <alphamap_fragment>", "#include <alphamap_fragment>\ndiffuseColor.a *= vShade;");
  };
  const contact = new THREE.Mesh(shadowGeo, shadowMat);
  contact.renderOrder = -1;

  return {
    objects: [trunks, cores, cards, contact],
    geos: [cardGeo, core, barkGeo, shadowGeo],
    mats: [leafMat, cards.customDepthMaterial, coreMat, barkMat, shadowMat],
    texs: [leaves, blob],
  };
}

/** Merge non-indexed position/normal/uv(/color) geometries into one (the parts are disposed). */
function mergeGeos(parts: THREE.BufferGeometry[]) {
  const flat = parts.map((g) => {
    const f = g.index ? g.toNonIndexed() : g;
    if (f !== g) g.dispose();
    return f;
  });
  const out = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "uv", "color"]) {
    if (!flat.every((g) => g.attributes[name])) continue;
    const size = flat[0].attributes[name].itemSize;
    const arr = new Float32Array(flat.reduce((t, g) => t + g.attributes[name].count * size, 0));
    let o = 0;
    for (const g of flat) {
      arr.set(g.attributes[name].array as Float32Array, o);
      o += g.attributes[name].count * size;
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  flat.forEach((g) => g.dispose());
  out.computeBoundingSphere();
  return out;
}
