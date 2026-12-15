async (page) => await page.evaluate(() => {
  const foco=document.querySelector('.orb-no-foco');
  const before=getComputedStyle(foco,'::before');
  const grad=document.getElementById('orbGRaio');
  return {
    beforeOpacity: before.opacity,
    beforeContent: before.content,
    beforeInset: before.inset,
    gradUnits: grad.getAttribute('gradientUnits'),
    gradR: grad.getAttribute('r'),
    linhasCount: document.querySelectorAll('.orb-linha').length
  };
})
