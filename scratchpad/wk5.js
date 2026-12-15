async (page) => {
  await page.setViewportSize({width:375,height:812});
  const r = await page.evaluate(() => {
    _orbIrPara(null); // volta pra Tudo
    const palco=document.getElementById('orbPalco');
    const sat=document.querySelector('.orb-no-sat');
    const scrollWidthAntes=palco.scrollWidth;
    sat.focus();
    return {scrollWidthAntes, scrollLeftDepois:palco.scrollLeft, scrollTopDepois:palco.scrollTop};
  });
  return r;
}
