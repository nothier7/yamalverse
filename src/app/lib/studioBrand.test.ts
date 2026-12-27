import assert from 'node:assert/strict';
import test from 'node:test';
import { createCanvas } from '@napi-rs/canvas';
import { brandSkin, defaultBrand, isDefaultBrand, logoLimit, logoSize, palettes, readBrand, templates } from './studioBrand.ts';

test('free default uses the public film, Pro default uses a clean film',()=>{
  const brand=readBrand(structuredClone(defaultBrand));
  assert.ok(brand && isDefaultBrand(brand));
  assert.equal(brandSkin({brand,pro:false,logo:null}),undefined);
  const skin=brandSkin({brand,pro:true,logo:null});
  assert.ok(skin && !skin.preview && !skin.handle && !skin.logo);
  assert.deepEqual(skin.colors,defaultBrand.colors);
});

test('all layouts and palettes preview with a watermark but render clean for Pro',()=>{
  for (const template of Object.keys(templates)) for (const [palette,look] of Object.entries(palettes)) {
    const brand=readBrand({template,palette,handle:'Yamal.10_FC',logo:null,colors:{...look.colors,messi:'#0A1B2C'}});
    assert.ok(brand && !isDefaultBrand(brand));
    const free=brandSkin({brand,pro:false,logo:null});
    assert.ok(free?.preview);
    assert.equal(free.colors.messi,'#0a1b2c');
    assert.equal(free.handle,'Yamal.10_FC');
    assert.equal(free.template,template);
    assert.equal(free.sheet,look.sheet);
    assert.deepEqual(brandSkin({brand,pro:true,logo:null}),{...free,preview:false});
  }
});

test('brand JSON cannot override entitlement or supply arbitrary graphics, colors or text',()=>{
  for (const invalid of [{pro:true},{preview:false},{palette:'constructor'},{palette:'dark'},
    {template:'__proto__'},{template:1},{handle:'@bad'},{handle:'xx\n'},{handle:'!'},
    {handle:'x'.repeat(19)},{handle:null},{colors:{}},{colors:null},{colors:{...defaultBrand.colors,extra:'#abc'}},
    ...['red','#abc','#12345678','url(https://example.org)',0].map(yamal=>({colors:{...defaultBrand.colors,yamal}}))]) {
    assert.equal(readBrand({...defaultBrand,...invalid}),null);
  }
  assert.equal(readBrand(null),null);
  assert.equal(readBrand({}),null);
});

test('only bounded, intact, static PNG data is accepted as a kit logo',()=>{
  const logo=createCanvas(logoSize,logoSize).toDataURL();
  const brand=readBrand({...defaultBrand,logo});
  assert.ok(brand && !isDefaultBrand(brand));
  assert.equal(brand.logo,logo);
  const png='data:image/png;base64,';
  const bytes=Buffer.from(logo.slice(png.length),'base64');
  bytes[bytes.length-18]^=1;
  for (const invalid of [1,'','https://example.org/logo.png','data:image/svg+xml,<svg/>',
    png+btoa('<svg/>'),png+'#',png+'A'.repeat(logoLimit),png+bytes.toString('base64'),
    logo.slice(0,-8),logo+'AAAA',createCanvas(1,logoSize+1).toDataURL(),
    createCanvas(logoSize+1,1).toDataURL(),createCanvas(1,1).toDataURL('image/jpeg')]) {
    assert.equal(readBrand({...defaultBrand,logo:invalid}),null);
  }
});
