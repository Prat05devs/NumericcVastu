import assert from 'node:assert/strict';
import {readChart, validBirthDate, combine, NUMBERS, kuaCalculation, KUA} from '../src/lib/numerology.js';
import {nameNumbers, phoneNumbers, readProfile, soulNumber} from '../src/lib/profileNumbers.js';
import {createFullReport} from '../src/lib/fullReport.js';
import {readFileSync} from 'node:fs';
import {createTranslator} from '../src/i18n/translator.js';
import {REPORT_MODELS} from '../src/lib/report/models/index.js';
import * as readings from '../src/data/reportReadings.js';
import {YEAR_READINGS} from '../src/data/yearReadings.js';
import {YEAR_OUTLOOKS} from '../src/data/yearOutlooks.js';
import * as mobileMethod from '../src/data/mobileMethod.js';
const today=new Date(2026,10,1,12);
// Independently transcribed values from the supplied completed Biyyani report.
const sample=readChart('1977-09-17','',today);
assert.equal(sample.mulank,8);assert.equal(sample.bhagyank,5);
assert.deepEqual(sample.counts,{1:2,2:0,3:0,4:0,5:1,6:0,7:3,8:1,9:2});
const name=nameNumbers('Viekram Biyyani');
assert.equal(name.first.total,21);assert.equal(name.first.number,3);
assert.equal(name.total,33);assert.equal(name.number,6);assert.equal(name.letterCount,14);
assert.deepEqual(combine(6,1),{friend:[1,2,5,6,7,9],enemy:[3,8],neutral:[4],shortTerm:[]});
assert.deepEqual(combine(8,5),{friend:[3,5,6,7],enemy:[1,2],neutral:[9],shortTerm:[4,8]});
assert.equal(NUMBERS[3].colour,'Yellow');assert.equal(NUMBERS[8].colour,'Black');
const profile=readProfile({dob:'1990-05-23',gender:'male',name:'Priya Sharma',phone:'98765 43210',today});
assert.equal(profile.phoneAnalysis.total,45);assert.equal(profile.phoneAnalysis.number,9);
assert.equal(profile.phoneAnalysis.mulank,'neutral');assert.equal(profile.phoneAnalysis.bhagyank,'enemy');
assert.equal(profile.nameAnalysis.total,29);assert.equal(profile.nameAnalysis.number,2);
assert.deepEqual(profile.vedicCounts,{1:0,2:2,3:1,4:0,5:2,6:0,7:0,8:0,9:1});
assert.equal(profile.phoneAnalysis.name,'enemy');
assert.equal(kuaCalculation(2002,'male').number,7);
assert.deepEqual(KUA[7].favourable.map(p=>[p.key,p.direction]),[['growth','West'],['wellbeing','South-west'],['success','North-west'],['relationships','North-east']]);
for(const entry of Object.values(KUA)){assert.equal(new Set(entry.favourable.map(p=>p.direction)).size,4);assert.equal(entry.best,entry.favourable.find(p=>p.key==='success').direction)}
assert.equal(kuaCalculation(1990,'male').number,1);assert.equal(kuaCalculation(1990,'female').number,8);
assert.equal(kuaCalculation(2000,'male').number,9);assert.equal(kuaCalculation(2000,'female').number,6);
assert(validBirthDate('2000-02-29',today));
for(const dob of ['1900-02-29','1990-02-31','0000-01-01','1899-12-31','2027-01-01','1990-00-00','invalid']){
 assert(!validBirthDate(dob,today));assert.throws(()=>readChart(dob,'',today));
}
for(const bad of ['', 'नाम', '<script>', 'a'.repeat(121)])assert.throws(()=>nameNumbers(bad));
for(const bad of ['+919876543210','123','0000000000','123abc4567'])assert.throws(()=>phoneNumbers(bad,5,2));
const report=createFullReport({dob:'1977-09-17',name:'Viekram Biyyani',phone:'9876543210',today});
assert.equal(report.names.total,33);assert.equal(report.years.length,6);
assert.deepEqual(report.years.map(y=>y.year),[2026,2027,2028,2029,2030,2031]);
assert.equal(report.periods.filter(p=>p.current).length,1);
assert.equal(report.periods[0].from,1977);assert.equal(report.periods[0].to,1985);
assert.deepEqual(report.remedies.map(r=>r.n),[2,3,4,6]);

// The back office's reports read the same numbers by the same rules (Biyyani: Mulank 8, Bhagyank 5, name 33/6).
const biyyani={dob:'1977-09-17',name:'Viekram Biyyani',phone:'9876543210',today};
const year=REPORT_MODELS['year-2027'](biyyani);
assert.equal(year.universal,2);
assert.equal(year.personal.number,1); // 8 + 9 + 2 = 19 → 10 → 1
assert.equal(year.personal.number,report.years.find(y=>y.year===2027).n??report.years.find(y=>y.year===2027).number);
assert.equal(year.layers.find(l=>l.key==='mulank').relation,'enemy'); // 2 is an enemy of 8 on the client's chart
assert(year.periods.length>=1&&year.periods.every(p=>p.starts<=p.ends));
const named=REPORT_MODELS.name({...biyyani,otherNames:['Vikram Biyani']});
assert.equal(named.current.total,33);assert.equal(named.current.status,'friend');assert.equal(named.alternatives.length,1);
assert(named.additions.every(a=>a.total===33+a.value));
// Soul energy number: the vowels of the full name with Chaldean values (Viekram I, E, A = 7; Biyyani I, A, I = 3; Y not counted).
assert.equal(named.soul.total,10);assert.equal(named.soul.number,1);assert.deepEqual(named.soul.letters.map(l=>l.letter).join(''),'IEAIAI');
assert.equal(named.current.soul.status,'enemy'); // 1 is an enemy of Mulank 8
assert.deepEqual(named.issues.map(i=>i.layer),['soul']);
assert.equal(soulNumber(nameNumbers('Lynn')),null);
assert.equal(REPORT_MODELS.name({...biyyani,name:'Lynn'}).current.soul,null);
// Every layer, core and result has words, and every number has a first-name and soul reading for each point.
for(const layer of Object.keys(readings.NAME_LAYERS))for(const kind of ['friend','neutral','enemy','shortTerm']){assert(readings.NAME_ALIGNED[layer][kind][1]);for(const core of ['mulank','bhagyank'])assert(readings.NAME_ALIGNMENT[layer][core][kind]);if(kind!=='friend'&&kind!=='neutral')assert(readings.ISSUES[layer][kind]);}
for(let n=1;n<=9;n++){for(const k of Object.keys(readings.FIRST_NAME_POINTS))assert(readings.NAME_READINGS[n].first[k]);for(const k of Object.keys(readings.SOUL_POINTS))assert(readings.NAME_READINGS[n].soul[k]);}
const mobile=REPORT_MODELS.mobile(biyyani);
assert.equal(mobile.mobile.total,45);assert.equal(mobile.mobile.number,9);assert.equal(mobile.mobile.result,'neutral');
// Adarshh's completed reports: which totals are lucky, neutral and to be avoided for a birth date, and the pairs of one number.
const phoneFor=(dob,phone='1681715098',name='Asha Rao',otherPhones=[])=>REPORT_MODELS.mobile({dob,name,phone,otherPhones,today});
const totalsOf=(dob)=>{const of=(kinds)=>phoneFor(dob).totals.filter(t=>kinds.includes(t.kind)).flatMap(t=>t.numbers).sort();return [of(['lucky']),of(['neutral']),of(['mixed','enemy','strongEnemy'])]};
assert.deepEqual(totalsOf('1999-07-08'),[[5,6],[3,7,9],[1,2,4,8]]);
assert.deepEqual(totalsOf('1977-09-17'),[[3,5,6],[7,9],[1,2,4,8]]);
const sampled=phoneFor('1999-07-08').mobile;
assert.deepEqual([sampled.total,sampled.number,sampled.result],[46,1,'strongEnemy']);
assert.deepEqual(Object.fromEntries(sampled.pairs.flatMap(p=>p.pairs.map(pair=>[pair,p.kind]))),{98:'negative',81:'negative',16:'negative',68:'negative',17:'neutral',71:'neutral',15:'good'});
// Every pair of different digits has a reading, and exactly the sheet's list is avoided.
const {pairOf,KING_TOTALS,AVOID_DOUBLES}=await import('../src/data/mobileMethod.js');
const digits=[1,2,3,4,5,6,7,8,9],avoided=[];
for(const a of digits)for(const b of digits)if(a!==b){const p=pairOf(`${a}${b}`);assert(p,`${a}${b}`);if(p.kind==='negative'||p.avoid){avoided.push(a*10+b);assert(p.care,`${a}${b} needs a remedy`)}}
assert.deepEqual(avoided,[14,41,16,61,18,81,23,32,26,62,27,72,28,82,34,43,45,54,46,64,48,84,67,76,68,86,89,98,36,63,49,94,58,85].sort((a,b)=>a-b));
assert.deepEqual(AVOID_DOUBLES,[0,2,4,7,8,9]);
for(const lists of Object.values(KING_TOTALS))assert.deepEqual(Object.values(lists).flat().sort(),digits);
// Whoever asks, there is at least one preferred total to choose.
for(let d=1;d<=31;d++)for(const month of ['01','03','05','07','08','10','12'])assert(phoneFor(`1990-${month}-${String(d).padStart(2,'0')}`).choose.length);
// Rules that depend on the person, doubles, and the order of offered numbers.
assert.equal(phoneFor('1990-05-29','9291010101').mobile.pairs.find(p=>p.pairs.includes('29')).avoid,true);
assert.equal(phoneFor('1990-05-23','9291010101').mobile.pairs.find(p=>p.pairs.includes('29')).avoid,false);
assert.equal(phoneFor('1990-05-23','9122131313',"Kavya Rao").mobile.repeats.find(r=>r.digit===2).conditions.length,1);
assert.deepEqual(phoneFor('1990-05-23','5551300000').mobile.marked,['00000','555']);
const offered=phoneFor('1999-07-08','1681715098','Asha Rao',['1681715098','1131578519','9131351315']);
assert.equal(offered.alternatives[0].result,'lucky');assert.equal(offered.alternatives.at(-1).result,'strongEnemy');
for(const y of Object.values(YEAR_READINGS))for(const topic of ['year','relation','career','business'])assert(y.points[topic].length>=3);
const couple=REPORT_MODELS.compatibility({...biyyani,partnerName:'Priya Sharma',partnerDob:'1990-05-23'});
assert.deepEqual(couple.layers.slice(0,2).map(l=>[l.one,l.two]),[[8,5],[5,2]]);
assert.throws(()=>REPORT_MODELS.compatibility({...biyyani,partnerName:'Priya',partnerDob:'1990-02-31'}));
for(const made of [year,named,mobile])assert(made.kit.items.length+made.kit.daily.length+made.kit.week.length>0,'every report carries remedies');

// A pass opens the report it was issued for; passes from before there were several open the complete report.
process.env.REPORT_ACCESS_SECRET='test-only';
const {issuePass,readPass,reportInputs}=await import('../src/lib/report/access.js');
for(const kind of Object.keys(REPORT_MODELS))assert.equal(readPass(issuePass({kind,inputs:biyyani,orderId:'o',paymentId:'p',currency:'INR'})).kind,kind);
assert.equal(readPass(issuePass({kind:undefined,inputs:biyyani,orderId:'o',paymentId:'p',currency:'INR'})).kind,'complete');
assert.equal(readPass(issuePass({kind:'constructor',inputs:biyyani,orderId:'o',paymentId:'p',currency:'INR'})).kind,'complete');
assert.equal(readPass('forged'),null);
const mobileForm={name:'Asha Rao',dob:'1990-05-23',phone:'+91 98765 43210',otherPhones:'09876543211\n98765 43212'};
assert.deepEqual([reportInputs('mobile',mobileForm).phone,reportInputs('mobile',mobileForm).otherPhones],['9876543210',['9876543211','9876543212']]);
for(const [kind,body] of [['unknown',mobileForm],['constructor',mobileForm],['mobile',{...mobileForm,phone:'123'}],['name',{name:'',dob:'1990-05-23'}],['name',{name:'नाम',dob:'1990-05-23'}],
 ['compatibility',{name:'Asha',dob:'1990-05-23'}],['compatibility',{name:'Asha',dob:'1990-05-23',partnerName:'Om',partnerDob:'2015-01-01'}]])assert.throws(()=>reportInputs(kind,body,{strict:true}),{status:400});

// Every reading written for these reports has its Hindi.
const dictionary=(file)=>JSON.parse(readFileSync(new URL(`../src/i18n/${file}.json`,import.meta.url)));
const toHindi=createTranslator({...dictionary('hi'),...dictionary('hi-reports')});
const texts=(value)=>typeof value==='string'?[value.replaceAll('**','')]:value&&typeof value==='object'?Object.values(value).flatMap(texts):[];
const outlook=YEAR_OUTLOOKS[2027];
const sheetPairs=[...Array(100).keys()].map(n=>mobileMethod.pairOf(String(n).padStart(2,'0')));
const YEAR_LIFE_DATA=await import('../src/data/yearLife.js'),PIECES_DATA=Object.entries(await import('../src/data/remedyPieces.js')).map(([,v])=>v);
const written=texts([mobileMethod,sheetPairs,readings,YEAR_READINGS,outlook.areas.map(a=>[a.area,a.focus]),Object.values(outlook.mulanks).map(m=>[m.outlook,m.watch,m.remedies]),YEAR_LIFE_DATA,PIECES_DATA]).filter(t=>t.includes(' '));
assert.deepEqual(written.filter(t=>toHindi(t)===t),[]);
console.log('Numerology verified against the supplied name/grid example, compatibility worked example, phone arithmetic and invalid inputs.');
