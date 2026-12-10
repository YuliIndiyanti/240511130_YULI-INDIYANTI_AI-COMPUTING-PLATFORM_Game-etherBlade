// js/engine/physics.js
// Stable one-way platform physics for 1920x1080 levels.

const DEFAULT_GRAVITY = 1750;
const MAX_FALL_SPEED = 1100;
const LANDING_TOLERANCE = 3;
const PLATFORM_EDGE_MARGIN = 14;

function overlapsPlatform(actor, platform) {
  const actorLeft = actor.x - actor.w * 0.33;
  const actorRight = actor.x + actor.w * 0.33;
  return actorRight > platform.x && actorLeft < platform.x + platform.w;
}

export function integrate(actor, dt, level, gravity = DEFAULT_GRAVITY) {
  if (!actor || !level || dt <= 0) return;

  const previousFeet = actor.feet;
  const wasGrounded = actor.grounded;

  actor.x += actor.vx * dt;
  actor.x = Math.max(actor.w / 2, Math.min(level.width - actor.w / 2, actor.x));

  // Maintain ground contact if still supported
  if (wasGrounded && actor.vy >= 0) {
    for (const platform of level.platforms) {
      if (
        Math.abs(previousFeet - platform.y) <= LANDING_TOLERANCE &&
        overlapsPlatform(actor, platform)
      ) {
        actor.feet = platform.y;
        actor.vy = 0;
        actor.grounded = true;
        return;
      }
    }
  }

  actor.grounded = false;
  actor.vy = Math.min(MAX_FALL_SPEED, actor.vy + gravity * dt);
  actor.feet += actor.vy * dt;

  // One-way platform landing (only when falling downward)
  if (actor.vy >= 0) {
    let landingPlatform = null;
    for (const platform of level.platforms) {
      if (!overlapsPlatform(actor, platform)) continue;
      const crossedSurface =
        previousFeet <= platform.y + LANDING_TOLERANCE &&
        actor.feet >= platform.y;
      if (!crossedSurface) continue;
      if (!landingPlatform || platform.y < landingPlatform.y) {
        landingPlatform = platform;
      }
    }
    if (landingPlatform) {
      actor.feet = landingPlatform.y;
      actor.vy = 0;
      actor.grounded = true;
    }
  }

  if (actor.feet > level.height + 150) {
    actor.feet = level.groundY;
    actor.vy = 0;
    actor.grounded = true;
  }
}

export function hasGroundAhead(actor, nextX, level) {
  const direction = actor.face >= 0 ? 1 : -1;
  const checkX = nextX + direction * actor.w * 0.32;

  return level.platforms.some((platform) => {
    const sameHeight = Math.abs(platform.y - actor.feet) <= LANDING_TOLERANCE;
    const insidePlatform =
      checkX >= platform.x + PLATFORM_EDGE_MARGIN &&
      checkX <= platform.x + platform.w - PLATFORM_EDGE_MARGIN;
    return sameHeight && insidePlatform;
  });
}
