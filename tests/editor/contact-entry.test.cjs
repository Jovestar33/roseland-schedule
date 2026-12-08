const test=require('node:test'),assert=require('node:assert/strict');
const {formatContactPhone}=require('./source-loader.cjs').sourceLoader()('lib/contact-entry.ts');
test('phone formatting handles North American numbers and extensions idempotently',()=>{
 for(const [raw,expected] of [['9195551234','(919) 555-1234'],['19195551234','+1 (919) 555-1234'],['919.555.1234 x42','(919) 555-1234 ext. 42']]){assert.equal(formatContactPhone(raw),expected);assert.equal(formatContactPhone(expected),expected);}
});
test('phone formatting preserves international, short, multiple, and descriptive entries',()=>{
 for(const raw of ['+44 20 7946 0123','911','555-0123','9195551234 / 2125556789','Call office after 9 AM','+49 3012345678',''])assert.equal(formatContactPhone(raw),raw);
});
