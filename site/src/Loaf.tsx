import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { templates } from './config';

const DEPTH = 0.5;
const GAP = 0.82;
const MAX_TILT = THREE.MathUtils.degToRad(8);

/** Outline of a tin loaf slice: straight sides, a waist and a domed top. */
function sliceShape() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.98, -1.2);
  shape.lineTo(0.98, -1.2);
  shape.quadraticCurveTo(1.14, -1.2, 1.14, -1.04);
  shape.lineTo(1.12, 0.22);
  shape.bezierCurveTo(1.5, 0.4, 1.52, 0.98, 1.1, 1.18);
  shape.bezierCurveTo(0.7, 1.42, -0.62, 1.46, -1.08, 1.2);
  shape.bezierCurveTo(-1.5, 0.98, -1.48, 0.4, -1.12, 0.22);
  shape.lineTo(-1.14, -1.04);
  shape.quadraticCurveTo(-1.14, -1.2, -0.98, -1.2);
  return shape;
}

/** Draws the open crumb. A fixed seed keeps it the same on every visit. */
function crumbTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const draw = canvas.getContext('2d')!;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  draw.fillStyle = '#b4b4b4';
  draw.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 9000; i++) {
    const shade = 130 + random() * 100;
    draw.fillStyle = `rgba(${shade},${shade},${shade},.35)`;
    draw.fillRect(random() * 1024, random() * 1024, 2 + random() * 5, 2 + random() * 5);
  }
  for (let i = 0; i < 620; i++) {
    const big = random() > 0.93;
    const radius = big ? 16 + random() * 26 : 2 + random() * 9;
    const [x, y, turn, squash] = [random() * 1024, random() * 1024, random() * Math.PI, 0.45 + random() * 0.4];
    for (const [fill, scale] of [['#e2e2e2', 1.18], [big ? '#141414' : '#3a3a3a', 1]] as const) {
      draw.fillStyle = fill;
      draw.beginPath();
      draw.ellipse(x, y, radius * scale, radius * squash * scale, turn, 0, 7);
      draw.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(0.34, 0.34);
  texture.offset.set(0.5, 0.5);
  texture.anisotropy = 8;
  return texture;
}

type Props = { active: string | null; onActive: (slug: string | null) => void; onOpen: (slug: string) => void };
type SliceProps = {
  index: number;
  active: boolean;
  geometry: THREE.BufferGeometry;
  edge: THREE.TubeGeometry;
  crumb: THREE.Texture;
  onActive: (active: boolean) => void;
  onOpen: () => void;
};

function Slice({ index, active, geometry, edge, crumb, onActive, onOpen }: SliceProps) {
  const group = useRef<THREE.Group>(null!);
  const glow = useRef<THREE.MeshBasicMaterial>(null!);
  const crust = useRef<THREE.MeshStandardMaterial>(null!);

  useFrame((_, delta) => {
    const step = (from: number, to: number) => THREE.MathUtils.damp(from, to, 14, delta);
    group.current.position.y = step(group.current.position.y, active ? 0.42 : 0);
    glow.current.opacity = step(glow.current.opacity, active ? 1 : 0);
    crust.current.emissiveIntensity = step(crust.current.emissiveIntensity, active ? 0.16 : 0);
  });

  return (
    <group
      ref={group}
      position={[index * 0.06, 0, (1 - index) * GAP]}
      onPointerOver={(event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        onActive(true);
      }}
      onPointerOut={() => onActive(false)}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        onOpen();
      }}
    >
      <mesh geometry={geometry}>
        <meshStandardMaterial attach="material-0" color="#6b6b6d" map={crumb} bumpMap={crumb} bumpScale={5} roughness={0.82} />
        <meshStandardMaterial ref={crust} attach="material-1" color="#2c2c2f" emissive="#ff7a1a" emissiveIntensity={0} roughness={0.42} metalness={0.25} />
      </mesh>
      <mesh geometry={edge} position-z={DEPTH + 0.06}>
        <meshBasicMaterial ref={glow} color="#ff7a1a" transparent opacity={0} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Scene({ active, onActive, onOpen }: Props) {
  const tilt = useRef<THREE.Group>(null!);
  const pointer = useRef({ x: 0, y: 0 });

  // Follow the pointer across the window and settle back when it leaves.
  useEffect(() => {
    const page = document.documentElement;
    const move = (event: PointerEvent) => {
      pointer.current = { x: (event.clientX / innerWidth) * 2 - 1, y: (event.clientY / innerHeight) * 2 - 1 };
    };
    const leave = () => {
      pointer.current = { x: 0, y: 0 };
    };
    page.addEventListener('pointermove', move);
    page.addEventListener('pointerleave', leave);
    return () => {
      page.removeEventListener('pointermove', move);
      page.removeEventListener('pointerleave', leave);
    };
  }, []);

  const { geometry, edge, crumb } = useMemo(() => {
    const shape = sliceShape();
    const points = shape.getSpacedPoints(120).slice(0, -1).map(({ x, y }) => new THREE.Vector3(x * 1.02, y * 1.02, 0));
    return {
      // Smooth the crust. Extruded sides are faceted by default.
      geometry: toCreasedNormals(
        new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 5, curveSegments: 32 }),
        Math.PI / 4,
      ),
      edge: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 240, 0.014, 8, true),
      crumb: crumbTexture(),
    };
  }, []);

  useFrame(({ clock }, delta) => {
    const { rotation } = tilt.current;
    const sway = Math.sin(clock.elapsedTime * 0.35) * 0.16;
    rotation.y = THREE.MathUtils.damp(rotation.y, 0.62 + sway + pointer.current.x * MAX_TILT, 3, delta);
    rotation.x = THREE.MathUtils.damp(rotation.x, 0.2 + pointer.current.y * MAX_TILT, 3, delta);
  });

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 6, 5]} intensity={2.1} />
      <directionalLight position={[-7, 1, 2]} intensity={1.1} />
      <directionalLight position={[-3, 5, -6]} intensity={2.6} />
      <group ref={tilt} rotation={[0.2, 0.62, 0]}>
        <group position={[0, -0.1, -DEPTH / 2]}>
          {templates.map(({ slug }, index) => (
            <Slice
              key={slug}
              index={index}
              active={active === slug}
              geometry={geometry}
              edge={edge}
              crumb={crumb}
              onActive={(on) => onActive(on ? slug : null)}
              onOpen={() => onOpen(slug)}
            />
          ))}
        </group>
      </group>
    </>
  );
}

export default function Loaf(props: Props) {
  const box = useRef<HTMLDivElement>(null!);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} aria-hidden className="loaf-in size-full">
      <Canvas resize={{ offsetSize: true }} camera={{ position: [0, 0.3, 10.5], fov: 23 }} dpr={[1, 2]} frameloop={visible ? 'always' : 'never'} gl={{ alpha: true }}>
        <Scene {...props} />
      </Canvas>
    </div>
  );
}
