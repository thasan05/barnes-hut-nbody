import { describe, it, expect } from 'vitest';
import { Body } from '../src/core/Body';
import { Vector2D } from '../src/core/Vector2D';
import { PRESETS } from '../src/engine/Presets';
import { Simulation } from '../src/engine/Simulation';
import { evaluateForcesDirect, evaluateForcesBarnesHut } from '../src/core/Integrator';

function start(presetId: string): Simulation {
  const preset = PRESETS[presetId];
  const sim = new Simulation();
  sim.config.dt = preset.recommendedDt;
  sim.config.theta = preset.recommendedTheta;
  sim.config.G = preset.recommendedG;
  sim.config.epsilon = preset.recommendedEpsilon;
  sim.loadBodies(preset.create());
  return sim;
}

describe('Presets', () => {
  it('figure-eight returns to its start after one period, within a minute at 60 FPS', () => {
    const sim = start('figureEight');
    const initial = sim.bodies.map((b) => b.pos.clone());
    const period = (6.32591398 * 180) / Math.sqrt(100 / 180);
    const steps = Math.round(period / sim.config.dt);

    expect(steps).toBeLessThan(3600);
    for (let i = 0; i < steps; i++) sim.step();
    sim.bodies.forEach((b, i) => expect(b.pos.dist(initial[i])).toBeLessThan(1));
  });

  it('Plummer cluster starts in virial equilibrium', () => {
    const { kineticEnergy, potentialEnergy } = start('plummerSphere').latestMetrics!;
    expect((2 * kineticEnergy) / Math.abs(potentialEnergy)).toBeCloseTo(1, 6);
  });

  it('galaxy cores pass each other without a jump in total energy', () => {
    const sim = start('galaxyCollision');
    // The cores carry almost all of the mass and set the timestep limit
    sim.loadBodies(sim.bodies.filter((b) => b.mass > 100));
    let closest = Infinity;
    for (let i = 0; i < 2000; i++) {
      sim.step();
      closest = Math.min(closest, sim.bodies[0].pos.dist(sim.bodies[1].pos));
    }
    expect(closest).toBeLessThan(50);
    expect(Math.abs(sim.latestMetrics!.relativeEnergyDrift)).toBeLessThan(0.02);
  });
});

describe('Energy drift', () => {
  it('restarts from the new total when a body is added', () => {
    const sim = start('trojanAsteroids');
    sim.step();
    sim.addBody(new Body({ pos: new Vector2D(60, 0), vel: new Vector2D(0, 2), mass: 2 }));
    sim.step();
    expect(Math.abs(sim.latestMetrics!.relativeEnergyDrift)).toBeLessThan(1e-3);
  });
});

describe('Large opening angles', () => {
  it('never lets a body attract itself', () => {
    // Body 2 sits in the far corner of a root cell whose centre of mass is near the origin
    const bodies = [
      new Body({ id: 1, pos: new Vector2D(0, 0), mass: 50 }),
      new Body({ id: 2, pos: new Vector2D(100, 100), mass: 25 })
    ];
    const direct = bodies.map(() => new Vector2D());
    const tree = bodies.map(() => new Vector2D());
    evaluateForcesDirect(bodies, 1, 0, 1, direct);
    evaluateForcesBarnesHut(bodies, 1, 1.4, 1, tree);
    expect(tree[1].x).toBeCloseTo(direct[1].x, 12);
    expect(tree[1].y).toBeCloseTo(direct[1].y, 12);
  });
});
