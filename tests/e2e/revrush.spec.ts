import { expect,test } from '@playwright/test';
import raw from '../fixtures/revrush/events.json' with {type:'json'};
// @ts-expect-error Server parser is plain JavaScript.
import {parseRevRushEvents} from '../../server/revrush/parse.js';
import type {RevRushEvent} from '../../client/src/domain/revrush';
const events=parseRevRushEvents(raw) as RevRushEvent[];
const propaganda=events.find(event=>event.name==='Propaganda Boost')!;
const current=(event:RevRushEvent):RevRushEvent=>({...event,start:Date.now()-60_000,end:Date.now()+3_600_000});
test('applies free and purchased propaganda, and remembers the purchase',async({page})=>{
 const event=current(propaganda);
 await page.route('**/api/revrush/adcom',route=>route.fulfill({json:{events:[event]}}));
 await page.goto('?title=adcom&mode=evergreen&rank=6');
 const boost=page.getByRole('button',{name:'Propaganda Boost',exact:true});
 await expect(boost).toHaveText('x3');
 const rush=page.getByLabel('Revolutionary Rush',{exact:true});
 await expect(rush).toContainText('Ends in');
 await rush.getByText('Effects',{exact:true}).click();
 await expect(rush).toContainText('3x');
 await rush.getByRole('checkbox',{name:'Premium purchased'}).check();
 await expect(boost).toHaveText('x4');
 await page.reload();await expect(boost).toHaveText('x4');
 await expect(page.getByRole('checkbox',{name:'Premium purchased'})).toBeChecked();
});
test('supports an explicit custom propaganda value without stacking the rush',async({page},testInfo)=>{
 await page.route('**/api/revrush/adcom',route=>route.fulfill({json:{events:[current(propaganda)]}}));
 await page.goto('?title=adcom&mode=evergreen&rank=6&view=production&tab=researchers');
 await page.getByRole('button',{name:'Custom propaganda multiplier',exact:true}).click();
 await page.getByRole('textbox',{name:'Custom propaganda multiplier',exact:true}).fill('5');
 await expect(page.getByTestId('propaganda-power')).toHaveText('x5');
 await page.screenshot({path:testInfo.outputPath('custom-propaganda.png'),fullPage:true});
 await page.reload();await expect(page.getByTestId('propaganda-power')).toHaveText('x5');
 await page.getByRole('button',{name:'Custom propaganda multiplier',exact:true}).click();
 await page.getByRole('button',{name:'Use balance value'}).click();
 await expect(page.getByTestId('propaganda-power')).toHaveText('x3');
});
test('shows upcoming windows and restores the balance when a window ends',async({page},testInfo)=>{
 await page.clock.install();
 const now=Date.now();
 const event={...propaganda,start:now+60_000,end:now+120_000};
 await page.route('**/api/revrush/adcom',route=>route.fulfill({json:{events:[event]}}));
 await page.goto('?title=adcom&mode=evergreen&rank=6');
 const boost=page.getByRole('button',{name:'Propaganda Boost',exact:true});
 await expect(page.getByLabel('Revolutionary Rush',{exact:true})).toContainText('Starts in');
 await expect(boost).toHaveText('x2');
 await page.clock.fastForward(61_000);await expect(boost).toHaveText('x3');
 await page.screenshot({path:testInfo.outputPath('revrush-active.png'),fullPage:true});
 await page.clock.fastForward(61_000);await expect(boost).toHaveText('x2');
 await expect(page.getByText('No active or upcoming RevRush')).toBeVisible();
});
