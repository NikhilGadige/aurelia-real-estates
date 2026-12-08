'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Component, useEffect, useMemo, useRef } from 'react';
import { CanvasTexture, Color, MathUtils, Object3D, SRGBColorSpace, Vector3 } from 'three';

const floorHeight = .66;
const towerPositions = [-3.4, 3.4];
const materials = {
  bronze: '#977253',
  frame: '#b89a76',
  stone: '#a79b87',
  glass: '#334a58',
  windows: '#cba272',
  concrete: '#77746d',
  lawn: '#37463b',
  water: '#355e6a',
  bark: '#6c5140',
};

const presets = {
  Day: { sky: '#8c9da4', skyLight: '#c3deeb', sun: '#fff0d5', sunPower: 2.7, fill: 2.1, windows: .02 },
  Sunset: { sky: '#4e5064', skyLight: '#b8bbdf', sun: '#ffd0a1', sunPower: 2.2, fill: 1.55, windows: .55 },
  Night: { sky: '#191e33', skyLight: '#8495da', sun: '#a3bbee', sunPower: .75, fill: .85, windows: 1.5 },
};

const daylightSun = [-7.5, 13.1, -32.5];
const sunsetSun = [-4.75, 7.8, -32.5];
const nightMoon = [-7, 13.4, -32.5];
const moonCraters = [
  [102, 107, 20], [139, 102, 12], [128, 131, 24], [154, 132, 14],
  [113, 154, 10], [146, 158, 16], [100, 133, 9], [129, 92, 6],
];

function skyTexture(moon) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d');
  const radius = moon ? 52 : 49;
  const glowColor = moon ? '158, 184, 255' : '255, 183, 96';
  const glow = context.createRadialGradient(128, 128, radius * .65, 128, 128, 125);
  glow.addColorStop(0, 'rgba(' + glowColor + ', .68)');
  glow.addColorStop(.45, 'rgba(' + glowColor + ', .18)');
  glow.addColorStop(1, 'rgba(' + glowColor + ', 0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, 256, 256);

  const disk = context.createRadialGradient(110, 106, 8, 130, 130, radius + 4);
  disk.addColorStop(0, moon ? '#f7f5ef' : '#fffdf1');
  disk.addColorStop(.75, moon ? '#d5dced' : '#fff3bc');
  disk.addColorStop(1, moon ? '#9da9c7' : '#ffce82');
  context.beginPath();
  context.arc(128, 128, radius, 0, 2 * Math.PI);
  context.fillStyle = disk;
  context.fill();

  if (moon) {
    context.clip();
    for (const [x, y, size] of moonCraters) {
      const crater = context.createRadialGradient(x, y, 0, x, y, size);
      crater.addColorStop(0, '#535f8f80');
      crater.addColorStop(.65, '#535f8f45');
      crater.addColorStop(1, '#535f8f00');
      context.fillStyle = crater;
      context.fillRect(x - size, y - size, 2 * size, 2 * size);
    }
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function SkyBodies({ light }) {
  const invalidate = useThree((state) => state.invalidate);
  const sun = useRef(null);
  const moon = useRef(null);
  const daytime = light === 'Day';
  const night = light === 'Night';
  const sunPosition = useMemo(() => new Vector3(...(daytime ? daylightSun : sunsetSun)), [daytime]);
  const sunTint = useMemo(() => new Color(daytime ? '#fff8df' : '#ffb678'), [daytime]);
  const sunScale = daytime ? 5 : 6.3;
  const initialSun = useRef({ position: sunPosition, tint: sunTint, scale: sunScale, opacity: night ? 0 : 1 });
  const initialMoonOpacity = useRef(night ? 1 : 0);
  const lastFrame = useRef(0);
  const textures = useMemo(() => [skyTexture(false), skyTexture(true)], []);
  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), []);

  useEffect(() => () => textures.forEach((texture) => texture.dispose()), [textures]);
  useEffect(() => {
    lastFrame.current = performance.now();
    invalidate();
  }, [invalidate, light]);

  useFrame(() => {
    if (!sun.current || !moon.current) return;
    const now = performance.now();
    const elapsed = (now - lastFrame.current) / 1000;
    lastFrame.current = now;
    const blend = reducedMotion.matches ? 1 : 1 - Math.exp(-6 * elapsed);
    const sunOpacity = night ? 0 : 1;
    const moonOpacity = 1 - sunOpacity;

    sun.current.position.lerp(sunPosition, blend);
    sun.current.scale.setScalar(MathUtils.lerp(sun.current.scale.x, sunScale, blend));
    sun.current.material.color.lerp(sunTint, blend);
    sun.current.material.opacity = MathUtils.lerp(sun.current.material.opacity, sunOpacity, blend);
    moon.current.material.opacity = MathUtils.lerp(moon.current.material.opacity, moonOpacity, blend);

    if (sun.current.position.distanceToSquared(sunPosition) > .0004 ||
      Math.abs(sun.current.material.opacity - sunOpacity) > .004 ||
      Math.abs(moon.current.material.opacity - moonOpacity) > .004) {
      invalidate();
    } else {
      sun.current.position.copy(sunPosition);
      sun.current.scale.setScalar(sunScale);
      sun.current.material.color.copy(sunTint);
      sun.current.material.opacity = sunOpacity;
      moon.current.material.opacity = moonOpacity;
    }
  });

  return (
    <>
      <sprite ref={sun} position={initialSun.current.position} scale={initialSun.current.scale}>
        <spriteMaterial map={textures[0]} color={initialSun.current.tint} opacity={initialSun.current.opacity}
          transparent depthWrite={false} toneMapped={false} />
      </sprite>
      <sprite ref={moon} position={nightMoon} scale={5.4}>
        <spriteMaterial map={textures[1]} opacity={initialMoonOpacity.current} transparent depthWrite={false} toneMapped={false} />
      </sprite>
    </>
  );
}

function Box({ position, size, color, ...props }) {
  return <mesh position={position} receiveShadow {...props}><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={.68} /></mesh>;
}

function Instances({ boxes, color, geometry = 'box', material }) {
  const mesh = useRef(null);

  useEffect(() => {
    const dummy = new Object3D();
    boxes.forEach(([x, y, z, width, height, depth], index) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(width, height, depth);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [boxes]);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, boxes.length]}>
      {geometry === 'tree' ? <icosahedronGeometry args={[.5, 1]} /> : <boxGeometry />}
      <meshStandardMaterial color={color} roughness={.65} {...material} />
    </instancedMesh>
  );
}

function makeSite() {
  const parts = Object.fromEntries(Object.keys(materials).map((material) => [material, []]));
  const put = (material, ...box) => parts[material].push(box);
  put('concrete', 0, -.3, 0, 26, .5, 17);
  put('lawn', 0, -.01, 0, 25.7, .13, 16.7);
  put('stone', 0, .065, .1, 16.3, .14, 7.9);
  put('stone', 0, .065, 5.1, 10, .13, 3.2);
  put('water', 0, .136, 5.1, 8.9, .035, 2.3);
  put('stone', 0, .06, -5.5, 20, .12, 1.1);
  put('glass', 0, .49, 1.9, 3.4, .75, 1.55);
  put('frame', 0, .91, 1.9, 3.7, .12, 1.75);

  for (const [tower, x] of towerPositions.entries()) {
    const z = tower === 0 ? -.65 : .65;
    put('stone', x, .21, z, 5.15, .36, 5.2);
    for (let index = 0; index < 18; index++) {
      const y = index * floorHeight + .68;
      put('glass', x, y, z, 3.78, .55, 3.6);
      put('stone', x, y - .3, z, 4.45, .11, 4.2);
      for (const side of [-1, 1]) {
        put('frame', x, y - .1, z + side * 2.04, 4.24, .035, .045);
        put('frame', x + side * 2.1, y - .1, z, .045, .035, 4.04);
        for (let pane = -2; pane <= 2; pane++) {
          const offset = pane * .7;
          put('bronze', x + offset, y, z + side * 1.81, .045, .56, .075);
          put('bronze', x + side * 1.9, y, z + offset, .075, .56, .045);
          if ((index * 7 + pane * 3 + side + tower) % 5 === 0) {
            put('windows', x + offset + .25, y - .05, z + side * 1.829, .28, .24, .016);
            put('windows', x + side * 1.925, y - .05, z + offset + .25, .016, .24, .28);
          }
        }
      }
    }
    for (const side of [-1, 1]) {
      for (const fin of [-1.84, 1.84]) {
        put('bronze', x + fin, 6.38, z + side * 1.81, .17, 12.2, .19);
        put('bronze', x + side * 1.94, 6.38, z + fin * .9, .19, 12.2, .17);
      }
    }
    put('bronze', x, 12.33, z, 3.95, .62, 3.8);
    put('frame', x, 12.65, z, 4.6, .16, 4.35);
    for (let fin = -8; fin <= 8; fin++) {
      put('frame', x + fin * .21, 12.35, z - 1.93, .04, .52, .06);
      put('frame', x + fin * .21, 12.35, z + 1.93, .04, .52, .06);
    }
  }

  const trees = [];
  for (let index = 0; index < 32; index++) {
    const side = index < 16 ? -1 : 1;
    const row = index % 16;
    const x = (row - 7.5) * 1.53;
    const z = side * (6.42 + Math.sin(index * 2.27) * .68);
    const size = .8 + .44 * ((index * 17 % 11) / 10);
    put('bark', x, .45, z, .085, .9, .085);
    trees.push([x, .87 * size + .35, z, size, size * 1.3, size]);
  }

  return { parts, trees };
}

const site = makeSite();

function Building({ level, tower, onFloor, light }) {
  const marker = useRef(null);
  const invalidate = useThree((state) => state.invalidate);
  const reduceMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const markerY = (level - 1) * floorHeight + .63;
  const markerX = towerPositions[tower];
  const markerZ = tower === 0 ? -.65 : .65;
  const initialMarker = useRef([markerX, markerY, markerZ]);
  useEffect(() => { invalidate(); }, [invalidate, markerX, markerY, markerZ]);

  useFrame((_, delta) => {
    const currentY = marker.current.position.y;
    const animate = !reduceMotion && Math.abs(currentY - markerY) > .01;
    const nextY = animate ? MathUtils.damp(currentY, markerY, 12, delta) : markerY;
    marker.current.position.set(markerX, nextY, markerZ);
    if (animate) invalidate();
  });

  return (
    <>
      {Object.entries(site.parts).map(([name, boxes]) => (
        <Instances key={name} boxes={boxes} color={materials[name]}
          material={name === 'windows' ? { emissive: '#f7a260', emissiveIntensity: presets[light].windows } : undefined} />
      ))}
      <Instances boxes={site.trees} color="#48604a" geometry="tree" />
      {towerPositions.map((x, index) => (
        <group key={x} position={[x, 0, index === 0 ? -.65 : .65]}>
          {Array.from({ length: 18 }, (_, floor) => (
            <mesh key={floor} position={[0, floor * floorHeight + .63, 0]} onClick={(event) => {
              event.stopPropagation();
              if (event.delta < 5) onFloor(floor + 1, index);
            }}>
              <boxGeometry args={[4.5, floorHeight, 4.25]} />
              <meshBasicMaterial visible={false} />
            </mesh>
          ))}
        </group>
      ))}
      <group ref={marker} position={initialMarker.current}>
        <mesh>
          <boxGeometry args={[4.48, .52, 4.23]} />
          <meshBasicMaterial color="#ffd092" transparent opacity={.42} depthWrite={false} />
        </mesh>
        <mesh position={[0, -.26, 0]}>
          <boxGeometry args={[4.52, .09, 4.27]} />
          <meshBasicMaterial color="#ffe1a3" />
        </mesh>
      </group>
    </>
  );
}

function Plant({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, .22, 0]}><cylinderGeometry args={[.26, .19, .44, 12]} /><meshStandardMaterial color="#8b7057" /></mesh>
      {[-1, 0, 1].map((side) => (
        <mesh key={side} position={[side * .2, .9 - Math.abs(side) * .12, 0]} rotation={[.2, .3, -side * .55]}>
          <sphereGeometry args={[.3, 10, 8]} /><meshStandardMaterial color="#4e654d" />
        </mesh>
      ))}
    </group>
  );
}

function Interior({ bedroom }) {
  return (
    <>
      <Box position={[0, -.1, 0]} size={[10, .2, 8]} color="#ac8b72" />
      {Array.from({ length: 25 }, (_, i) => <Box key={i} position={[-4.8 + i * .4, .001, i % 2 ? -.2 : .15]} size={[.012, .006, 7.85]} color="#99785e" />)}
      <Box position={[0, 3.65, 0]} size={[10, .14, 8]} color="#ede4d7" />
      <Box position={[-5, 1.8, 0]} size={[.15, 3.6, 8]} color="#c9b6a1" />
      <Box position={[5, 1.8, 0]} size={[.15, 3.6, 8]} color="#e4dace" />
      <Box position={[0, 1.8, 4]} size={[10, 3.6, .14]} color="#e6ddd0" />
      <Box position={[0, .3, -4]} size={[10, .6, .15]} color="#cdbca9" />
      <Box position={[0, 3.31, -4]} size={[10, .59, .15]} color="#cdbca9" />
      {[-4.9, -2.43, 0, 2.43, 4.9].map((x) => <Box key={x} position={[x, 1.86, -4]} size={[.09, 2.65, .18]} color="#63564d" />)}
      {Array.from({ length: 24 }, (_, i) => {
        const height = .7 + ((i * 23) % 9) * .19;
        return <Box key={i} position={[(i - 12) * 1.4, -1 + height / 2, -10 - i % 3]} size={[.8, height, 1.1]} color={i % 2 ? '#8eaaa9' : '#a5b4ad'} />;
      })}
      <Box position={[0, .014, .1]} size={[5.5, .028, 3.8]} color={bedroom ? '#d9cbbc' : '#c4b5a0'} />
      <Plant position={[-4.2, 0, -3.18]} />
      <Plant position={[4.25, 0, 2.95]} />
      {bedroom ? <>
        <Box position={[0, .3, .15]} size={[2.95, .6, 3.18]} color="#9a7d63" castShadow />
        <Box position={[0, .65, .15]} size={[2.88, .25, 3.07]} color="#ede2ce" />
        <Box position={[0, .77, .6]} size={[2.9, .11, 2.13]} color="#a99886" />
        <Box position={[0, .86, -1.38]} size={[3.14, 1.64, .22]} color="#a48c73" castShadow />
        {[-.73, .73].map((x) => <Box key={x} position={[x, .87, -.95]} size={[1.23, .22, .56]} color="#f8eddd" />)}
        {[-2.05, 2.05].map((x) => (
          <group key={x} position={[x, 0, -1.15]}>
            <Box position={[0, .31, 0]} size={[.75, .62, .67]} color="#8d725a" />
            <mesh position={[0, .93, 0]}><cylinderGeometry args={[.14, .22, .38, 12]} /><meshStandardMaterial color="#f2d6a4" emissive="#e6ad64" emissiveIntensity={.3} /></mesh>
          </group>
        ))}
        <Box position={[4.57, 1.42, -.45]} size={[.78, 2.83, 3.3]} color="#a88a6c" />
        <Box position={[4.13, 1.42, -.45]} size={[.07, 2.72, .035]} color="#725b47" />
      </> : <>
        <Box position={[-2.05, .29, -.82]} size={[3.62, .55, 1.15]} color="#a99682" castShadow />
        <Box position={[-2.05, .64, -1.33]} size={[3.62, .8, .27]} color="#c7b6a1" />
        {[-3.25, -2.05, -.85].map((x) => <Box key={x} position={[x, .58, -.74]} size={[1.13, .25, .87]} color="#d5c4b0" />)}
        <Box position={[-3.7, .49, -.73]} size={[.31, .53, 1.12]} color="#bca791" />
        <Box position={[-.4, .49, -.73]} size={[.31, .53, 1.12]} color="#bca791" />
        <Box position={[-1.87, .33, .86]} size={[1.89, .15, .82]} color="#775a46" />
        <Box position={[-1.87, .13, .86]} size={[1.43, .3, .58]} color="#9b7d60" />
        <Box position={[3.21, .48, -1.4]} size={[1.54, .96, 2.55]} color="#9d8268" castShadow />
        <Box position={[3.21, .98, -1.4]} size={[1.75, .13, 2.73]} color="#e1d6c5" />
        <Box position={[4.47, .5, .75]} size={[.83, .97, 4.01]} color="#9b826f" />
        <Box position={[4.43, 1.02, .75]} size={[.94, .11, 4.08]} color="#dfd5c6" />
        <Box position={[4.55, 2.37, .9]} size={[.62, .68, 3.7]} color="#bca58d" />
        {[-2.13, -.72].map((z) => (
          <group key={z} position={[3.21, 0, z]}>
            <Box position={[0, 3.07, 0]} size={[.025, 1.15, .025]} color="#6e5847" />
            <mesh position={[0, 2.49, 0]}><cylinderGeometry args={[.12, .29, .28, 16]} /><meshStandardMaterial color="#b69065" /></mesh>
          </group>
        ))}
      </>}
    </>
  );
}

function LookAround({ room }) {
  const { camera, gl, invalidate } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;
    let pointer;
    const bedroom = room === 'Bedroom';
    let yaw = bedroom ? -.26 : .12;
    let pitch = 0;
    const update = () => {
      camera.rotation.set(pitch, yaw, 0, 'YXZ');
      invalidate();
    };
    const down = (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(event.pointerId);
    };
    const move = (event) => {
      if (pointer?.id !== event.pointerId) return;
      yaw += (event.clientX - pointer.x) * .005;
      pitch = MathUtils.clamp(pitch + (event.clientY - pointer.y) * .005, -1.45, 1.45);
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      update();
    };
    const stop = () => { pointer = undefined; };
    const key = (event) => {
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'ArrowLeft') yaw += .12;
      if (event.key === 'ArrowRight') yaw -= .12;
      if (event.key === 'ArrowUp') pitch = Math.min(1.45, pitch + .12);
      if (event.key === 'ArrowDown') pitch = Math.max(-1.45, pitch - .12);
      update();
    };

    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', '360-degree room view. Use arrow keys to look around.');
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('lostpointercapture', stop);
    canvas.addEventListener('keydown', key);
    camera.position.set(bedroom ? -1.2 : .48, 1.62, bedroom ? 3.15 : 3.2);
    update();

    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('lostpointercapture', stop);
      canvas.removeEventListener('keydown', key);
    };
  }, [camera, gl, invalidate, room]);

  return null;
}

function ExteriorCamera() {
  const controls = useRef(null);
  const { camera, size } = useThree();
  const compact = size.width <= 630;
  useEffect(() => {
    camera.position.set(...(compact ? [13, 13.1, 24] : [16, 14.7, 25]));
    controls.current.target.set(compact ? 0 : -.85, compact ? 6.65 : 5.95, 0);
    controls.current.update();
  }, [camera, compact]);

  return <OrbitControls ref={controls} enablePan={false} minDistance={14} maxDistance={49} maxPolarAngle={Math.PI / 2.04} enableDamping />;
}

function Lighting({ preset }) {
  const { scene, invalidate } = useThree();
  const background = useRef(new Color(preset.sky));
  const target = useMemo(() => new Color(preset.sky), [preset.sky]);
  const ambient = useRef(null);
  const sun = useRef(null);
  const sunColor = useMemo(() => new Color(preset.sun), [preset.sun]);
  const fillColor = useMemo(() => new Color(preset.skyLight), [preset.skyLight]);

  useEffect(() => { scene.background = background.current; }, [scene]);
  useEffect(() => { invalidate(); }, [invalidate, preset]);

  useFrame((_, delta) => {
    const blend = 1 - Math.exp(-5 * delta);
    background.current.lerp(target, blend);
    sun.current.color.lerp(sunColor, blend);
    ambient.current.color.lerp(fillColor, blend);
    ambient.current.intensity = MathUtils.lerp(ambient.current.intensity, preset.fill, blend);
    sun.current.intensity = MathUtils.lerp(sun.current.intensity, preset.sunPower, blend);
    if (Math.abs(sun.current.intensity - preset.sunPower) > .004) invalidate();
  });

  return <><hemisphereLight ref={ambient} groundColor="#8b6951" /><directionalLight ref={sun} position={[-8, 14, 8]} /></>;
}

function SceneUnavailable() {
  return <p className="scene-message" role="status">The 3D view requires WebGL.</p>;
}

class SceneBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    return this.state.failed ? <SceneUnavailable /> : this.props.children;
  }
}

export default function Scene({ tour, level, tower, light, room, onFloor }) {
  return (
    <SceneBoundary>
      <Canvas fallback={<SceneUnavailable />} dpr={[1, 1.5]} camera={{ fov: tour ? 64 : 38 }} frameloop="demand" shadows={tour}>
        {tour ? <>
          <color attach="background" args={['#a7bac4']} />
          <hemisphereLight args={['#fff4e5', '#af8671', 2]} />
          <directionalLight color="#fff0d9" position={[-3, 5, -5]} intensity={1.9} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-.0005} />
          <Interior bedroom={room === 'Bedroom'} />
          <LookAround room={room} />
        </> : <>
          <Lighting preset={presets[light]} />
          <SkyBodies light={light} />
          <Building {...{ level, tower, light, onFloor }} />
          <ExteriorCamera />
        </>}
      </Canvas>
    </SceneBoundary>
  );
}
