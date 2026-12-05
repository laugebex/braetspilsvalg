// Read-only statistics derived from completed main ballots.
function completeMain(poll) {
  const r = poll.mainResults;
  return Boolean(r && Array.isArray(r.voters) && Array.isArray(r.games) &&
    Array.isArray(r.missing) && r.missing.length === 0 && r.voters.length > 0);
}
function buildProfiles(polls, voters) {
  return voters.map(name => {
    const choices = new Map();
    let ballots = 0;
    for (const poll of polls) {
      if (!completeMain(poll) || !poll.mainResults.voters.includes(name)) continue;
      ballots++;
      for (const game of poll.mainResults.games) {
        if (!(game.voters || []).includes(name)) continue;
        const x = choices.get(game.id) || {id:game.id,name:game.name,votes:0};
        x.votes++;
        choices.set(game.id,x);
      }
    }
    const games = [...choices.values()].sort((a,b)=>b.votes-a.votes || a.name.localeCompare(b.name,'da'));
    return {name,ballots,games,totalChoices:games.reduce((sum,g)=>sum+g.votes,0)};
  });
}
// Archived ballots for support; only known play sessions for play frequency.
function buildNeglectedFavorites(polls,currentGames) {
  const archived = polls.filter(p=>p.status==='closed');
  const recorded = archived.filter(p=>Array.isArray(p.played)&&p.played.length>0);
  const games = (currentGames||[]).filter(g=>!g.hidden).map(game=>{
    let votes=0,opportunities=0,ballotCount=0,relevantSessions=0,playedSessions=0,totalPlayed=0;
    for(const poll of archived) {
      const row = completeMain(poll)?poll.mainResults.games.find(g=>g.id===game.id&&!g.hidden):null;
      const isRecorded=(poll.played||[]).length>0;
      const didPlay=isRecorded&&poll.played.some(g=>g.id===game.id);
      if(didPlay)totalPlayed++;
      if(!row)continue;
      votes+=row.count;
      opportunities+=poll.mainResults.voters.length;
      ballotCount++;
      if(isRecorded){relevantSessions++;if(didPlay)playedSessions++;}
    }
    return {id:game.id,name:game.name,votes,opportunities,ballotCount,relevantSessions,playedSessions,totalPlayed,
      rate:opportunities?votes/opportunities:null,playRate:relevantSessions?playedSessions/relevantSessions:null};
  }).filter(g=>g.rate!==null&&g.rate>=0.5&&g.playRate!==null&&g.playRate<0.5)
    .sort((a,b)=>b.rate-a.rate||a.playRate-b.playRate||a.totalPlayed-b.totalPlayed||b.votes-a.votes||a.name.localeCompare(b.name,'da'));
  return {games,recordedSessions:recorded.length,archivedSessions:archived.length};
}
// Accept same-site paths and HTTPS links only. Reject control characters,
// backslashes, protocol-relative URLs and credentials in the authority.
function safeRuleUrl(value) {
  if(typeof value!=='string'||/[\u0000-\u0020\\]/.test(value))return null;
  if(value.startsWith('/')&&!value.startsWith('//'))return value;
  return /^https:\/\/[a-z0-9][a-z0-9.-]*(?::[0-9]+)?(?:[/?#]|$)/i.test(value)?value:null;
}
function ruleLinks(gameId,resources) {
  const r=resources?.[gameId]||{};
  return [
    {label:'Regelvideo',description:'Se reglerne forklaret',url:safeRuleUrl(r.video)},
    {label:'Regelbog',description:'Læs eller slå regler op',url:safeRuleUrl(r.rulebook)},
    {label:'Regelquiz',description:'Test om du er klar til at spille',url:safeRuleUrl(r.quiz)}
  ];
}
if(typeof module!=='undefined'&&module.exports)module.exports={completeMain,buildProfiles,buildNeglectedFavorites,safeRuleUrl,ruleLinks};
