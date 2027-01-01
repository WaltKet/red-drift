// Translates game.blood (a deliberately plain subset of Blood) to JavaScript.
import fs from 'fs';
let s = fs.readFileSync('game.blood','utf8').split('\n').filter(l=>!/^\s*\/\/|^namespace|^@export/.test(l)).join('\n');
s = s.slice(0, s.indexOf('pub fn root'));
s = s.replace(/(?:pub |priv )?fn (\w+)\(([^)]*)\)(?: -> [\w]+)? \{/g,(_,n,p)=>`function ${n}(${p.replace(/mut /g,'').replace(/: ?(\[f32\]|\w+)/g,'')}) {`)
 .replace(/\b(const|let) (\w+): \w+ =/g,(_,k,n)=>`${k} ${n} =`)
 .replace(/\bmut g\b/g,'g')
 .replace(/std\.f32\.|std\.num\./g,'Math.')
 .replace(/= if (.+?) \{ (.+?) \} else if (.+?) \{ (.+?) \} else \{ (.+?) \}/g,'= ($1) ? $2 : ($3) ? $4 : $5')
 .replace(/= if (.+?) \{ (.+?) \} else \{ (.+?) \}/g,'= ($1) ? $2 : $3')
 .replace(/\b(if|while) (.+?) \{/g,'$1 ($2) {')
 .replace(/g\.len\(\)/g,'g.length')
 .replace(/\.to_f32\(\)/g,'').replace(/(g\[\d+\]|\(size \* 6\.0\))\.to_u(32|64)\(\)/g,'Math.trunc($1)');
if (/to_u|std\.|: f32|: u64/.test(s)) throw Error('untranslated: '+s.match(/.*(to_u|std\.|: f32|: u64).*/)[0]);
fs.writeFileSync('web/sim.js', s.replace(/\n{3,}/g,'\n\n').trim()+'\n');
