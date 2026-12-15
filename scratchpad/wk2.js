async (page) => await page.evaluate(() => {
  abrirOrbital();
  const modal=document.getElementById('orbModal');
  const cs=getComputedStyle(modal);
  const svg=document.getElementById('orbLinhas');
  const linhas=svg.querySelectorAll('.orb-linha').length;
  const orbita=svg.querySelectorAll('.orb-orbita').length;
  const nodes=[...document.querySelectorAll('.orb-no')].map(n=>n.querySelector('.orb-no-rotulo').textContent);
  return {bg:cs.backgroundColor, linhas, orbita, nodes};
})
