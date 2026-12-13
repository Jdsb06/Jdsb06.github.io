Interactive particle backgrounds can add a dynamic and engaging element to your web applications. In this post, we'll explore how to create a performant particle system using React and the HTML5 Canvas API.

## Setting Up the Canvas Component

First, let's create a basic canvas component:

```typescript
import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
}

export function ParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Initialize particles
    particles.current = Array.from({ length: 100 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 2,
      vy: (Math.random() - 0.5) * 2,
      radius: Math.random() * 3 + 1,
      color: `hsl(${Math.random() * 360}, 50%, 50%)`
    }));

    // Animation loop
    let animationFrameId: number;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.current.forEach(particle => {
        // Update position
        particle.x += particle.vx;
        particle.y += particle.vy;

        // Bounce off walls
        if (particle.x < 0 || particle.x > canvas.width) particle.vx *= -1;
        if (particle.y < 0 || particle.y > canvas.height) particle.vy *= -1;

        // Draw particle
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        ctx.fillStyle = particle.color;
        ctx.fill();
      });

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 -z-10"
      style={{ width: '100%', height: '100%' }}
    />
  );
}
```

## Adding Interactivity

Let's make the particles respond to mouse movement:

```typescript
function ParticleBackground() {
  // ... previous code ...

  const handleMouseMove = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    particles.current.forEach(particle => {
      const dx = mouseX - particle.x;
      const dy = mouseY - particle.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < 100) {
        const angle = Math.atan2(dy, dx);
        const force = (100 - distance) / 100;

        particle.vx -= Math.cos(angle) * force * 0.2;
        particle.vy -= Math.sin(angle) * force * 0.2;
      }
    });
  };

  return (
    <canvas
      ref={canvasRef}
      onMouseMove={handleMouseMove}
      className="fixed inset-0 -z-10"
      style={{ width: '100%', height: '100%' }}
    />
  );
}
```

## Optimizing Performance

To ensure smooth animations, we need to optimize our particle system:

```typescript
function ParticleBackground() {
  // ... previous code ...

  const drawParticles = useCallback((ctx: CanvasRenderingContext2D) => {
    particles.current.forEach(particle => {
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      ctx.fillStyle = particle.color;
      ctx.fill();
    });
  }, []);

  const updateParticles = useCallback(() => {
    particles.current.forEach(particle => {
      particle.x += particle.vx;
      particle.y += particle.vy;

      // Add velocity damping
      particle.vx *= 0.99;
      particle.vy *= 0.99;

      // Bounce off walls with damping
      if (particle.x < 0 || particle.x > canvas.width) {
        particle.vx *= -0.8;
        particle.x = Math.max(0, Math.min(particle.x, canvas.width));
      }
      if (particle.y < 0 || particle.y > canvas.height) {
        particle.vy *= -0.8;
        particle.y = Math.max(0, Math.min(particle.y, canvas.height));
      }
    });
  }, []);
}
```

## Adding Particle Connections

To create a network effect, we can draw lines between nearby particles:

```typescript
function drawConnections(ctx: CanvasRenderingContext2D) {
  for (let i = 0; i < particles.current.length; i++) {
    for (let j = i + 1; j < particles.current.length; j++) {
      const p1 = particles.current[i];
      const p2 = particles.current[j];

      const dx = p1.x - p2.x;
      const dy = p1.y - p2.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < 100) {
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.2 * (1 - distance / 100)})`;
        ctx.stroke();
      }
    }
  }
}
```

## Conclusion

This particle system can be further enhanced with:

- Color transitions
- Particle size variations
- Different interaction behaviors
- Performance optimizations for mobile devices
- Custom particle shapes
- Physics-based interactions

The complete implementation provides a foundation for creating engaging background effects that can be customized to match your application's design.

Would you like to explore any specific aspect of the particle system in more detail?
