import React, { useRef, useState, useEffect } from "react";
import TARGETS from "../../game-config/targets.json";

interface Target {
  id: number;
  x: number;
  y: number;
  radius: number;
  hit: boolean;
}

interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
}

const GRAVITY = 490;
const CANVAS_WIDTH = 1000;
const CANVAS_HEIGHT = 800;
const CANNON_X = 100;
const CANNON_Y = 700;
const PROJECTILE_SPEED = 800;
const GROUND_Y = 798;

export const CannonGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const playState = useRef({
    projectiles: [] as Projectile[],
    targetList: (TARGETS as Omit<Target, "hit">[]).map((t) => ({
      ...t,
      hit: false,
    })),
    cannonAngle: 0,
    isgameFinished: false,
  });

  const [userWon, setuserWon] = useState(false);
  const animationId = useRef<number | undefined>(undefined);
  const lastTime = useRef<number | undefined>(undefined);

  const updateGame = (dt: number) => {
    playState.current.projectiles = playState.current.projectiles
      .filter((p) => p.active)
      .map((p) => {
        const newX = p.x + p.vx * dt;
        const newY = p.y + p.vy * dt;
        const newVy = p.vy + GRAVITY * dt;
        const isActive =
          newY < CANVAS_HEIGHT && newX >= 0 && newX <= CANVAS_WIDTH;
        return { ...p, x: newX, y: newY, vy: newVy, active: isActive };
      });

    const targets = playState.current.targetList;
    const projectiles = playState.current.projectiles;
    for (let i = 0; i < projectiles.length; i++) {
      if (!projectiles[i].active) continue;
      for (let j = 0; j < targets.length; j++) {
        if (targets[j].hit) continue;

        const dx = projectiles[i].x - targets[j].x;
        const dy = projectiles[i].y - targets[j].y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < targets[j].radius + 5) {
          targets[j].hit = true;
          projectiles[i].active = false;
        }
      }
    }

    if (!playState.current.isgameFinished && targets.every((t) => t.hit)) {
      playState.current.isgameFinished = true;
      setuserWon(true);
    }
  };

  const renderEverything = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = "#f0f0f0";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = "#666";
    ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, 2);

    playState.current.targetList.forEach((t) => {
      if (t.hit) return;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
      ctx.fillStyle = "#ff4444";
      ctx.fill();
      ctx.strokeStyle = "#333";
      ctx.stroke();
    });
    ctx.fillStyle = "#333";
    playState.current.projectiles.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.save();
    ctx.translate(CANNON_X, CANNON_Y);
    ctx.rotate(playState.current.cannonAngle);
    ctx.fillStyle = "#444";
    ctx.fillRect(0, -10, 60, 20);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(CANNON_X, CANNON_Y, 20, 0, Math.PI * 2);
    ctx.fillStyle = "#222";
    ctx.fill();
  };

  const handleMouseLocation = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    playState.current.cannonAngle = Math.atan2(
      mouseY - CANNON_Y,
      mouseX - CANNON_X
    );
  };

  const handleProjectileMotion = () => {
    if (playState.current.isgameFinished) return;
    const angle = playState.current.cannonAngle;
    const startX = CANNON_X + Math.cos(angle) * 60;
    const startY = CANNON_Y + Math.sin(angle) * 60;
    const velocityX = Math.cos(angle) * PROJECTILE_SPEED;
    const velocityY = Math.sin(angle) * PROJECTILE_SPEED;

    playState.current.projectiles.push({
      id: Date.now(),
      x: startX,
      y: startY,
      vx: velocityX,
      vy: velocityY,
      active: true,
    });
  };

  useEffect(() => {
    const gameLoop = (time: number) => {
      if (lastTime.current !== undefined) {
        const deltaTime = Math.min((time - lastTime.current) / 1000, 0.1);
        updateGame(deltaTime);
        renderEverything();
      }
      lastTime.current = time;
      animationId.current = requestAnimationFrame(gameLoop);
    };
    animationId.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animationId.current) cancelAnimationFrame(animationId.current);
    };
  }, []);

  return (
    <div
      className="cannvas-container"
      style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
    >
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        onMouseMove={handleMouseLocation}
        onClick={handleProjectileMotion}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          cursor: "crosshair",
        }}
      />
      {userWon && (
        <div className="overlaay">
          <h2 className="overlay-title"> Passed!</h2>
          <p className="overlay-text">All targets eliminated.</p>
        </div>
      )}
    </div>
  );
};
