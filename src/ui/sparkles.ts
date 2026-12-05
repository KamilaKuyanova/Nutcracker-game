export function sparkleTrail(area: HTMLElement): void {
  let last = 0;
  area.addEventListener('pointermove', (e) => {
    const now = performance.now();
    if (now - last < 40) return;
    last = now;
    spark(e.clientX + 4, e.clientY + 4, 14);
  });
  area.addEventListener('pointerdown', (e) => {
    for (let i = 0; i < 10; i++) spark(e.clientX, e.clientY, 40);
  });
}

function spark(x: number, y: number, spread: number): void {
  const s = document.createElement('i');
  s.className = 'spark';
  s.style.left = `${x}px`;
  s.style.top = `${y}px`;
  s.style.setProperty('--dx', `${(Math.random() - 0.5) * spread}px`);
  s.style.setProperty('--dy', `${Math.random() * spread + 6}px`);
  s.addEventListener('animationend', () => s.remove());
  document.body.append(s);
}
