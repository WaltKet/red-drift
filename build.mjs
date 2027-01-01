import fs from 'fs';fs.writeFileSync('web/index.html',fs.readFileSync('shell.html','utf8').replace('/*SIM*/',()=>fs.readFileSync('web/sim.js','utf8')));
