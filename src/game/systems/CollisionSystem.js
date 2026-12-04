const SCREW_ORIGIN = { x: 700, y: 360 };
const SCREW_AXIS_ANGLE = -0.35;
const SCREW_MIN_Y = -72;
const SCREW_MAX_Y = 72;
const SCREW_RADIUS = 16;
const SCREW_PHASE_PER_PIXEL = 0.11;
const BLADE_THICKNESS = 2;
const GRAVITY = 360;
const BASIN = { left: 684, right: 803, top: 381, bottom: 435 };
const CISTERN = { left: 662, right: 773, top: 278, bottom: 322, height: 44 };
const PIPES = [
  [{ x: 597, y: 304 }, { x: 597, y: 337 }],
  [{ x: 597, y: 337 }, { x: 682, y: 337 }],
  [{ x: 682, y: 337 }, { x: 682, y: 300 }]
];

export class CollisionSystem {
  update(_deltaTime, state) {
    for (let i = state.waterParcels.length - 1; i >= 0; i--) {
      const parcel = state.waterParcels[i];
      this.resolveScrewBlade(parcel, state);
      this.resolveBasinWalls(parcel);
      this.resolvePipeWalls(parcel, state);
      this.resolveCisternWalls(parcel);

      if (this.transferToCistern(parcel, state)) {
        state.upperWaterLevel = Math.min(1, state.upperWaterLevel + parcel.volume);
        parcel.liftingState = 'delivered';
        state.waterParcels.splice(i, 1);
      }
    }
  }

  resolveScrewBlade(parcel, state) {
    const local = this.toScrewLocal(parcel.position);
    if (local.y < SCREW_MIN_Y - parcel.radius || local.y > SCREW_MAX_Y + parcel.radius) {
      if (parcel.supportedBy === 'screw-blade') parcel.supportedBy = null;
      return;
    }

    const phase = state.screwAngle + (local.y - SCREW_MIN_Y) * SCREW_PHASE_PER_PIXEL;
    const bladeX = Math.sin(phase) * SCREW_RADIUS;
    const slope = Math.cos(phase) * SCREW_RADIUS * SCREW_PHASE_PER_PIXEL;
    const normalLength = Math.hypot(1, slope);
    const normalX = 1 / normalLength;
    const normalY = -slope / normalLength;
    const signedDistance = (local.x - bladeX) * normalX;
    const powered = state.screwPumpActive
      && state.screwAngularVelocity > 1.25
      && parcel.liftingState === 'lifting';
    const contactRange = parcel.radius + (powered ? 11 : BLADE_THICKNESS / 2);

    if (Math.abs(signedDistance) > contactRange) {
      if (parcel.supportedBy === 'screw-blade') parcel.supportedBy = null;
      if (parcel.liftingState === 'supported') parcel.liftingState = 'falling';
      return;
    }

    const side = Math.sign(signedDistance) || 1;
    const offset = parcel.radius + BLADE_THICKNESS / 2;
    const contactPoint = {
      x: bladeX + normalX * side * offset,
      y: local.y + normalY * side * offset
    };
    const surfaceSpeed = powered
      ? Math.cos(phase) * SCREW_RADIUS * SCREW_PHASE_PER_PIXEL * state.screwAngularVelocity
      : 0;
    this.resolveScrewNormalVelocity(parcel, normalX * side, normalY * side, surfaceSpeed, powered);
    parcel.position = this.fromScrewLocal(contactPoint);
    parcel.supportedBy = 'screw-blade';
    parcel.liftingState = powered ? 'lifting' : 'supported';
  }

  resolveScrewNormalVelocity(parcel, normalX, normalY, surfaceSpeed, powered) {
    const cos = Math.cos(SCREW_AXIS_ANGLE);
    const sin = Math.sin(SCREW_AXIS_ANGLE);
    const localVelocity = {
      x: cos * parcel.velocity.x + sin * parcel.velocity.y,
      y: -sin * parcel.velocity.x + cos * parcel.velocity.y
    };
    const surfaceNormalSpeed = powered ? surfaceSpeed * normalX : 0;
    const parcelNormalSpeed = localVelocity.x * normalX + localVelocity.y * normalY;
    if (parcelNormalSpeed < surfaceNormalSpeed) {
      const correction = surfaceNormalSpeed - parcelNormalSpeed;
      localVelocity.x += correction * normalX;
      localVelocity.y += correction * normalY;
    }
    parcel.velocity.x = cos * localVelocity.x - sin * localVelocity.y;
    parcel.velocity.y = sin * localVelocity.x + cos * localVelocity.y;
  }

  resolveBasinWalls(parcel) {
    const radius = parcel.radius;
    const previousX = parcel.previousPosition?.x ?? parcel.position.x;
    const previousY = parcel.previousPosition?.y ?? parcel.position.y;
    let collided = false;
    if (previousY <= BASIN.bottom && parcel.position.y + radius > BASIN.bottom) {
      parcel.position.y = BASIN.bottom - radius;
      if (parcel.velocity.y > 0) parcel.velocity.y = -parcel.velocity.y * 0.08;
      if (Math.abs(parcel.velocity.y) < 12) parcel.velocity.y = 0;
      collided = true;
    }
    if (parcel.position.y + radius > BASIN.top && parcel.position.y - radius < BASIN.bottom) {
      if (previousX >= BASIN.left && parcel.position.x - radius < BASIN.left) {
        parcel.position.x = BASIN.left + radius;
        if (parcel.velocity.x < 0) parcel.velocity.x = -parcel.velocity.x * 0.08;
        collided = true;
      } else if (previousX <= BASIN.right && parcel.position.x + radius > BASIN.right) {
        parcel.position.x = BASIN.right - radius;
        if (parcel.velocity.x > 0) parcel.velocity.x = -parcel.velocity.x * 0.08;
        collided = true;
      }
    }
    if (collided && parcel.liftingState !== 'lifting') {
      parcel.supportedBy = 'basin';
      parcel.liftingState = 'supported';
    }
  }

  resolvePipeWalls(parcel, state) {
    const atScrewInlet = parcel.supportedBy === 'screw-blade'
      && parcel.position.x >= 668 && parcel.position.x <= 704
      && parcel.position.y >= 292 && parcel.position.y <= 344;
    if (atScrewInlet) return;

    for (const [start, end] of PIPES) {
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const lengthSquared = dx * dx + dy * dy;
      const projection = Math.max(0, Math.min(1,
        ((parcel.position.x - start.x) * dx + (parcel.position.y - start.y) * dy) / lengthSquared
      ));
      const closestX = start.x + projection * dx;
      const closestY = start.y + projection * dy;
      let normalX = parcel.position.x - closestX;
      let normalY = parcel.position.y - closestY;
      let distance = Math.hypot(normalX, normalY);
      const collisionRadius = parcel.radius + 5;
      if (distance >= collisionRadius) continue;

      if (distance === 0) {
        const length = Math.sqrt(lengthSquared);
        normalX = -dy / length;
        normalY = dx / length;
      } else {
        normalX /= distance;
        normalY /= distance;
      }
      parcel.position.x = closestX + normalX * collisionRadius;
      parcel.position.y = closestY + normalY * collisionRadius;
      const normalVelocity = parcel.velocity.x * normalX + parcel.velocity.y * normalY;
      if (normalVelocity < 0) {
        parcel.velocity.x -= normalVelocity * 1.08 * normalX;
        parcel.velocity.y -= normalVelocity * 1.08 * normalY;
      }
      parcel.supportedBy = 'pipe';
      if (parcel.liftingState !== 'lifting') parcel.liftingState = 'supported';
    }
  }

  resolveCisternWalls(parcel) {
    const radius = parcel.radius;
    const previousX = parcel.previousPosition?.x ?? parcel.position.x;
    const previousY = parcel.previousPosition?.y ?? parcel.position.y;
    const inlet = parcel.supportedBy === 'screw-blade'
      && parcel.liftingState === 'lifting'
      && parcel.position.x >= 666 && parcel.position.x <= 710
      && parcel.position.y >= CISTERN.bottom - radius;

    const crossesBottom = (previousY >= CISTERN.bottom && parcel.position.y < CISTERN.bottom)
      || (previousY <= CISTERN.bottom && parcel.position.y > CISTERN.bottom);
    const overlapsTankHorizontally = parcel.position.x + radius > CISTERN.left
      && parcel.position.x - radius < CISTERN.right;
    if (crossesBottom && overlapsTankHorizontally && !inlet) {
      if (previousY < CISTERN.bottom) {
        parcel.position.y = CISTERN.bottom - radius;
        if (parcel.velocity.y > 0) parcel.velocity.y = -parcel.velocity.y * 0.08;
      } else {
        parcel.position.y = CISTERN.bottom + radius;
        if (parcel.velocity.y < 0) parcel.velocity.y = -parcel.velocity.y * 0.08;
      }
      parcel.supportedBy = 'cistern';
      if (parcel.liftingState !== 'lifting') parcel.liftingState = 'supported';
    }
    const overlapsTankVertically = parcel.position.y + radius > CISTERN.top
      && parcel.position.y - radius < CISTERN.bottom;
    if (overlapsTankVertically) {
      if (previousX >= CISTERN.left && parcel.position.x - radius < CISTERN.left) {
        parcel.position.x = CISTERN.left + radius;
        if (parcel.velocity.x < 0) parcel.velocity.x = -parcel.velocity.x * 0.08;
        parcel.supportedBy = 'cistern';
      } else if (previousX < CISTERN.left && parcel.position.x + radius > CISTERN.left) {
        parcel.position.x = CISTERN.left - radius;
        if (parcel.velocity.x > 0) parcel.velocity.x = -parcel.velocity.x * 0.08;
        parcel.supportedBy = 'cistern';
      } else if (previousX <= CISTERN.right && parcel.position.x + radius > CISTERN.right) {
        parcel.position.x = CISTERN.right - radius;
        if (parcel.velocity.x > 0) parcel.velocity.x = -parcel.velocity.x * 0.08;
        parcel.supportedBy = 'cistern';
      } else if (previousX > CISTERN.right && parcel.position.x - radius < CISTERN.right) {
        parcel.position.x = CISTERN.right + radius;
        if (parcel.velocity.x < 0) parcel.velocity.x = -parcel.velocity.x * 0.08;
        parcel.supportedBy = 'cistern';
      }
    }
    const crossesTop = previousY + radius > CISTERN.top
      && parcel.position.y - radius < CISTERN.top;
    if (crossesTop && overlapsTankHorizontally) {
      if (previousY > CISTERN.top) {
        parcel.position.y = CISTERN.top + radius;
        if (parcel.velocity.y < 0) parcel.velocity.y = -parcel.velocity.y * 0.08;
      } else {
        parcel.position.y = CISTERN.top - radius;
        if (parcel.velocity.y > 0) parcel.velocity.y = -parcel.velocity.y * 0.08;
      }
      parcel.supportedBy = 'cistern';
    }
  }

  transferToCistern(parcel, state) {
    const waterSurface = CISTERN.bottom - 4
      - (CISTERN.height - 25) * state.upperWaterLevel;
    const insideTank = parcel.position.x >= CISTERN.left + parcel.radius
      && parcel.position.x <= CISTERN.right - parcel.radius;
    const enteredWater = parcel.position.y <= waterSurface + parcel.radius
      && parcel.position.y >= CISTERN.top + parcel.radius
      && parcel.previousPosition
      && parcel.previousPosition.y > waterSurface + parcel.radius
      && parcel.velocity.y < 0;
    return insideTank && enteredWater && state.upperWaterLevel + parcel.volume <= 1;
  }

  toScrewLocal(position) {
    const dx = position.x - SCREW_ORIGIN.x;
    const dy = position.y - SCREW_ORIGIN.y;
    const cos = Math.cos(SCREW_AXIS_ANGLE);
    const sin = Math.sin(SCREW_AXIS_ANGLE);
    return { x: cos * dx + sin * dy, y: -sin * dx + cos * dy };
  }

  fromScrewLocal(position) {
    const cos = Math.cos(SCREW_AXIS_ANGLE);
    const sin = Math.sin(SCREW_AXIS_ANGLE);
    return {
      x: SCREW_ORIGIN.x + cos * position.x - sin * position.y,
      y: SCREW_ORIGIN.y + sin * position.x + cos * position.y
    };
  }
}
