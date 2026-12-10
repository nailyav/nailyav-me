import { Euler, Quaternion, Vector3 } from './three.mjs';

export interface Brick {
    position: Vector3;
    rotation: Quaternion;
    size: Vector3;
    color: string;
    studs: 1 | 2;
    drift: Vector3;
}

const petals = [
    { count: 8, radius: 1.64, height: 1.36, width: 1.21, phase: 0.08, colors: ['#d22457', '#e83e69', '#b81a4d'] },
    { count: 7, radius: 1.30, height: 1.79, width: 0.99, phase: 0.40, colors: ['#f2436e', '#cb2457', '#ef5981'] },
    { count: 6, radius: 0.97, height: 2.04, width: 0.77, phase: 0.16, colors: ['#c5194c', '#ed3964', '#f66b8a'] },
    { count: 5, radius: 0.63, height: 2.24, width: 0.68, phase: 0.56, colors: ['#ec4772', '#db1a4c', '#ff7994'] },
    { count: 3, radius: 0.30, height: 2.39, width: 0.44, phase: 0.28, colors: ['#f65179', '#c21846', '#ed3260'] },
];

const petalSteps = [
    { radius: -0.40, height: -0.53, width: 0.72, slope: 1.15 },
    { radius: -0.17, height: -0.21, width: 1, slope: 0.85 },
    { radius: 0.06, height: 0.02, width: 0.86, slope: 0.40 },
];

export function buildRose() {
    const bricks: Brick[] = [];

    function add(position: Vector3, size: Vector3, rotation: Quaternion, color: string, studs: Brick['studs']) {
        const angle = bricks.length * 2.39996;
        const drift = new Vector3(
            position.x * 0.65 + Math.cos(angle) * 0.58,
            (position.y - 0.7) * 0.32 + Math.sin(angle * 1.4) * 0.42,
            position.z * 0.65 + Math.sin(angle) * 0.58
        ).normalize();
        bricks.push({ position, rotation, size, color, studs, drift });
    }

    petals.forEach((ring, layer) => {
        for (let index = 0; index < ring.count; index++) {
            const angle = ring.phase + index * (2 * Math.PI) / ring.count;
            const radial = new Vector3(Math.sin(angle), 0, Math.cos(angle));
            const tangent = new Vector3(Math.cos(angle), 0, -Math.sin(angle));
            const lean = Math.sin(index * 4.7 + layer) * 0.12;
            for (const [step, shape] of petalSteps.entries()) {
                const position = radial.clone().multiplyScalar(ring.radius + shape.radius * ring.width)
                    .addScaledVector(tangent, (step - 1) * ring.width * 0.09);
                position.y = ring.height + shape.height * ring.width + lean;
                const rotation = new Quaternion().setFromEuler(new Euler(
                    -shape.slope, angle + (step - 1) * 0.11, layer === 0 && step < 2 ? Math.PI + lean : lean * 1.5, 'YXZ'
                ));
                const color = ring.colors[(index + step) % ring.colors.length];
                add(position, new Vector3(ring.width * shape.width, 0.17, 0.45 * Math.max(0.68, ring.width)), rotation, color, layer < 4 ? 2 : 1);
            }
        }
    });

    for (let index = 0; index < 15; index++) {
        const y = -2.21 + index * 0.206;
        add(
            new Vector3(Math.sin(index * 0.28) * 0.20, y, Math.sin(index * 0.18) * -0.13),
            new Vector3(0.29 + (index > 11 ? 0.10 : 0), 0.21, 0.29),
            new Quaternion().setFromEuler(new Euler(0, index * 0.23, Math.cos(index * 0.28) * -0.19)),
            ['#205943', '#34775a', '#28654a'][index % 3], 1
        );
    }

    for (const [leaf, angle] of [0.99, 4.69, 2.4].entries()) {
        const radial = new Vector3(Math.sin(angle), 0, Math.cos(angle));
        const tangent = new Vector3(Math.cos(angle), 0, -Math.sin(angle));
        const base = [-0.94, -1.46, 0.22][leaf];
        for (const [step, width] of [0.34, 0.59, 0.67, 0.50, 0.26].entries()) {
            const length = (leaf === 2 ? 0.21 : 0.29) * (step + 0.51);
            const position = radial.clone().multiplyScalar(length).addScaledVector(tangent, 0.10);
            position.y = base + length * (leaf === 2 ? 0.25 : 0.53);
            const rotation = new Quaternion().setFromEuler(new Euler(-0.48, angle, -0.25, 'YXZ'));
            add(position, new Vector3(width, 0.132, 0.34), rotation, ['#418b63', '#28684a', '#59a47a'][step % 3], step > 0 && step < 4 ? 2 : 1);
        }
    }

    return bricks;
}
