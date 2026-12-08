// Riddle data and game rules. Edit the questions and answers here.
(function (root) {
    const riddles = [
        {
            id: 'clue-1', title: 'Tiny campus boss',
            question: 'You see me everywhere and sometimes I eat your food. What am I?',
            answers: ['Squirrel', 'squirrel', 'CSUN Squirrel', 'CSUN squirrel','Squirrels' , 'squirrels'],
            hints: ["I have a bushy tail.", "I love trees.", 'I like nuts.']
        },
        {
            id: 'clue-2', title: 'The green escape',
            question: "I'm very green and I hold many different varieties of animals and plants. What am I?",
            answers: ['Botanical garden', 'botanical garden', 'Garden', 'garden', 'CSUN garden', 'CSUN Garden' , 'Botanic Garden' , 'botanic garden'],
            hints: ['I need to be watered.', "I'm in a closed environment at certain times but also open to the public during the day." , 'You can find me next to Chaparral Hall']
        },
        {
            id: 'clue-3', title: 'The Matador\'s Luck',
            question: "At the start of the semester, you use me for good luck. Who am I?",
            answers: ['Matador', 'CSUN matador', 'CSUN Matador', 'matador' , 'The matador', 'The Matador' ,'The Matador statue' , 'the matador statue' ,'Matador statue'  ],
            hints: ["I'm around 9 feet tall.", 'I stand still 24/7.', 'I collect your roses as a sign of good luck.']
        },
        {
            id: 'clue-4', title: 'The tree that taught me',
            question: "I'm named after a purple flowering tree. What am I?",
            answers: ['Jacaranda', 'Jacaranda building', 'jacaranda', 'jacaranda building' , 'Jacaranda Hall' , ' Jacaranda hall' , 'jacaranda hall'],
            hints: ['I hold a lot of nerds.', 'You can see the library from the front of the building.', 'Im named after a purple flowering tree']
        },
        {
            id: 'clue-5', title: 'The Campus Chime',
            question: "You can't see me, but you can hear me, and you will know what time it is. What am I?",
            answers: ['Clock Tower', 'clock tower', 'CSUN Clock Tower', 'CSUN clock tower', 'CSUN clock' , 'Sierra tower', 'Bell', 'Bells', 'Chime' , 'carillon bell',' Carillon bell' ],
            hints: ['I am something you hear.', 'I make a sound at specific times.', 'I tell you the time based on the amount of times my bells ring.']
        },
        {
            id: 'clue-6', title: 'Sky watchers',
            question: "I hide in the orange grove and I'm really into astronomy. I also help people observe the night sky. What am I?",
            answers: ['CSUN Observatory', 'CSUN observatory', 'csun observatory', 'CSUN Telescope', 'CSUN telescope', 'csun telescope' , 'observatory' , 'Observatory' ],
            hints: ["I'm located in the campus orange grove.", "I'm a building used to study the night sky.", 'I use a large telescope to view distant objects in space.']
        }
    ];
    const DAY = 24 * 60 * 60 * 1000; // 24 hours in milliseconds, 24 hours a day, 60 minutes per hour, 60 seconds per minute, and 1000 milliseconds per second.

    function normalize(answer) {
        return answer.trim().toLowerCase().replace(/[.!?]+$/g, '').replace(/\s+/g, ' ');
    }

    function prepare(user, now = Date.now()) {
        if (!user.huntProgress || typeof user.huntProgress !== 'object') user.huntProgress = {};
        riddles.forEach(riddle => {
            let entry = user.huntProgress[riddle.id];
            if (!entry || typeof entry !== 'object') entry = user.huntProgress[riddle.id] = {};
            entry.hintsUsed = Math.max(0, Math.min(3, Number(entry.hintsUsed) || 0));
            entry.solved = entry.solved === true;
            entry.points = entry.solved ? (Number(entry.points) || 0) : 0;
            entry.wrongTries = Number(entry.wrongTries) || 0;
            entry.lockedUntil = Number(entry.lockedUntil) || 0;
            if (entry.lockedUntil && entry.lockedUntil <= now) {
                entry.lockedUntil = 0;
                entry.wrongTries = 0;
            }
        });
        user.score = riddles.reduce((total, riddle) => total + user.huntProgress[riddle.id].points, 0);
        return user;
    }

    function solvedCount(user) {
        return riddles.filter(riddle => user.huntProgress?.[riddle.id]?.solved).length;
    }

    function possiblePoints(hintsUsed) {
        return [10, 9, 7, 4][hintsUsed];
    }

    function act(user, id, action, answer = '', now = Date.now()) {
        const riddle = riddles.find(item => item.id === id);
        if (!riddle) throw new Error('Unknown riddle.');
        prepare(user, now);
        const entry = user.huntProgress[id];
        if (entry.solved) return { type: 'info', message: 'You have already solved this clue.' };
        if (entry.lockedUntil > now) return { type: 'error', message: 'This clue is locked. You can return when the timer ends.' };
        if (action === 'hint') {
            if (entry.hintsUsed >= 3) return { type: 'info', message: 'All three hints are already visible.' };
            entry.hintsUsed += 1;
            return { type: 'info', message: 'Hint revealed. This clue is now worth ' + possiblePoints(entry.hintsUsed) + ' points.' };
        }
        if (action !== 'answer') throw new Error('Unknown action.');
        if (!normalize(answer)) return { type: 'error', message: 'Type an answer first.' };
        if (riddle.answers.includes(normalize(answer))) {
            entry.solved = true;
            entry.points = possiblePoints(entry.hintsUsed);
            entry.solvedAt = new Date(now).toISOString();
            prepare(user, now);
            return { type: 'success', message: 'Correct! You earned ' + entry.points + ' points.' };
        }
        entry.wrongTries += 1;
        // Lock this riddle for 24 hours after three wrong answers.
        if (entry.wrongTries >= 3) {
            entry.lockedUntil = now + DAY;
            return { type: 'error', message: 'Three wrong tries. This clue is locked for 24 hours. You can try another clue.' };
        }
        return { type: 'error', message: 'Not quite. You have ' + (3 - entry.wrongTries) + ' tries left before this clue locks.' };
    }

    // Build a readable report using only account names and game results.
    // Passwords and other account fields are never copied into the report.
    function resultsText(users, exportedBy, now = Date.now()) {
        if (!Array.isArray(users)) throw new Error('Invalid saved account data.');
        const cleanName = name => String(name).replace(/[\r\n\t]/g, ' ');
        const players = users.filter(account => typeof account?.username === 'string').map(account => {
            const snapshot = {
                username: account.username,
                huntProgress: JSON.parse(JSON.stringify(account.huntProgress || {}))
            };
            return prepare(snapshot, now);
        });
        players.sort((a, b) => b.score - a.score || a.username.localeCompare(b.username));
        const date = new Date(now);
        const lines = [
            'MATADOR HUNT - GAME RESULTS',
            'Saved at: ' + date.toLocaleString() + ' (' + Intl.DateTimeFormat().resolvedOptions().timeZone + ')',
            'Exported by: ' + cleanName(exportedBy),
            'Accounts: ' + players.length,
            'Scope: Accounts saved in this browser on this website.',
            '',
            'LEADERBOARD',
            '-----------'
        ];
        if (!players.length) lines.push('No saved accounts.');
        players.forEach((player, index) => {
            lines.push((index + 1) + '. ' + cleanName(player.username) + ' | ' + player.score + ' points | ' + solvedCount(player) + '/' + riddles.length + ' solved');
        });
        lines.push('', 'ACCOUNT RESULTS', '---------------');
        players.forEach(player => {
            lines.push(
                '',
                'Username: ' + cleanName(player.username),
                'Total points: ' + player.score,
                'Riddles solved: ' + solvedCount(player) + '/' + riddles.length,
                'Hunt status: ' + (solvedCount(player) === riddles.length ? 'Complete' : 'Incomplete')
            );
            riddles.forEach((riddle, index) => {
                const entry = player.huntProgress[riddle.id];
                let status = entry.solved ? 'Solved' : 'Not solved';
                if (!entry.solved && entry.lockedUntil > now) {
                    status = 'Locked until ' + new Date(entry.lockedUntil).toLocaleString();
                }
                lines.push(
                    '  Clue ' + String(index + 1).padStart(2, '0') + ': ' + riddle.title,
                    '    ' + status + ' | Hints: ' + entry.hintsUsed + '/3 | Points: ' + entry.points
                );
            });
        });
        lines.push('', 'This is a results report. Passwords are not included.', 'It is not an account backup or an import file.', '');
        return lines.join('\r\n');
    }

    const api = { riddles, DAY, normalize, prepare, solvedCount, possiblePoints, act, resultsText };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.MatadorHunt = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
