async (page) => {
  const r1 = await page.evaluate(() => {
    return {panelOn: document.getElementById('fcCardPanel').classList.contains('on'), pastaAberta: _fcPastaAberta};
  });
  await page.keyboard.press('Escape');
  const r2 = await page.evaluate(() => {
    return {overlayOn: document.getElementById('orbOverlay').classList.contains('on')};
  });
  return {r1, r2};
}
