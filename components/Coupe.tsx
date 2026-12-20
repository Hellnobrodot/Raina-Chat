import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
export default function Coupe() {
  const mount = useRef<HTMLDivElement>(null);
  const [angle, turn] = useState([50, 16]),
    [paint, color] = useState("#0076ff"),
    [status, note] = useState("Loading 3D…");
  const origin = useRef<number[]>([]),
    draw = useRef(() => {}),
    pose = useRef({ angle, paint });
  useEffect(() => {
    pose.current = { angle, paint };
    draw.current();
  }, [angle, paint]);
  useEffect(() => {
    const el = mount.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      note("3D requires WebGL");
      return;
    }
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(26, 2, 0.1, 80);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    const pm = new T.PMREMGenerator(renderer),
      room = new RoomEnvironment(),
      env = pm.fromScene(room);
    scene.environment = env.texture;
    const loader = new DRACOLoader().setDecoderPath("/draco/");
    let active = true;
    const body = new T.MeshPhysicalMaterial({
      metalness: 0.62,
      roughness: 0.21,
      clearcoat: 1,
    });
    const dispose = (root: T.Object3D) =>
      root.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.geometry.dispose();
          [m.material].flat().forEach((a) => a.dispose());
        }
      });
    draw.current = () => {
      const {
        angle: [a, b],
        paint,
      } = pose.current;
      body.color.set(paint);
      camera.position.setFromSphericalCoords(
        6.5,
        ((90 - b) * Math.PI) / 180,
        ((180 - a) * Math.PI) / 180,
      );
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    const obs = new ResizeObserver(() => {
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
      draw.current();
    });
    obs.observe(el);
    new GLTFLoader().setDRACOLoader(loader).load(
      "/scenes/coupe.glb",
      ({ scene: car }) => {
        if (!active) {
          dispose(car);
          return;
        }
        const shell = car.getObjectByName("body") as T.Mesh;
        if (shell) shell.material = body;
        const glass = car.getObjectByName("glass") as T.Mesh;
        if (glass)
          glass.material = new T.MeshStandardMaterial({
            color: 0x0c192c,
            metalness: 0.55,
            roughness: 0.16,
          });
        car.position.sub(
          new T.Box3().setFromObject(car).getCenter(new T.Vector3()),
        );
        scene.add(car);
        draw.current();
        note("");
      },
      undefined,
      () => note("3D unavailable"),
    );
    return () => {
      active = false;
      obs.disconnect();
      loader.dispose();
      dispose(scene);
      room.dispose();
      env.dispose();
      pm.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);
  function move(a: number, b: number) {
    turn([((a % 360) + 360) % 360, Math.min(84, Math.max(1, b))]);
  }
  return (
    <section className="garage" data-swipe>
      <div
        ref={mount}
        className="orbit"
        role="slider"
        aria-label="Vehicle rotation"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(angle[0])}
        aria-valuetext={angle.map(Math.round).join("° by ") + "°"}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key.startsWith("Arrow")) {
            e.preventDefault();
            move(
              angle[0] +
                (e.key === "ArrowLeft" ? -8 : e.key === "ArrowRight" ? 8 : 0),
              angle[1] +
                (e.key === "ArrowUp" ? 6 : e.key === "ArrowDown" ? -6 : 0),
            );
          }
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          origin.current = [e.clientX, e.clientY, ...angle];
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            let [x, y, a, b] = origin.current;
            move(a + (e.clientX - x) * 0.65, b + (y - e.clientY) * 0.5);
          }
        }}
      />
      <small>{status || "Drag to rotate & tilt"}</small>
      <div>
        {["#0076ff", "#fa4205", "#8b37ff", "#0ab990"].map((c, i) => (
          <button
            key={c}
            aria-label={["Blue", "Orange", "Violet", "Turquoise"][i]}
            aria-pressed={paint === c}
            onClick={() => color(c)}
          >
            <i style={{ background: c }} />
          </button>
        ))}
      </div>
      <a href="/scenes/credits.txt" target="_blank" rel="noreferrer">
        458 Italia · vicent091036
      </a>
    </section>
  );
}
