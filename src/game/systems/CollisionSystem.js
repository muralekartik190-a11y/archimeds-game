const SCREW_ORIGIN = { x: 700, y: 360 };
const SCREW_AXIS_ANGLE = -0.35;
const SCREW_MIN_Y = -72;
const SCREW_MAX_Y = 72;
const SCREW_RADIUS = 16;
const SCREW_PHASE_PER_PIXEL = 0.11;
const BLADE_THICKNESS = 2;
const SCREW_SHAFT_RADIUS = 3.5;
const BASIN = { left: 684, right: 803, top: 381, bottom: 435 };
const CISTERN = { left: 662, right: 773, top: 278, bottom: 322 };
const CISTERN_WALLS = [
  { left: 662, top: 278, width: 4, height: 44 },
  { left: 769, top: 278, width: 4, height: 44 },
  { left: 662, top: 278, width: 111, height: 4 },
  { left: 662, top: 318, width: 4, height: 4 },
  { left: 710, top: 318, width: 63, height: 4 }
];
const LEVEL_THREE_CISTERN_WALLS = [
  { left: 662, top: 278, width: 76, height: 4 },
  { left: 750, top: 278, width: 23, height: 4 },
  { left: 662, top: 278, width: 4, height: 44 },
  { left: 769, top: 278, width: 4, height: 44 },
  { left: 718, top: 282, width: 4, height: 36 },
  { left: 662, top: 318, width: 4, height: 4 },
  { left: 710, top: 318, width: 63, height: 4 }
];
const BASIN_WALLS = [
  [{ x: 684, y: BASIN.top }, { x: 684, y: BASIN.bottom }],
  [{ x: BASIN.left, y: BASIN.bottom }, { x: BASIN.right, y: BASIN.bottom }],
  [{ x: 803, y: BASIN.top }, { x: 803, y: BASIN.bottom }]
];
const PIPE_WALLS = [
  [{ x: 597, y: 304 }, { x: 597, y: 337 }],
  [{ x: 597, y: 337 }, { x: 682, y: 337 }],
  [{ x: 682, y: 337 }, { x: 682, y: 300 }]
];
const COLLISION_RESTITUTION = 0.08;
const EPSILON = 1e-8;

export function circleVsCircle(first, second) {
  const dx = first.x - second.x;
  const dy = first.y - second.y;
  const distance = Math.hypot(dx, dy);
  const penetration = first.radius + second.radius - distance;
  if (penetration <= 0) return null;

  const normal = distance > EPSILON
    ? { x: dx / distance, y: dy / distance }
    : { x: 1, y: 0 };
  return {
    normal,
    penetration,
    point: {
      x: second.x + normal.x * second.radius,
      y: second.y + normal.y * second.radius
    }
  };
}

export function circleVsRectangle(circle, rectangle) {
  const closestX = clamp(circle.x, rectangle.left, rectangle.left + rectangle.width);
  const closestY = clamp(circle.y, rectangle.top, rectangle.top + rectangle.height);
  let dx = circle.x - closestX;
  let dy = circle.y - closestY;
  const distance = Math.hypot(dx, dy);

  if (distance > EPSILON) {
    const penetration = circle.radius - distance;
    if (penetration <= 0) return null;
    return {
      normal: { x: dx / distance, y: dy / distance },
      penetration,
      point: { x: closestX, y: closestY }
    };
  }

  const distances = [
    { distance: circle.x - rectangle.left, normal: { x: -1, y: 0 }, point: { x: rectangle.left, y: circle.y } },
    { distance: rectangle.left + rectangle.width - circle.x, normal: { x: 1, y: 0 }, point: { x: rectangle.left + rectangle.width, y: circle.y } },
    { distance: circle.y - rectangle.top, normal: { x: 0, y: -1 }, point: { x: circle.x, y: rectangle.top } },
    { distance: rectangle.top + rectangle.height - circle.y, normal: { x: 0, y: 1 }, point: { x: circle.x, y: rectangle.top + rectangle.height } }
  ];
  const nearest = distances.reduce((best, item) => item.distance < best.distance ? item : best);
  return {
    normal: nearest.normal,
    penetration: circle.radius + nearest.distance,
    point: nearest.point
  };
}

export function closestPointOnSegment(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared > EPSILON
    ? clamp(((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared, 0, 1)
    : 0;
  return { x: start.x + t * dx, y: start.y + t * dy, t };
}

export function circleVsSegment(circle, start, end) {
  const point = closestPointOnSegment(circle, start, end);
  let dx = circle.x - point.x;
  let dy = circle.y - point.y;
  const distance = Math.hypot(dx, dy);
  const penetration = circle.radius - distance;
  if (penetration <= 0) return null;

  if (distance <= EPSILON) {
    const segmentLength = Math.hypot(end.x - start.x, end.y - start.y) || 1;
    dx = -(end.y - start.y) / segmentLength;
    dy = (end.x - start.x) / segmentLength;
  } else {
    dx /= distance;
    dy /= distance;
  }
  return { normal: { x: dx, y: dy }, penetration, point: { x: point.x, y: point.y } };
}

export class CollisionSystem {
  constructor() {
    this.debugContacts = [];
    this.onParcelDelivered = null;
  }

  beginFrame() {
    this.debugContacts = [];
  }

  update(_deltaTime, state) {
    for (let i = state.waterParcels.length - 1; i >= 0; i--) {
      const parcel = state.waterParcels[i];
      const onSecondaryRoute = (state.levelIndex === 2
        && (parcel.routeState === 'east-cistern' || parcel.routeState === 'dropping'))
        || (state.levelIndex === 3
          && (parcel.routeState === 'relay-stage' || parcel.routeState === 'dropping'))
        || (state.levelIndex === 4
          && ['finale-primary', 'secondary-wait', 'secondary-lifting', 'dropping']
            .includes(parcel.routeState));
      if (!onSecondaryRoute) {
        this.resolveScrewBlade(parcel, state);
        this.resolveScrewShaft(parcel);
      }
      this.resolveMechanicalObstacles(parcel, state);
      this.resolveBasinWalls(parcel, state);
      this.resolvePipeWalls(parcel, onSecondaryRoute);
      if (!onSecondaryRoute) {
        this.resolveCisternWalls(parcel, state);
      }

      if (!state.levelFailed && this.transferToCistern(parcel, state)) {
        state.waterDeliveryEffects.push({ x: parcel.position.x, y: parcel.position.y, time: state.elapsedTime });
        if (state.waterDeliveryEffects.length > 12) state.waterDeliveryEffects.shift();
        this.onParcelDelivered?.(parcel.targetCisternId);
        state.upperWaterLevel = Math.min(1, state.upperWaterLevel + parcel.volume);
        parcel.liftingState = 'delivered';
        if (state.requiredWaterParcels > 0) {
          state.deliveredWaterParcels += 1;
          if (state.levelIndex >= 2 && state.levelIndex <= 4) {
            const cisternIndex = parcel.targetCisternId;
            state.cisternWaterLevels[cisternIndex] = Math.min(
              1,
              state.cisternWaterLevels[cisternIndex] + parcel.volume
            );
            state.deliveredParcelsByCistern[cisternIndex] += 1;
          }
          state.levelComplete = state.deliveredWaterParcels >= state.requiredWaterParcels
            && (state.levelIndex !== 3 && state.levelIndex !== 4
              || state.mirrorConfigurationComplete);
          if (state.levelIndex === 4 && state.levelComplete) state.campaignVictory = true;
        }
        state.waterParcels.splice(i, 1);
      }
    }
  }

  resolveScrewBlade(parcel, state) {
    const local = this.toScrewLocal(parcel.position);
    if (local.y < SCREW_MIN_Y - parcel.radius - 11
      || local.y > SCREW_MAX_Y + parcel.radius + 11) {
      if (parcel.supportedBy === 'screw-blade') parcel.supportedBy = null;
      return;
    }

    const powered = state.screwPumpActive
      && state.screwAngularVelocity > 1.25
      && parcel.liftingState === 'lifting';
    const contactRadius = parcel.radius + BLADE_THICKNESS / 2;
    const detectionRadius = powered ? parcel.radius + 3 : contactRadius;
    let contacted = false;

    for (let y = SCREW_MIN_Y; y < SCREW_MAX_Y; y += 4) {
      const start = this.screwBladePoint(y, state.screwAngle);
      const end = this.screwBladePoint(Math.min(y + 4, SCREW_MAX_Y), state.screwAngle);
      const worldStart = this.fromScrewLocal(start);
      const worldEnd = this.fromScrewLocal(end);
      const hit = this.resolveSegment(parcel, worldStart, worldEnd, contactRadius, 'screw-blade', {
        powered,
        detectionRadius,
        surfaceSpeed: Math.cos(state.screwAngle + (y - SCREW_MIN_Y) * SCREW_PHASE_PER_PIXEL)
          * SCREW_RADIUS * SCREW_PHASE_PER_PIXEL * state.screwAngularVelocity
      });
      contacted = contacted || hit;
    }

    if (!contacted && parcel.supportedBy === 'screw-blade') {
      parcel.supportedBy = null;
      if (parcel.liftingState === 'supported') parcel.liftingState = 'falling';
    }
  }

  screwBladePoint(localY, angle) {
    return {
      x: Math.sin(angle + (localY - SCREW_MIN_Y) * SCREW_PHASE_PER_PIXEL) * SCREW_RADIUS,
      y: localY
    };
  }

  resolveScrewShaft(parcel) {
    const start = this.fromScrewLocal({ x: 0, y: -77 });
    const end = this.fromScrewLocal({ x: 0, y: 77 });
    this.resolveSegment(parcel, start, end, parcel.radius + SCREW_SHAFT_RADIUS, 'screw-shaft');
    for (const localY of [-77, 77]) {
      const center = this.fromScrewLocal({ x: 0, y: localY });
      this.resolveCircle(parcel, center, 5, 'screw-bearing');
    }
  }

  resolveMechanicalObstacles(parcel, state) {
    const crankCenter = { x: 292, y: 349 };
    const crankTip = {
      x: crankCenter.x + Math.sin(state.crankAngle) * 55,
      y: crankCenter.y - Math.cos(state.crankAngle) * 55
    };
    this.resolveSegment(parcel, crankCenter, crankTip, parcel.radius + 4, 'crank-arm');
    this.resolveCircle(parcel, crankTip, 6, 'crank-handle');
    this.resolveCircle(parcel, crankCenter, 11, 'crank-hub');

    this.resolveSegment(parcel, { x: 292, y: 349 }, { x: 292, y: 435 }, parcel.radius + 5, 'crank-support');
    this.resolveCircle(parcel, { x: 570, y: 354 }, 24, 'drive-gear');
    this.resolveCircle(parcel, { x: 616, y: 354 }, 14, 'pinion-gear');
    this.resolveSegment(parcel, { x: 570, y: 354 }, { x: 624, y: 354 }, parcel.radius + 3.5, 'drive-shaft');
    if (state.levelIndex === 3 || state.levelIndex === 4) {
      this.resolveSegment(
        parcel,
        { x: 646, y: 276 },
        { x: 646, y: 304 },
        parcel.radius + 3,
        'wind-baffle'
      );
    }
  }

  resolveBasinWalls(parcel, state) {
    for (const [start, end] of BASIN_WALLS) {
      this.resolveSegment(parcel, start, end, parcel.radius + 2, 'basin');
    }
    if (state.levelIndex >= 2 && state.levelIndex <= 4) {
      this.resolveSegment(
        parcel,
        { x: 744, y: 381 },
        { x: 744, y: 435 },
        parcel.radius + 2,
        'collection-divider'
      );
    }
  }

  resolvePipeWalls(parcel, onSecondaryRoute = false) {
    if (onSecondaryRoute) return;
    const atScrewInlet = parcel.supportedBy === 'screw-blade'
      && parcel.position.x >= 668 && parcel.position.x <= 704
      && parcel.position.y >= 292 && parcel.position.y <= 344;
    if (atScrewInlet) return;

    for (const [start, end] of PIPE_WALLS) {
      this.resolveSegment(parcel, start, end, parcel.radius + 4.5, 'pipe');
    }
  }

  resolveCisternWalls(parcel, state) {
    const atScrewInlet = parcel.supportedBy === 'screw-blade'
      && parcel.liftingState === 'lifting'
      && parcel.position.x >= 666 && parcel.position.x <= 710
      && parcel.position.y >= CISTERN.bottom - parcel.radius;
    const walls = parcel.targetCisternId !== undefined
      && (state.levelIndex >= 2 && state.levelIndex <= 4)
      ? LEVEL_THREE_CISTERN_WALLS
      : CISTERN_WALLS;
    for (const wall of walls) {
      if (atScrewInlet && wall.top >= CISTERN.bottom - 4) continue;
      this.resolveRectangle(parcel, wall, 'cistern');
    }
  }

  resolveSegment(parcel, start, end, collisionRadius, type, options = {}) {
    const detectionRadius = options.detectionRadius ?? collisionRadius;
    const currentPoint = closestPointOnSegment(parcel.position, start, end);
    const currentDx = parcel.position.x - currentPoint.x;
    const currentDy = parcel.position.y - currentPoint.y;
    const currentDistance = Math.hypot(currentDx, currentDy);
    const previousPosition = parcel.previousPosition || parcel.position;
    const swept = closestPointsBetweenSegments(previousPosition, parcel.position, start, end);
    const sweptDistance = Math.hypot(swept.first.x - swept.second.x, swept.first.y - swept.second.y);
    const isSweptContact = currentDistance >= detectionRadius
      && sweptDistance < detectionRadius;
    if (currentDistance >= detectionRadius && !isSweptContact) return false;

    const contactPoint = isSweptContact ? swept.second : currentPoint;
    let normal = isSweptContact
      ? normalize(swept.first.x - swept.second.x, swept.first.y - swept.second.y)
      : normalize(currentDx, currentDy);
    if (Math.hypot(normal.x, normal.y) <= EPSILON) {
      const before = closestPointOnSegment(previousPosition, start, end);
      normal = normalize(previousPosition.x - before.x, previousPosition.y - before.y);
    }
    if (Math.hypot(normal.x, normal.y) <= EPSILON) {
      const length = Math.hypot(end.x - start.x, end.y - start.y) || 1;
      normal = { x: -(end.y - start.y) / length, y: (end.x - start.x) / length };
    }

    parcel.position.x = contactPoint.x + normal.x * collisionRadius;
    parcel.position.y = contactPoint.y + normal.y * collisionRadius;

    if (options.powered) {
      this.resolveScrewNormalVelocity(parcel, normal, options.surfaceSpeed);
      parcel.supportedBy = 'screw-blade';
      parcel.liftingState = 'lifting';
    } else {
      this.resolveVelocity(parcel, normal, COLLISION_RESTITUTION);
      if (type === 'basin' || type === 'pipe' || type === 'cistern') {
        parcel.supportedBy = type;
        if (normal.y < -0.45 && parcel.liftingState !== 'lifting') {
          parcel.liftingState = 'supported';
        }
      } else if (type === 'screw-blade') {
        parcel.supportedBy = type;
        if (parcel.liftingState !== 'lifting') parcel.liftingState = 'supported';
      }
    }

    this.debugContacts.push({ point: contactPoint, normal, type });
    return true;
  }

  resolveRectangle(parcel, rectangle, type) {
    const contact = circleVsRectangle(
      { ...parcel.position, radius: parcel.radius },
      rectangle
    );
    if (contact) {
      parcel.position.x += contact.normal.x * contact.penetration;
      parcel.position.y += contact.normal.y * contact.penetration;
      this.resolveVelocity(parcel, contact.normal, COLLISION_RESTITUTION);
      parcel.supportedBy = type;
      if (contact.normal.y < -0.45 && parcel.liftingState !== 'lifting') {
        parcel.liftingState = 'supported';
      }
      this.debugContacts.push({ point: contact.point, normal: contact.normal, type });
      return true;
    }

    const previousPosition = parcel.previousPosition || parcel.position;
    const hit = segmentVsExpandedRectangle(previousPosition, parcel.position, rectangle, parcel.radius);
    if (!hit) return false;

    parcel.position.x = hit.x;
    parcel.position.y = hit.y;
    this.resolveVelocity(parcel, hit.normal, COLLISION_RESTITUTION);
    parcel.supportedBy = type;
    if (hit.normal.y < -0.45 && parcel.liftingState !== 'lifting') {
      parcel.liftingState = 'supported';
    }
    this.debugContacts.push({
      point: { x: hit.x - hit.normal.x * parcel.radius, y: hit.y - hit.normal.y * parcel.radius },
      normal: hit.normal,
      type
    });
    return true;
  }

  resolveCircle(parcel, center, radius, type) {
    const current = circleVsCircle(
      { ...parcel.position, radius: parcel.radius },
      { ...center, radius }
    );
    const previousPosition = parcel.previousPosition || parcel.position;
    const previousClosest = closestPointOnSegment(center, previousPosition, parcel.position);
    const sweptDistance = Math.hypot(previousClosest.x - center.x, previousClosest.y - center.y);
    const totalRadius = parcel.radius + radius;
    if (!current && sweptDistance >= totalRadius) return false;

    let normal = current
      ? current.normal
      : normalize(previousClosest.x - center.x, previousClosest.y - center.y);
    if (Math.hypot(normal.x, normal.y) <= EPSILON) normal = { x: 1, y: 0 };
    const point = {
      x: center.x + normal.x * radius,
      y: center.y + normal.y * radius
    };
    parcel.position.x = point.x + normal.x * parcel.radius;
    parcel.position.y = point.y + normal.y * parcel.radius;
    this.resolveVelocity(parcel, normal, COLLISION_RESTITUTION);
    this.debugContacts.push({ point, normal, type });
    return true;
  }

  resolveVelocity(parcel, normal, restitution) {
    const normalVelocity = parcel.velocity.x * normal.x + parcel.velocity.y * normal.y;
    if (normalVelocity >= 0) return;
    const impulse = (1 + restitution) * normalVelocity;
    parcel.velocity.x -= impulse * normal.x;
    parcel.velocity.y -= impulse * normal.y;
  }

  resolveScrewNormalVelocity(parcel, worldNormal, surfaceSpeed) {
    const cos = Math.cos(SCREW_AXIS_ANGLE);
    const sin = Math.sin(SCREW_AXIS_ANGLE);
    const normalX = cos * worldNormal.x + sin * worldNormal.y;
    const normalY = -sin * worldNormal.x + cos * worldNormal.y;
    const localVelocity = {
      x: cos * parcel.velocity.x + sin * parcel.velocity.y,
      y: -sin * parcel.velocity.x + cos * parcel.velocity.y
    };
    const surfaceNormalSpeed = surfaceSpeed * normalX;
    const parcelNormalSpeed = localVelocity.x * normalX + localVelocity.y * normalY;
    if (parcelNormalSpeed < surfaceNormalSpeed) {
      const correction = surfaceNormalSpeed - parcelNormalSpeed;
      localVelocity.x += correction * normalX;
      localVelocity.y += correction * normalY;
    }
    parcel.velocity.x = cos * localVelocity.x - sin * localVelocity.y;
    parcel.velocity.y = sin * localVelocity.x + cos * localVelocity.y;
  }

  transferToCistern(parcel, state) {
    if (state.levelIndex >= 2 && state.levelIndex <= 4) {
      return this.transferToLevelThreeCistern(parcel, state);
    }

    const waterSurface = CISTERN.bottom - 4
      - (CISTERN.bottom - CISTERN.top - 25) * state.upperWaterLevel;
    const insideTank = parcel.position.x >= CISTERN.left + parcel.radius
      && parcel.position.x <= CISTERN.right - parcel.radius;
    const enteredWater = parcel.position.y <= waterSurface + parcel.radius
      && parcel.position.y >= CISTERN.top + parcel.radius
      && parcel.previousPosition
      && parcel.previousPosition.y > waterSurface + parcel.radius
      && parcel.velocity.y < 0;
    return insideTank && enteredWater && state.upperWaterLevel + parcel.volume <= 1;
  }

  transferToLevelThreeCistern(parcel, state) {
    const targetCistern = parcel.targetCisternId;
    if (targetCistern !== 0 && targetCistern !== 1) return false;
    const waterSurface = CISTERN.bottom - 4
      - (CISTERN.bottom - CISTERN.top - 25) * state.cisternWaterLevels[targetCistern];
    const previousPosition = parcel.previousPosition;
    if (!previousPosition) return false;

    if (state.levelIndex === 4) {
      const insideTargetCistern = targetCistern === 0
        ? parcel.position.x >= CISTERN.left + parcel.radius
          && parcel.position.x <= 718 - parcel.radius
          && parcel.position.y >= CISTERN.top + parcel.radius
          && parcel.position.y <= waterSurface + parcel.radius
        : parcel.routeState === 'dropping'
          && parcel.position.x >= 722 + parcel.radius
          && parcel.position.x <= CISTERN.right - parcel.radius
          && parcel.position.y >= waterSurface - parcel.radius
          && parcel.position.y <= CISTERN.bottom - parcel.radius;
      if (insideTargetCistern) return true;
    }

    if (targetCistern === 0) {
      if (state.levelIndex === 3) {
        return parcel.position.x >= CISTERN.left + parcel.radius
          && parcel.position.x <= 718 - parcel.radius
          && parcel.position.y <= waterSurface + parcel.radius
          && parcel.position.y >= CISTERN.top + parcel.radius
          && parcel.velocity.y < 0;
      }
      return parcel.position.x >= CISTERN.left + parcel.radius
        && parcel.position.x <= 718 - parcel.radius
        && parcel.position.y <= waterSurface + parcel.radius
        && parcel.position.y >= CISTERN.top + parcel.radius
        && previousPosition.y > waterSurface + parcel.radius
        && parcel.velocity.y < 0;
    }

    return parcel.routeState === 'dropping'
      && parcel.position.x >= 722 + parcel.radius
      && parcel.position.x <= CISTERN.right - parcel.radius
      && parcel.position.y >= waterSurface - parcel.radius
      && parcel.position.y <= CISTERN.bottom - parcel.radius
      && previousPosition.y < waterSurface - parcel.radius
      && parcel.velocity.y > 0;
  }

  getDebugGeometry(state) {
    const crankCenter = { x: 292, y: 349 };
    const crankTip = {
      x: crankCenter.x + Math.sin(state.crankAngle) * 55,
      y: crankCenter.y - Math.cos(state.crankAngle) * 55
    };
    const bladeSegments = [];
    for (let y = SCREW_MIN_Y; y < SCREW_MAX_Y; y += 4) {
      bladeSegments.push([
        this.fromScrewLocal(this.screwBladePoint(y, state.screwAngle)),
        this.fromScrewLocal(this.screwBladePoint(Math.min(y + 4, SCREW_MAX_Y), state.screwAngle))
      ]);
    }
    return {
      segments: [
        ...BASIN_WALLS,
        ...(state.levelIndex === 2 || state.levelIndex === 3
          ? [[{ x: 744, y: 381 }, { x: 744, y: 435 }]]
          : []),
        ...PIPE_WALLS,
        ...(state.levelIndex === 3
          ? [[{ x: 646, y: 276 }, { x: 646, y: 304 }]]
          : []),
        ...bladeSegments,
        [this.fromScrewLocal({ x: 0, y: -77 }), this.fromScrewLocal({ x: 0, y: 77 })],
        [crankCenter, crankTip],
        [{ x: 292, y: 349 }, { x: 292, y: 435 }],
        [{ x: 570, y: 354 }, { x: 624, y: 354 }]
      ],
      rectangles: state.levelIndex === 2 || state.levelIndex === 3
        ? LEVEL_THREE_CISTERN_WALLS
        : CISTERN_WALLS,
      circles: [
        { x: crankCenter.x, y: crankCenter.y, radius: 11 },
        { x: crankTip.x, y: crankTip.y, radius: 6 },
        { x: 570, y: 354, radius: 24 },
        { x: 616, y: 354, radius: 14 },
        ...[-77, 77].map((y) => ({ ...this.fromScrewLocal({ x: 0, y }), radius: 5 }))
      ],
      contacts: this.debugContacts
    };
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

function closestPointsBetweenSegments(firstStart, firstEnd, secondStart, secondEnd) {
  const firstDx = firstEnd.x - firstStart.x;
  const firstDy = firstEnd.y - firstStart.y;
  const secondDx = secondEnd.x - secondStart.x;
  const secondDy = secondEnd.y - secondStart.y;
  const determinant = firstDx * secondDy - firstDy * secondDx;
  if (Math.abs(determinant) > EPSILON) {
    const offsetX = secondStart.x - firstStart.x;
    const offsetY = secondStart.y - firstStart.y;
    const firstT = (offsetX * secondDy - offsetY * secondDx) / determinant;
    const secondT = (offsetX * firstDy - offsetY * firstDx) / determinant;
    if (firstT >= 0 && firstT <= 1 && secondT >= 0 && secondT <= 1) {
      const intersection = {
        x: firstStart.x + firstDx * firstT,
        y: firstStart.y + firstDy * firstT
      };
      return { first: intersection, second: intersection };
    }
  }

  const firstPoint = closestPointOnSegment(firstStart, secondStart, secondEnd);
  const secondPoint = closestPointOnSegment(firstEnd, secondStart, secondEnd);
  const thirdPoint = closestPointOnSegment(secondStart, firstStart, firstEnd);
  const fourthPoint = closestPointOnSegment(secondEnd, firstStart, firstEnd);
  const candidates = [
    { first: firstStart, second: firstPoint },
    { first: firstEnd, second: secondPoint },
    { first: thirdPoint, second: secondStart },
    { first: fourthPoint, second: secondEnd }
  ];
  return candidates.reduce((best, item) => (
    distanceSquared(item.first, item.second) < distanceSquared(best.first, best.second)
      ? item
      : best
  ));
}

function segmentVsExpandedRectangle(start, end, rectangle, radius) {
  const bounds = {
    left: rectangle.left - radius,
    right: rectangle.left + rectangle.width + radius,
    top: rectangle.top - radius,
    bottom: rectangle.top + rectangle.height + radius
  };
  if (start.x >= bounds.left && start.x <= bounds.right
    && start.y >= bounds.top && start.y <= bounds.bottom) {
    const edges = [
      { distance: start.x - bounds.left, normal: { x: -1, y: 0 } },
      { distance: bounds.right - start.x, normal: { x: 1, y: 0 } },
      { distance: start.y - bounds.top, normal: { x: 0, y: -1 } },
      { distance: bounds.bottom - start.y, normal: { x: 0, y: 1 } }
    ];
    const nearest = edges.reduce((best, edge) => edge.distance < best.distance ? edge : best);
    return {
      x: start.x + nearest.normal.x * nearest.distance,
      y: start.y + nearest.normal.y * nearest.distance,
      normal: nearest.normal
    };
  }

  const dx = end.x - start.x;
  const dy = end.y - start.y;
  let entry = 0;
  let exit = 1;
  let normal = null;

  for (const axis of [
    { origin: start.x, direction: dx, min: bounds.left, max: bounds.right, lowNormal: { x: -1, y: 0 }, highNormal: { x: 1, y: 0 } },
    { origin: start.y, direction: dy, min: bounds.top, max: bounds.bottom, lowNormal: { x: 0, y: -1 }, highNormal: { x: 0, y: 1 } }
  ]) {
    if (Math.abs(axis.direction) <= EPSILON) {
      if (axis.origin < axis.min || axis.origin > axis.max) return null;
      continue;
    }
    let first = (axis.min - axis.origin) / axis.direction;
    let second = (axis.max - axis.origin) / axis.direction;
    let firstNormal = axis.lowNormal;
    if (first > second) {
      [first, second] = [second, first];
      firstNormal = axis.highNormal;
    }
    if (first > entry) {
      entry = first;
      normal = firstNormal;
    }
    exit = Math.min(exit, second);
    if (entry > exit) return null;
  }

  if (entry < 0 || entry > 1 || !normal) return null;
  return { x: start.x + dx * entry, y: start.y + dy * entry, normal };
}

function normalize(x, y) {
  const length = Math.hypot(x, y);
  return length > EPSILON ? { x: x / length, y: y / length } : { x: 0, y: 0 };
}

function distanceSquared(first, second) {
  const dx = first.x - second.x;
  const dy = first.y - second.y;
  return dx * dx + dy * dy;
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}
