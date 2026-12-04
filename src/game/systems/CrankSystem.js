const MAX_CRANK_SPEED = 2.8;

export class CrankSystem {
  update(deltaTime, direction, state) {
    const targetSpeed = direction * MAX_CRANK_SPEED;
    const response = Math.min(deltaTime * 8, 1);
    state.crankSpeed += (targetSpeed - state.crankSpeed) * response;
    state.crankAngle += state.crankSpeed * deltaTime;
  }
}
