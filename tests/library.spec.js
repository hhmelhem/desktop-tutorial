import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';
const email=()=> 'reader'+randomUUID().slice(0,6)+'@example.test';
const pw=randomUUID(),owner=email(),other=email();
const sample=[['رجال في الشمس','غسان كنفاني','To read'],['A Brief History of Time','Stephen Hawking','Reading'],['The Little Prince','Antoine de Saint-Exupéry','Finished'],['The Prophet','Kahlil Gibran','Finished'],['A Room of One’s Own','Virginia Woolf','To read'],['The Midnight Library','Matt Haig','Reading']];
async function enter(p,mail,create=false,password=pw){
 if(create)await p.click('#toggle');
 await p.fill('#email',mail);await p.fill('#pass',password);await p.click('#enter');
 if(password===pw)await expect(p.locator('#add')).toBeEnabled();
}
async function save(p,title,author,status){
 await p.click('#add');await p.fill('#title',title);await p.fill('#author',author);
 await p.selectOption('#state',status);await p.click('#save');
 await expect(p.locator('#editor')).toBeHidden();await expect(p.getByText(title,{exact:true})).toBeVisible();
}
const shot=(p,name)=>p.screenshot({path:'evidence/'+name+'.png',fullPage:true});
test('U01 Account lifecycle, CRUD, search, mobile layout and isolation',async({page:p,browser})=>{
 p.on('pageerror',e=>console.error(e));p.on('console',m=>{if(m.type()==='error')console.error(m.text())});
 await p.goto('/');await expect(p.locator('#enter')).toBeVisible();await shot(p,'Login');
 await enter(p,owner,true);await expect(p.locator('#empty')).toBeVisible();
 for(const book of sample)await save(p,...book);
 await p.reload();await expect(p.locator('article')).toHaveCount(6);await shot(p,'Library');
 await p.fill('#search','غسان');await expect(p.locator('article')).toHaveCount(1);
 await p.fill('#search','');await p.locator('nav button').nth(2).click();await expect(p.locator('article')).toHaveCount(2);
 await p.locator('nav button').first().click();await p.selectOption('#sort','Title A–Z');
 await expect(p.locator('h3').first()).toHaveText('A Brief History of Time');
 const mobile=await browser.newPage({viewport:{width:390,height:844}});
 await mobile.goto('/');await enter(mobile,owner);await expect(mobile.locator('article')).toHaveCount(6);
 expect(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await mobile.screenshot({path:'evidence/Mobile.png'});
 await p.locator('article').filter({hasText:'Matt Haig'}).getByText('Edit').click();
 await p.selectOption('#state','Finished');await p.fill('#notes','Read chapter 12 again.');await shot(p,'Editor');
 await p.click('#save');await expect(p.locator('#editor')).toBeHidden();
 const edited=mobile.locator('article').filter({hasText:'Matt Haig'});
 await expect(edited.locator('.status')).toHaveText('Finished');await edited.getByText('Edit').click();
 await expect(mobile.locator('#notes')).toHaveValue('Read chapter 12 again.');await mobile.close();
 await p.click('#out');await enter(p,other,true);await expect(p.locator('#empty')).toBeVisible();
 await expect(p.locator('article')).toHaveCount(0);await shot(p,'Other-account');
 await p.click('#out');await enter(p,owner,false,'incorrect-password');await expect(p.locator('#authError')).toBeVisible();
 await enter(p,owner);await expect(p.locator('article')).toHaveCount(6);
 await save(p,'Temporary book','Example','To read');await p.locator('.remove').first().click();
 await p.click('#confirm .cancel');await expect(p.locator('article')).toHaveCount(7);
 await p.locator('.remove').first().click();await p.click('#delete');await expect(p.locator('article')).toHaveCount(6);
 await p.reload();await expect(p.locator('article')).toHaveCount(6);
 console.log('Owner ID for emulator evidence:',await p.evaluate(()=>JSON.parse(sessionStorage.getItem(Object.keys(sessionStorage).find(k=>k.includes('authUser')))||'{}').uid));
});
test('U02 Blank input, literal markup and narrow phone',async({page:p})=>{
 await p.setViewportSize({width:360,height:800});await p.goto('/');await enter(p,email(),true);
 await p.click('#add');await p.fill('#title','   ');await p.fill('#author','Example');await p.click('#save');
 await expect(p.locator('#editor')).toBeVisible();await p.click('#editor .cancel');
 await save(p,'<b>Notes</b>','Example','Reading');await expect(p.locator('h3 b')).toHaveCount(0);
 expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
