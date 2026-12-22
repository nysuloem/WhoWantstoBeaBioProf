import {test} from 'node:test';
import assert from 'node:assert/strict';
import {studentJoinURL} from './join-url.mjs';
const railway='whowantstobeabioprof-production.up.railway.app';
test('QR uses actual Railway public origin despite placeholder configuration',()=>{
 assert.equal(studentJoinURL({RAILWAY_PUBLIC_DOMAIN:railway,PUBLIC_URL:'https://your-deployed-app.example'}),'https://'+railway+'/play');
});
test('QR refuses example URL and uses incoming HTTPS origin when Railway is absent',()=>{
 assert.equal(studentJoinURL({PUBLIC_URL:'https://your-deployed-app.example'},{'x-forwarded-proto':'https','x-forwarded-host':railway}),'https://'+railway+'/play');
});
test('custom configured URL and local addresses are supported',()=>{
 assert.equal(studentJoinURL({PUBLIC_URL:'https://quiz.school.ca/demo'}),'https://quiz.school.ca/play');
 assert.equal(studentJoinURL({}, {host:'localhost:3000'}),'http://localhost:3000/play');
});
