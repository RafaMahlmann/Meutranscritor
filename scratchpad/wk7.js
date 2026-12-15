async (page) => {
  const logs=[];
  page.on('console', msg => { if(msg.type()==='error') logs.push(msg.text()); });
  await page.evaluate(()=>{abrirOrbital();});
  await page.waitForTimeout(500);
  return logs;
}
