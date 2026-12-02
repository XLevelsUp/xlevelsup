'use client';

// The Growth Line's 3D parts: platform + conveyor, the six service stations, and the product that moves through them.
import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { COLORS, LINE_END, LINE_START, STATIONS, drag, line, openPopup, spinProduct, stationX } from './config';

type V3 = [number, number, number];

/* -- Shared look ----------------------------------------------------------- */

export function useStudioMaterials() {
  return useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ color: '#1b1c27', metalness: 0.6, roughness: 0.32 }),
      bodyLight: new THREE.MeshStandardMaterial({ color: '#2e3140', metalness: 0.7, roughness: 0.28 }),
      chrome: new THREE.MeshStandardMaterial({ color: '#e9ebf3', metalness: 1, roughness: 0.12 }),
      deck: new THREE.MeshStandardMaterial({ color: '#0f0f17', metalness: 0.4, roughness: 0.42 }),
      belt: new THREE.MeshStandardMaterial({ color: '#191a25', metalness: 0.3, roughness: 0.6 }),
      cyan: new THREE.MeshBasicMaterial({ color: new THREE.Color(COLORS.cyan).multiplyScalar(1.8), toneMapped: false }),
      violet: new THREE.MeshBasicMaterial({ color: new THREE.Color(COLORS.violet).multiplyScalar(1.8), toneMapped: false }),
      white: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(1.2), toneMapped: false }),
      screen: new THREE.MeshBasicMaterial({ color: '#16122e', toneMapped: false }),
    }),
    [],
  );
}
export type Mats = ReturnType<typeof useStudioMaterials>;

const Box = ({ args, position, rotation, material }: { args: V3; position?: V3; rotation?: V3; material: THREE.Material }) => (
  <mesh position={position} rotation={rotation} material={material}>
    <boxGeometry args={args} />
  </mesh>
);

/** A glowing material whose brightness a station can drive (own instance, so stations don't affect each other). */
function useGlow(color: string) {
  return useMemo(() => new THREE.MeshBasicMaterial({ color, toneMapped: false }), [color]);
}
const setGlow = (mesh: THREE.Mesh | null, color: THREE.Color, k: number) => (mesh?.material as THREE.MeshBasicMaterial | undefined)?.color.copy(color).multiplyScalar(k);

/* -- Platform + conveyor --------------------------------------------------- */

const DASHES = 30;

export function Platform({ m, reduced }: { m: Mats; reduced: boolean }) {
  const dashes = useRef<THREE.InstancedMesh>(null);
  const length = LINE_END - LINE_START + 1.2;
  const tmp = useMemo(() => new THREE.Object3D(), []);

  // Flow chevrons slide along the belt so the direction of travel is obvious.
  useFrame(({ clock }) => {
    const im = dashes.current;
    if (!im) return;
    const off = reduced ? 0 : (clock.elapsedTime * 1.2) % (length / DASHES);
    for (let i = 0; i < DASHES; i++) {
      tmp.position.set(LINE_START - 0.6 + off + (i * length) / DASHES, 0.095, 0);
      tmp.updateMatrix();
      im.setMatrixAt(i, tmp.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  });

  const rail = (z: number, material: THREE.Material) => <Box args={[length, 0.03, 0.04]} position={[(LINE_START + LINE_END) / 2, 0.11, z]} material={material} />;

  return (
    <group>
      <RoundedBox args={[length + 2.4, 0.5, 6.4]} radius={0.22} smoothness={4} position={[(LINE_START + LINE_END) / 2, -0.25, -0.4]} material={m.deck} receiveShadow />
      <Box args={[length, 0.16, 1.1]} position={[(LINE_START + LINE_END) / 2, 0.02, 0]} material={m.belt} />
      {rail(0.56, m.cyan)}
      {rail(-0.56, m.violet)}
      <instancedMesh ref={dashes} args={[undefined, undefined, DASHES]} frustumCulled={false}>
        <boxGeometry args={[0.18, 0.01, 0.5]} />
        <meshBasicMaterial color='#3a3d55' />
      </instancedMesh>
    </group>
  );
}

/* -- 01 Brand: a press gantry stamps the X onto the product ----------------- */

function BrandPress({ i, m }: { i: number; m: Mats }) {
  const head = useRef<THREE.Group>(null);
  const stamp = useRef<THREE.Mesh>(null);
  const glow = useGlow(COLORS.cyan);
  const cyan = useMemo(() => new THREE.Color(COLORS.cyan), []);
  useFrame(() => {
    const a = line.activity[i];
    if (head.current) head.current.position.y = 1.95 - a * 0.42; // stamps down onto the product
    setGlow(stamp.current, cyan, 0.6 + a * 2.2);
  });
  return (
    <group position={[stationX(i), 0, 0]}>
      {[-0.82, 0.82].map((z) => <Box key={z} args={[0.2, 2.3, 0.2]} position={[0, 1.15, z]} material={m.bodyLight} />)}
      <Box args={[0.34, 0.26, 1.9]} position={[0, 2.3, 0]} material={m.body} />
      <group ref={head}>
        <Box args={[0.1, 0.5, 0.1]} position={[0, 0.3, 0]} material={m.chrome} />
        <Box args={[0.74, 0.22, 0.74]} material={m.bodyLight} />
        {/* The X on the stamp face */}
        <mesh ref={stamp} position={[0, -0.12, 0]} material={glow}>
          <boxGeometry args={[0.07, 0.02, 0.62]} />
        </mesh>
        <Box args={[0.07, 0.02, 0.62]} position={[0, -0.12, 0]} rotation={[0, Math.PI / 2, 0]} material={glow} />
      </group>
      {/* Floating brand mark on top of the gantry */}
      <group position={[0, 2.85, 0]} rotation={[0, 0, 0]}>
        <Box args={[0.09, 0.5, 0.09]} rotation={[0, 0, 0.6]} material={m.cyan} />
        <Box args={[0.05, 0.5, 0.05]} rotation={[0, 0, -0.6]} material={m.chrome} />
      </group>
    </group>
  );
}

/* -- 02 Websites: a big browser screen projects a layout onto the product ---- */

function WebScreen({ i, m }: { i: number; m: Mats }) {
  const beam = useRef<THREE.Mesh>(null);
  const hero = useRef<THREE.Mesh>(null);
  const glow = useGlow(COLORS.violet);
  const violet = useMemo(() => new THREE.Color(COLORS.violet), []);
  useFrame(() => {
    const a = line.activity[i];
    setGlow(hero.current, violet, 0.8 + a * 1.4);
    const bm = beam.current?.material as THREE.MeshBasicMaterial | undefined;
    if (bm) bm.opacity = 0.05 + a * 0.22;
  });
  return (
    <group position={[stationX(i), 0, -1.55]}>
      <Box args={[0.12, 0.9, 0.12]} position={[0, 0.45, 0]} material={m.bodyLight} />
      <group position={[0, 1.75, 0]} rotation={[-0.12, 0, 0]}>
        <RoundedBox args={[2.5, 1.65, 0.1]} radius={0.06} smoothness={4} material={m.body} />
        <Box args={[2.36, 1.5, 0.02]} position={[0, -0.02, 0.055]} material={m.screen} />
        <Box args={[2.36, 0.16, 0.03]} position={[0, 0.67, 0.06]} material={m.bodyLight} />
        {[-1.05, -0.92, -0.79].map((x) => <Box key={x} args={[0.06, 0.06, 0.03]} position={[x, 0.67, 0.08]} material={m.white} />)}
        <mesh ref={hero} position={[-0.55, 0.05, 0.07]} material={glow}>
          <boxGeometry args={[0.95, 0.75, 0.02]} />
        </mesh>
        {[0.3, 0.15, 0].map((y, k) => <Box key={y} args={[k ? 0.8 : 0.95, 0.07, 0.02]} position={[0.55, y, 0.07]} material={k ? m.white : m.chrome} />)}
        <Box args={[0.5, 0.16, 0.02]} position={[0.42, -0.4, 0.07]} material={m.cyan} />
      </group>
      {/* Light beam from the screen down onto the product */}
      <mesh ref={beam} position={[0, 0.9, 0.85]} rotation={[0.95, 0, 0]}>
        <planeGeometry args={[1.4, 1.9]} />
        <meshBasicMaterial color={COLORS.violet} transparent opacity={0.05} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
}

/* -- 03 AI Automation: a robot arm reaches over and works on the product ----- */

function RobotArm({ i, m }: { i: number; m: Mats }) {
  const turret = useRef<THREE.Group>(null);
  const shoulder = useRef<THREE.Group>(null);
  const elbow = useRef<THREE.Group>(null);
  const tip = useRef<THREE.Mesh>(null);
  const violet = useMemo(() => new THREE.Color(COLORS.violet), []);
  const tipMat = useGlow(COLORS.violet);
  useFrame(({ clock }) => {
    const a = line.activity[i];
    const t = clock.elapsedTime;
    if (turret.current) turret.current.rotation.y = Math.sin(t * 0.6) * 0.25 * (1 - a);
    if (shoulder.current) shoulder.current.rotation.x = THREE.MathUtils.lerp(-0.15, 0.78, a) + Math.sin(t * 1.1) * 0.04;
    if (elbow.current) elbow.current.rotation.x = THREE.MathUtils.lerp(0.5, 1.15, a);
    setGlow(tip.current, violet, 0.8 + a * 2.6 + Math.sin(t * 8) * 0.3 * a);
  });
  return (
    <group position={[stationX(i), 0, -1.55]}>
      <mesh material={m.body} position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.5, 0.56, 0.28, 32]} />
      </mesh>
      <Box args={[0.32, 0.08, 0.02]} position={[0, 0.16, 0.55]} material={m.violet} />
      <group ref={turret} position={[0, 0.28, 0]}>
        <mesh material={m.bodyLight} position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.3, 0.34, 0.3, 24]} />
        </mesh>
        <group ref={shoulder} position={[0, 0.38, 0]}>
          <mesh material={m.chrome} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.16, 0.16, 0.44, 20]} />
          </mesh>
          <RoundedBox args={[0.26, 1.35, 0.26]} radius={0.08} smoothness={3} position={[0, 0.68, 0]} material={m.bodyLight} />
          <group ref={elbow} position={[0, 1.35, 0]}>
            <mesh material={m.chrome} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.13, 0.13, 0.36, 20]} />
            </mesh>
            <RoundedBox args={[0.2, 1.0, 0.2]} radius={0.06} smoothness={3} position={[0, 0.5, 0]} material={m.body} />
            <group position={[0, 1.02, 0]}>
              <Box args={[0.3, 0.08, 0.14]} material={m.chrome} />
              <Box args={[0.05, 0.18, 0.1]} position={[-0.11, 0.12, 0]} material={m.chrome} />
              <Box args={[0.05, 0.18, 0.1]} position={[0.11, 0.12, 0]} material={m.chrome} />
              <mesh ref={tip} position={[0, 0.12, 0]} material={tipMat}>
                <sphereGeometry args={[0.07, 16, 16]} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

/* -- 04 Marketing: a megaphone broadcasts signal waves --------------------- */

function Megaphone({ i, m, reduced }: { i: number; m: Mats; reduced: boolean }) {
  const waves = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const a = line.activity[i];
    const t = reduced ? 0.5 : clock.elapsedTime * (0.6 + a * 0.9);
    waves.current.forEach((w, k) => {
      if (!w) return;
      const p = (t + k / 3) % 1;
      w.position.y = p * 1.4;
      w.scale.setScalar(0.5 + p * 1.6);
      (w.material as THREE.MeshBasicMaterial).opacity = (1 - p) * (0.25 + a * 0.6);
    });
  });
  return (
    <group position={[stationX(i), 0, -1.45]}>
      <mesh material={m.bodyLight} position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.07, 0.1, 1.1, 16]} />
      </mesh>
      <group position={[0, 1.25, 0]} rotation={[0.5, 0, 0]}>
        <mesh material={m.chrome} position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.55, 0.16, 0.8, 32, 1, true]} />
        </mesh>
        <mesh material={m.body} position={[0, -0.25, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.3, 20]} />
        </mesh>
        {/* Broadcast waves leaving the mouth */}
        <group position={[0, 0.65, 0]}>
          {[0, 1, 2].map((k) => (
            <mesh key={k} ref={(el) => { waves.current[k] = el; }} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.55, 0.018, 8, 64]} />
              <meshBasicMaterial color={k % 2 ? COLORS.violet : COLORS.cyan} transparent opacity={0} depthWrite={false} toneMapped={false} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

/* -- 05 Growth: bars rise as finished products arrive ---------------------- */

const BARS = [0.55, 0.85, 1.2, 1.7];

function GrowthChart({ i, m }: { i: number; m: Mats }) {
  const bars = useRef<(THREE.Group | null)[]>([]);
  const charge = useRef(0);
  useFrame((_, dt) => {
    const a = line.activity[i];
    charge.current = THREE.MathUtils.damp(charge.current, a > 0.05 ? 1 : 0.55, 1.5, Math.min(dt, 0.05));
    bars.current.forEach((b, k) => {
      if (b) b.scale.y = Math.max(0.05, charge.current * (0.75 + 0.25 * Math.sin(k + charge.current * 2)));
    });
  });
  return (
    <group position={[stationX(i), 0, -1.45]}>
      {BARS.map((h, k) => (
        <group key={k} position={[-0.6 + k * 0.4, 0, 0]} ref={(el) => { bars.current[k] = el; }}>
          <Box args={[0.28, h, 0.5]} position={[0, h / 2, 0]} material={m.bodyLight} />
          <Box args={[0.28, 0.04, 0.5]} position={[0, h + 0.02, 0]} material={k % 2 ? m.violet : m.cyan} />
        </group>
      ))}
      {/* Rising arrow */}
      <group position={[0.05, 2.25, 0.3]} rotation={[0, 0, 0.55]}>
        <Box args={[1.5, 0.07, 0.07]} material={m.violet} />
        <mesh position={[0.8, 0, 0]} rotation={[0, 0, -Math.PI / 2]} material={m.violet}>
          <coneGeometry args={[0.13, 0.26, 4]} />
        </mesh>
      </group>
    </group>
  );
}

/** Click target for a station: opens its pop-up animation (ignored if the pointer was dragging). */
function Clickable({ i, children }: { i: number; children: ReactNode }) {
  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        if (!drag.moved) openPopup(i);
      }}
      onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = ''; }}
    >
      {children}
    </group>
  );
}

export function Stations({ m, reduced }: { m: Mats; reduced: boolean }) {
  return (
    <group>
      <Clickable i={0}><BrandPress i={0} m={m} /></Clickable>
      <Clickable i={1}><WebScreen i={1} m={m} /></Clickable>
      <Clickable i={2}><RobotArm i={2} m={m} /></Clickable>
      <Clickable i={3}><Megaphone i={3} m={m} reduced={reduced} /></Clickable>
      <Clickable i={4}><GrowthChart i={4} m={m} /></Clickable>
    </group>
  );
}

/* -- The product: one object that becomes something new at every station ----
   idea (light bulb) → brand (X badge) → website (browser) → software (code laptop) → AI (robot) → marketing (phone) → growth (rocket) */

const backOut = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const PRODUCT_SCALE = 1.6; // big enough to recognise each form from the wide desktop camera

// Classic bulb silhouette, spun around the Y axis.
const BULB_PROFILE = [
  [0.12, 0.34], [0.13, 0.4], [0.17, 0.5], [0.25, 0.6], [0.3, 0.72], [0.31, 0.84], [0.28, 0.96], [0.2, 1.04], [0.1, 1.08], [0.001, 1.09],
].map(([x, y]) => new THREE.Vector2(x, y));

function IdeaBulb({ m, glow, filament }: { m: Mats; glow: RefObject<THREE.Mesh | null>; filament: THREE.Material }) {
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#fff8e6', transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }), []);
  return (
    <group>
      {/* Glass globe */}
      <mesh material={glass}>
        <latheGeometry args={[BULB_PROFILE, 48]} />
      </mesh>
      {/* Warm inner glow + filament (brightness driven by the Product) */}
      <mesh ref={glow} material={filament} position={[0, 0.78, 0]}>
        <sphereGeometry args={[0.13, 24, 24]} />
      </mesh>
      <mesh material={filament} position={[0, 0.74, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.08, 0.012, 8, 32, Math.PI * 1.6]} />
      </mesh>
      {[-0.05, 0.05].map((x) => <Box key={x} args={[0.012, 0.36, 0.012]} position={[x, 0.55, 0]} material={m.chrome} />)}
      {/* Screw base */}
      {[0.3, 0.25, 0.2, 0.15].map((y) => (
        <mesh key={y} material={m.chrome} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.115, 0.02, 8, 28]} />
        </mesh>
      ))}
      <mesh material={m.chrome} position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.115, 0.11, 0.18, 24]} />
      </mesh>
      <mesh material={m.body} position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.06, 0.1, 0.1, 16]} />
      </mesh>
    </group>
  );
}

function BrandBadge({ m }: { m: Mats }) {
  return (
    <group position={[0, 0.55, 0]}>
      <mesh material={m.body} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.1, 48]} />
      </mesh>
      <mesh material={m.chrome}>
        <torusGeometry args={[0.42, 0.03, 12, 64]} />
      </mesh>
      <Box args={[0.09, 0.5, 0.02]} position={[0, 0, 0.06]} rotation={[0, 0, 0.6]} material={m.cyan} />
      <Box args={[0.05, 0.5, 0.02]} position={[0, 0, 0.06]} rotation={[0, 0, -0.6]} material={m.white} />
      <Box args={[0.24, 0.12, 0.26]} position={[0, -0.47, 0]} material={m.bodyLight} />
    </group>
  );
}

/** Draws a screen into a canvas texture once (crisp text, no font downloads). */
function useScreenTexture(draw: (c: CanvasRenderingContext2D, w: number, h: number, font: string) => void) {
  const texture = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = 640;
    cv.height = 420;
    const c = cv.getContext('2d')!;
    const font = getComputedStyle(document.body).getPropertyValue('--font-space-grotesk').trim() || 'sans-serif';
    draw(c, cv.width, cv.height, font);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, [draw]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

const roundRect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
};

/** A small live website: address bar with the domain, nav, headline and a call to action. */
const drawWebsite = (c: CanvasRenderingContext2D, w: number, h: number, font: string) => {
  c.fillStyle = '#100d26';
  c.fillRect(0, 0, w, h);
  // Browser chrome + address bar with the domain
  c.fillStyle = '#1c1838';
  c.fillRect(0, 0, w, 74);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(28 + i * 26, 37, 8, 0, Math.PI * 2);
    c.fill();
  });
  c.fillStyle = '#2b2650';
  roundRect(c, 120, 14, 490, 46, 23);
  c.fill();
  // Padlock
  c.strokeStyle = '#28c840';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(149, 33, 6, Math.PI, 0);
  c.stroke();
  c.fillStyle = '#28c840';
  c.fillRect(141, 33, 16, 13);
  c.fillStyle = '#ffffff';
  c.font = '700 30px ' + font;
  c.fillText('yourbrand.com', 172, 48);
  // Nav
  c.fillStyle = '#22D3EE';
  c.font = '800 28px ' + font;
  c.fillText('X', 30, 120);
  c.fillStyle = 'rgba(255,255,255,0.55)';
  c.font = '500 18px ' + font;
  c.fillText('Shop     About     Contact', 330, 116);
  // Hero
  c.fillStyle = '#ffffff';
  c.font = '800 52px ' + font;
  c.fillText('Your Brand', 30, 200);
  c.fillStyle = 'rgba(255,255,255,0.6)';
  c.font = '500 20px ' + font;
  c.fillText('Fast, beautiful and built to sell.', 30, 240);
  const g = c.createLinearGradient(30, 0, 220, 0);
  g.addColorStop(0, '#22D3EE');
  g.addColorStop(1, '#A855F7');
  c.fillStyle = g;
  roundRect(c, 30, 272, 190, 58, 29);
  c.fill();
  c.fillStyle = '#ffffff';
  c.font = '700 22px ' + font;
  c.fillText('Shop now  >', 58, 309);
  // Product image block
  const img = c.createLinearGradient(410, 150, 610, 390);
  img.addColorStop(0, '#6d5cff');
  img.addColorStop(1, '#A855F7');
  c.fillStyle = img;
  roundRect(c, 410, 150, 200, 230, 18);
  c.fill();
};

function BrowserWindow({ m }: { m: Mats }) {
  const screen = useScreenTexture(drawWebsite);
  return (
    <group position={[0, 0.7, 0]} scale={1.25}>
      <RoundedBox args={[1.08, 0.74, 0.05]} radius={0.03} smoothness={3} material={m.body} />
      <mesh position={[0, 0, 0.027]}>
        <planeGeometry args={[1.02, 0.67]} />
        <meshBasicMaterial map={screen} toneMapped={false} />
      </mesh>
      <Box args={[0.08, 0.22, 0.08]} position={[0, -0.47, 0]} material={m.chrome} />
      <Box args={[0.36, 0.04, 0.24]} position={[0, -0.58, 0]} material={m.bodyLight} />
    </group>
  );
}

function Robot({ m, eyes }: { m: Mats; eyes: RefObject<THREE.Group | null> }) {
  return (
    <group position={[0, 0.5, 0]}>
      <mesh material={m.chrome} position={[0, -0.36, 0]}>
        <cylinderGeometry args={[0.1, 0.14, 0.16, 20]} />
      </mesh>
      <RoundedBox args={[0.66, 0.52, 0.52]} radius={0.12} smoothness={4} material={m.bodyLight} />
      <RoundedBox args={[0.5, 0.2, 0.04]} radius={0.06} smoothness={3} position={[0, 0.02, 0.26]} material={m.body} />
      <group ref={eyes} position={[0, 0.02, 0.29]}>
        {[-0.11, 0.11].map((x) => (
          <mesh key={x} material={m.cyan} position={[x, 0, 0]}>
            <sphereGeometry args={[0.05, 16, 16]} />
          </mesh>
        ))}
      </group>
      {[-0.35, 0.35].map((x) => (
        <mesh key={x} material={m.chrome} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 0.06, 20]} />
        </mesh>
      ))}
      <mesh material={m.chrome} position={[0, 0.34, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.18, 8]} />
      </mesh>
      <mesh material={m.violet} position={[0, 0.45, 0]}>
        <sphereGeometry args={[0.05, 16, 16]} />
      </mesh>
    </group>
  );
}

function Phone({ m, hearts, pink }: { m: Mats; hearts: RefObject<(THREE.Mesh | null)[]>; pink: THREE.Material }) {
  return (
    <group position={[0, 0.55, 0]}>
      <RoundedBox args={[0.46, 0.9, 0.05]} radius={0.07} smoothness={4} material={m.body} />
      <Box args={[0.4, 0.82, 0.01]} position={[0, 0, 0.028]} material={m.screen} />
      <Box args={[0.34, 0.3, 0.012]} position={[0, 0.14, 0.034]} material={m.violet} />
      <mesh material={pink} position={[-0.12, -0.08, 0.036]}>
        <sphereGeometry args={[0.03, 12, 12]} />
      </mesh>
      {[-0.08, -0.16, -0.24].map((y, i) => <Box key={y} args={[0.3 - i * 0.06, 0.03, 0.012]} position={[0.0, y - 0.04, 0.034]} material={m.white} />)}
      {/* Likes floating up */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(el) => { hearts.current[i] = el; }} material={pink} position={[0.3, 0, 0.1]}>
          <sphereGeometry args={[0.045, 12, 12]} />
        </mesh>
      ))}
    </group>
  );
}

function Rocket({ m, flame }: { m: Mats; flame: RefObject<THREE.Mesh | null> }) {
  return (
    <group position={[0, 0.2, 0]}>
      <mesh material={m.chrome} position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.6, 32]} />
      </mesh>
      <mesh material={m.violet} position={[0, 0.86, 0]}>
        <coneGeometry args={[0.17, 0.3, 32]} />
      </mesh>
      <mesh material={m.cyan} position={[0, 0.52, 0.16]}>
        <sphereGeometry args={[0.06, 16, 16]} />
      </mesh>
      {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((a) => (
        <Box key={a} args={[0.04, 0.24, 0.18]} position={[Math.sin(a) * 0.17, 0.2, Math.cos(a) * 0.17]} rotation={[0, a, 0]} material={m.bodyLight} />
      ))}
      <mesh ref={flame} material={m.cyan} position={[0, 0.02, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.11, 0.3, 16]} />
      </mesh>
    </group>
  );
}

export function Product({ k, m }: { k: number; m: Mats }) {
  const root = useRef<THREE.Group>(null);
  const forms = useRef<(THREE.Group | null)[]>([]); // index = stage + 1
  const eyes = useRef<THREE.Group>(null);
  const flame = useRef<THREE.Mesh>(null);
  const hearts = useRef<(THREE.Mesh | null)[]>([]);
  const bulbGlow = useRef<THREE.Mesh>(null);
  const shown = useRef({ stage: -2, at: 0 });
  const warm = useMemo(() => new THREE.Color('#ffd27a'), []);
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd27a').multiplyScalar(1.6), toneMapped: false }), []);
  const pink = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff5fa2').multiplyScalar(1.5), toneMapped: false }), []);

  useFrame(({ clock }) => {
    const s = line.tokens[k];
    const g = root.current;
    if (!s || !g) return;
    const t = clock.elapsedTime;
    const last = STATIONS.length - 1;

    // Pop the new form in whenever a station finishes its work.
    if (shown.current.stage !== s.stage) shown.current = { stage: s.stage, at: t };
    const pop = backOut(Math.min(1, (t - shown.current.at) / 0.45));
    forms.current.forEach((f, i) => {
      if (!f) return;
      f.visible = i === s.stage + 1;
      if (f.visible) f.scale.setScalar(Math.max(0.001, pop));
    });

    // Growth: the rocket lifts at the last station, then takes off as it leaves the line.
    const takeoff = s.stage >= last && s.at < 0 ? 1 - s.visible : 0;
    const lift = s.at === last ? s.work * 0.35 : s.stage >= last ? 0.35 + takeoff * 3.2 : 0;
    // Click: a little hop and a full spin.
    const since = line.clock - line.spinAt;
    const spinK = since >= 0 && since < 0.9 ? since / 0.9 : 0;
    const hop = spinK ? Math.sin(Math.PI * spinK) * 0.35 : 0;
    g.position.set(s.x, 0.1 + lift + hop + Math.sin(t * 2) * 0.02, 0);
    g.scale.setScalar(PRODUCT_SCALE * (s.stage >= last ? 1 : 0.55 + 0.45 * s.visible));
    g.rotation.y = Math.sin(t * 0.8) * 0.3 + (spinK ? (1 - Math.pow(1 - spinK, 3)) * Math.PI * 2 : 0); // gentle turn shows it is a real 3D object

    // The idea lights up during its intro, then glows steadily.
    const bulb = bulbGlow.current?.material as THREE.MeshBasicMaterial | undefined;
    const glowK = s.stage === -1 && s.at < 0 && s.work > 0 ? s.work : 1;
    bulb?.color.copy(warm).multiplyScalar(0.3 + glowK * (1.6 + Math.sin(t * 6) * 0.1));

    if (eyes.current) eyes.current.scale.y = Math.sin(t * 3) > 0.96 ? 0.15 : 1; // robot blinks
    if (flame.current) flame.current.scale.set(1, 0.8 + Math.sin(t * 30) * 0.2 + takeoff * 1.5, 1);
    hearts.current.forEach((h, i) => {
      if (!h) return;
      const u = (t * 0.7 + i / 3) % 1;
      h.position.set(0.32 + Math.sin(u * 6 + i) * 0.06, -0.1 + u * 0.9, 0.1);
      h.scale.setScalar(1 - u * 0.6);
    });
  });

  const slot = (i: number) => (el: THREE.Group | null) => { forms.current[i] = el; };
  return (
    <group
      ref={root}
      onClick={(e) => {
        e.stopPropagation();
        if (!drag.moved) spinProduct();
      }}
      onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = ''; }}
    >
      {/* Small key light that travels with the product so each form reads clearly */}
      <pointLight position={[0, 1.6, 1.1]} intensity={6} distance={4} decay={2} color='#ffffff' />
      <group ref={slot(0)}><IdeaBulb m={m} glow={bulbGlow} filament={glow} /></group>
      <group ref={slot(1)}><BrandBadge m={m} /></group>
      <group ref={slot(2)}><BrowserWindow m={m} /></group>
      <group ref={slot(3)}><Robot m={m} eyes={eyes} /></group>
      <group ref={slot(4)}><Phone m={m} hearts={hearts} pink={pink} /></group>
      <group ref={slot(5)}><Rocket m={m} flame={flame} /></group>
    </group>
  );
}
