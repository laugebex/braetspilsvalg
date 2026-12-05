const assert = require('node:assert');
const {
  getPoll, allowedVoters, canonicalVoter, resultsForPoll, topIds
} = require('./lib/shared');

const poll = getPoll('2026-09');
assert.deepStrictEqual(allowedVoters(poll), ['Martin', 'Carsten', 'Nordbek', 'Peter', 'Lauge']);
assert.strictEqual(canonicalVoter(poll, 'lauge'), 'Lauge');
assert.strictEqual(canonicalVoter(poll, 'Ukendt'), null);

const votes = [
  { name: 'Martin', selections: ['inis'] },
  { name: 'Carsten', selections: ['inis', 'el-grande'] },
  { name: 'Nordbek', selections: ['el-grande'] },
  { name: 'Peter', selections: ['inis'] },
  { name: 'Lauge', selections: ['el-grande'] }
];
const results = resultsForPoll(poll, votes);
assert.deepStrictEqual(topIds(results.games).sort(), ['el-grande', 'inis']);

console.log('tests ok');

const {buildProfiles,buildNeglectedFavorites,safeRuleUrl,ruleLinks}=require('./club-stats');
const voters=['Martin','Carsten','Nordbek','Peter','Lauge'];
const games=[{id:'a',name:'A'},{id:'b',name:'B'},{id:'c',name:'C'},{id:'d',name:'D',hidden:true}];
const row=(game,names)=>({...game,count:names.length,voters:names});
const recorded={status:'closed',complete:true,played:[{id:'a',name:'A'}],mainResults:{voters,missing:[],games:[row(games[0],voters),row(games[1],voters.slice(0,4)),row(games[2],['Lauge']),row(games[3],voters)]}};
const unrecorded={status:'closed',complete:true,played:[],mainResults:{voters,missing:[],games:[row(games[0],voters),row(games[1],voters.slice(0,3)),row(games[2],[]),row(games[3],[])]}};
const ongoing={status:'open',complete:false,played:[],mainResults:{voters:['Martin'],missing:voters.slice(1),games:[row(games[1],['Martin'])]}};
const profiles=buildProfiles([recorded,unrecorded,ongoing],voters);
assert.strictEqual(profiles[0].ballots,2);
assert.strictEqual(profiles[0].games.find(g=>g.id==='b').votes,2);
assert.strictEqual(profiles[0].games.find(g=>g.id==='d').votes,1);
assert.strictEqual(profiles.find(p=>p.name==='Lauge').games.find(g=>g.id==='c').votes,1);
const favorites=buildNeglectedFavorites([recorded,unrecorded,ongoing],games);
assert.strictEqual(favorites.recordedSessions,1);
assert.strictEqual(favorites.archivedSessions,2);
assert.deepStrictEqual(favorites.games.map(g=>g.id),['b']);
assert.strictEqual(favorites.games[0].rate,0.7);
assert.strictEqual(favorites.games[0].relevantSessions,1);
assert.strictEqual(favorites.games[0].playedSessions,0);
assert.strictEqual(buildNeglectedFavorites([unrecorded],games).games.length,0);
assert.strictEqual(safeRuleUrl('javascript:alert(1)'),null);
assert.strictEqual(safeRuleUrl('//evil.example'),null);
assert.strictEqual(safeRuleUrl('https://user@evil.example'),null);
assert.strictEqual(safeRuleUrl('/quiz/gunsen'),'/quiz/gunsen');
assert.strictEqual(safeRuleUrl('https://example.com/rules'),'https://example.com/rules');
assert.strictEqual(ruleLinks('a',{}).filter(x=>x.url).length,0);
assert.strictEqual(ruleLinks('a',{a:{quiz:'/quiz/a'}}).find(x=>x.label==='Regelquiz').url,'/quiz/a');
console.log('club statistics and rule resources tests ok');
