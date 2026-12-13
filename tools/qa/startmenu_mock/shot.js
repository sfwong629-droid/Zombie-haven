const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:2620,height:900}});
await p.goto('file:///tmp/sm/sheet.html');await p.waitForTimeout(800);
await p.screenshot({path:'/tmp/sm/startmenu_sheet.png',fullPage:true});await b.close();})();
