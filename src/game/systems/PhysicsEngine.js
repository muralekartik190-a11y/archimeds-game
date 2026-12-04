export class PhysicsEngine {
  update(deltaTime, state) {
    for (const body of state.bodies) {
      if (body.static) continue;
      body.vy += (body.gravity ?? 0) * deltaTime;
      body.x += body.vx * deltaTime;
      body.y += body.vy * deltaTime;
    }
  }
}
