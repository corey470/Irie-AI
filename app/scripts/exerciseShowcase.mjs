import assert from 'node:assert/strict';

export async function exercise(page) {
  const root=page.locator('#showcase .work');
  await root.waitFor({state:'visible'});
  const buttons=root.locator('.work-open'), radios=root.locator('.work-option input'),
    checks=root.locator('[type=checkbox]'), rows=root.locator('details');
  async function bounds(target) {
    assert(await target.isVisible());
    const fit=await target.evaluate(el=>{
      const box=el.getBoundingClientRect();
      return box.width>0 && box.left>=-1 && box.right<=innerWidth+1 && el.scrollWidth<=el.clientWidth+2;
    });
    assert(fit,'control or panel out of bounds');
  }
  if(await buttons.count()){
    for(const button of await buttons.all()){
      await bounds(button);
      await button.click();
      const dialog=page.getByRole('dialog');
      await bounds(dialog);
      await dialog.locator('.work-close').click();
      assert.equal(await dialog.count(),0);
    }
    await buttons.first().focus();
    await page.keyboard.press('Enter');
    await bounds(page.getByRole('dialog'));
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('dialog').count(),0);
  }else if(await radios.count()){
    for(const radio of await radios.all()){
      await radio.click();
      assert(await radio.isChecked());
      const pane=root.locator('.work-view:visible');
      assert.equal(await pane.count(),1);
      assert.equal(await pane.getAttribute('id'),await radio.getAttribute('aria-controls'));
      await bounds(pane);
    }
    await radios.first().focus();
    await page.keyboard.press('ArrowRight');
    assert(await radios.nth(1).isChecked());
  }else if(await checks.count()){
    for(const box of await checks.all())await box.check();
    await bounds(root.locator('output'));
    await checks.first().uncheck();
    assert(await root.locator('output').isHidden());
  }else{
    assert(await rows.count());
    for(const row of await rows.all()){
      await row.locator('summary').click();
      await bounds(row.locator('.work-copy'));
      assert.equal(await root.locator('details[open]').count(),1);
    }
  }
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal page overflow');
}
