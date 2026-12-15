async (page) => await page.evaluate(() => {
  const before=_orbFoco;
  document.querySelector('.orb-no-sat').click();
  return {before, depois:_orbFoco, trilha:document.getElementById('orbTrilha').textContent, camX:_orbCamX};
})
