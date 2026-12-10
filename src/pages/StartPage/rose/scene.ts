import {
    type BufferGeometry, ACESFilmicToneMapping, CylinderGeometry, DirectionalLight, DynamicDrawUsage, Euler, Group,
    HemisphereLight, InstancedMesh, MathUtils, Matrix4, MeshPhysicalMaterial, OrthographicCamera,
    Quaternion, Ray, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, Color,
} from './three.mjs';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildRose } from './model';

export interface RoseControls {
    spread: boolean;
    playing: boolean;
    reducedMotion: boolean;
}

function brickGeometry(studs: number) {
    const body = new RoundedBoxGeometry(1, 1, 1, 2, 0.11);
    const pieces: BufferGeometry[] = [body];
    for (let index = 0; index < studs; index++) {
        const cylinder = new CylinderGeometry(0.96, 1, 1, 20);
        const stud = cylinder.toNonIndexed();
        cylinder.dispose();
        stud.scale(studs === 2 ? 0.163 : 0.275, 0.31, 0.29);
        stud.translate((index - (studs - 1) / 2) * 0.47, 0.64, 0);
        pieces.push(stud);
    }
    const merged = mergeGeometries(pieces);
    pieces.forEach((piece) => piece.dispose());
    return merged;
}

export function mountRose(host: HTMLElement, controls: RoseControls, onReady: (ready: boolean) => void) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!context) return;

    const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new OrthographicCamera();
    camera.position.set(4, 3.25, 10);
    camera.near = 0.1;
    camera.far = 32;
    camera.lookAt(0, -0.03, 0);
    const rose = new Group();
    rose.rotation.order = 'YXZ';
    rose.rotation.set(0.23, 0.15, -0.14);
    scene.add(rose);

    scene.add(new HemisphereLight('#ffd8ec', '#70354f', 2.0));
    for (const [color, intensity, x, y, z] of [
        ['#ffeddf', 3.2, -3, 6, 5],
        ['#ff80a7', 2.8, 4, 4, -4],
        ['#b9bbff', 1.1, 5, -2, 3],
    ] as const) {
        const light = new DirectionalLight(color, intensity);
        light.position.set(x, y, z);
        scene.add(light);
    }

    const material = new MeshPhysicalMaterial({ roughness: 0.31, metalness: 0.05, clearcoat: 0.65, clearcoatRoughness: 0.24 });
    const bricks = buildRose();
    const transform = new Matrix4();
    const rotation = new Quaternion();
    const spin = new Quaternion();
    const position = new Vector3();
    const spinAngles = new Euler();
    const batches = [1, 2].map((studCount) => {
        const parts = bricks.filter(({ studs }) => studs === studCount).map((brick) => ({
            ...brick, amount: 0, direction: brick.drift.clone(),
        }));
        const geometry = brickGeometry(studCount);
        const mesh = new InstancedMesh(geometry, material, parts.length);
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        mesh.frustumCulled = false;
        parts.forEach(({ color }, index) => mesh.setColorAt(index, new Color(color)));
        rose.add(mesh);
        return { mesh, parts };
    });

    const raycaster = new Raycaster();
    const ray = new Ray();
    const inverse = new Matrix4();
    const pointer = new Vector2();
    const hit = new Vector3();
    const away = new Vector3();
    let pointerActive = false;
    let touchUntil = 0;
    let selected = false;
    let hasDrawn = false;
    let contextAvailable = true;
    let frame = 0;
    let previous = 0;
    let turn = 0.15;
    let viewportWidth = 0;
    let viewportHeight = 0;

    function resize() {
        const { clientWidth, clientHeight } = host;
        if (!clientWidth || !clientHeight) return;
        viewportWidth = clientWidth;
        viewportHeight = clientHeight;
        const aspect = clientWidth / clientHeight;
        const height = Math.max(6.2, 5.05 / aspect);
        camera.top = height / 2;
        camera.bottom = -height / 2;
        camera.left = -height * aspect / 2;
        camera.right = height * aspect / 2;
        camera.updateProjectionMatrix();
        renderer.setSize(clientWidth, clientHeight);
        requestFrame();
    }

    function setPointer(event: PointerEvent) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    }

    function move(event: PointerEvent) {
        if (event.pointerType === 'touch') return;
        setPointer(event);
        pointerActive = true;
        requestFrame();
    }

    function tap(event: PointerEvent) {
        if (event.button !== 0) return;
        setPointer(event);
        touchUntil = performance.now() + 1180;
        requestFrame();
    }

    function leave() {
        pointerActive = false;
        requestFrame();
    }

    function findPoint() {
        raycaster.setFromCamera(pointer, camera);
        inverse.copy(rose.matrixWorld).invert();
        ray.copy(raycaster.ray).applyMatrix4(inverse);
        let closestDepth = Infinity;
        let closestScore = Infinity;
        for (const brick of bricks) {
            const distance = ray.distanceSqToPoint(brick.position);
            const radius = Math.max(0.25, brick.size.x * 0.53);
            if (distance > radius * radius) continue;
            const depth = ray.direction.dot(away.copy(brick.position).sub(ray.origin));
            const score = distance / (radius * radius);
            if (depth < closestDepth - 0.32 || (depth < closestDepth + 0.32 && score < closestScore)) {
                closestDepth = depth;
                closestScore = score;
                hit.copy(brick.position);
            }
        }
        return closestDepth < Infinity;
    }

    function requestFrame() {
        if (contextAvailable && !frame) frame = requestAnimationFrame(draw);
    }

    function draw(time: number) {
        frame = 0;
        if (!viewportWidth || !viewportHeight) return;

        const step = Math.min((time - (previous || time)) / 1000, 0.042);
        previous = time;
        const animate = !controls.reducedMotion || controls.playing;
        const interactive = animate && (pointerActive || time < touchUntil);
        const rotating = controls.playing;
        if (rotating) turn += step * (selected ? 0.075 : 0.44);
        rose.rotation.y = turn;
        rose.position.y = 0.04;
        rose.updateMatrixWorld(true);
        selected = interactive && findPoint();

        let settling = false;
        for (const { mesh, parts } of batches) {
            parts.forEach((part, index) => {
                const distance = selected ? part.position.distanceTo(hit) : Infinity;
                const local = 1 - MathUtils.smoothstep(distance, 0.03, 1.18);
                const target = controls.spread ? 1.34 : local * 1.16;
                part.amount = animate ? MathUtils.damp(part.amount, target, target > part.amount ? 11 : 6, step) : target;
                settling ||= Math.abs(part.amount - target) > 0.002;

                if (controls.spread) {
                    part.direction.lerp(part.drift, animate ? 1 - Math.exp(-12 * step) : 1).normalize();
                } else if (local > 0) {
                    away.copy(part.position).sub(hit).addScaledVector(part.drift, 0.74).normalize();
                    part.direction.lerp(away, part.amount < 0.02 ? 1 : 1 - Math.exp(-16 * step)).normalize();
                }
                position.copy(part.position).addScaledVector(part.direction, part.amount * (0.77 + index % 4 * 0.11));
                spinAngles.set(part.drift.z * part.amount, part.drift.x * part.amount, part.drift.y * part.amount);
                rotation.copy(part.rotation).multiply(spin.setFromEuler(spinAngles));
                mesh.setMatrixAt(index, transform.compose(position, rotation, part.size));
            });
            mesh.instanceMatrix.needsUpdate = true;
        }

        if (host.dataset.hovering !== String(selected)) host.dataset.hovering = String(selected);
        renderer.render(scene, camera);
        if (!hasDrawn) {
            hasDrawn = true;
            onReady(true);
        }
        if (rotating || settling || time < touchUntil) requestFrame();
    }

    function contextLost(event: Event) {
        event.preventDefault();
        contextAvailable = false;
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        onReady(false);
    }

    function contextRestored() {
        contextAvailable = true;
        hasDrawn = false;
        resize();
    }

    renderer.domElement.addEventListener('pointermove', move);
    renderer.domElement.addEventListener('pointerup', tap);
    renderer.domElement.addEventListener('pointerleave', leave);
    renderer.domElement.addEventListener('webglcontextlost', contextLost);
    renderer.domElement.addEventListener('webglcontextrestored', contextRestored);
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    return {
        refresh: requestFrame,
        dispose() {
            observer.disconnect();
            cancelAnimationFrame(frame);
            renderer.domElement.removeEventListener('pointermove', move);
            renderer.domElement.removeEventListener('pointerup', tap);
            renderer.domElement.removeEventListener('pointerleave', leave);
            renderer.domElement.removeEventListener('webglcontextlost', contextLost);
            renderer.domElement.removeEventListener('webglcontextrestored', contextRestored);
            batches.forEach(({ mesh }) => {
                mesh.geometry.dispose();
                mesh.dispose();
            });
            material.dispose();
            renderer.dispose();
            renderer.domElement.remove();
        },
    };
}
