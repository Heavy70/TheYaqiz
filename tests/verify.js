// ASVS: the seal page must be allowed to reach the API, and must escape what the API returns.
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const server = read('server.js'), page = read('public/verify.html');
const api = (page.match(/fetch\('(https:\/\/[^/']+)/) || [])[1];
const fail = m => { console.error('VERIFY FAIL:', m); process.exit(1); };
if (!api || !new RegExp("connect-src [^;\"]*" + api.replace(/[.\/]/g, '\\$&') + "[ ;]").test(server)) fail('CSP connect-src blocks ' + api);
if (/\+ *data\.[a-z_]+ *\+/.test(page)) fail('unescaped API value in verify.html');
console.log('VERIFY PASS');
