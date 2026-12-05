const { config, json } = require('../lib/shared');
const { loadElection } = require('../lib/election');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed' });
  try {
    const polls = [];
    for (const poll of config.polls) {
      const election = await loadElection(poll);
      const session = {
        status: poll.status,
        host: poll.host || null,
        endTime: poll.endTime || null,
        played: (poll.played || []).map(id => {
          const game = poll.games.find(g => g.id === id);
          return game ? { id, name: game.name } : { id, name: id };
        }),
        attendance: poll.attendance ?? null,
        playNote: poll.playNote || ''
      };
      if (election.phase === 'main') {
        polls.push({
          pollId: poll.id, title: poll.title, date: poll.date || null, time: poll.time || null, ...session,
          complete: false, voters: election.mainResults.voters, missing: election.mainResults.missing
        });
      } else {
        polls.push({
          pollId: poll.id, title: poll.title, date: poll.date || null, time: poll.time || null, ...session,
          complete: election.complete,
          mainResults: election.mainResults,
          tiebreakRounds: election.phase === 'tiebreak' ? election.rounds.slice(0, -1) : election.rounds,
          winner: election.winner
        });
      }
    }
    return json(res, 200, { polls: polls.reverse() });
  } catch (error) {
    if (error.code === 'STORAGE_NOT_CONFIGURED') return json(res, 503, { error: 'Datalagringen er ikke koblet på endnu.' });
    console.error(error);
    return json(res, 500, { error: 'Kunne ikke hente historikken.' });
  }
};
