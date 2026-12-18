import {accessSync} from 'node:fs'
for(const file of ['index.html','app.js','sync.js','progress.js','style.css','planner.css','progress.css','planner.js','daily.js','lock.js','sw.js','seed.js'])accessSync('dist/'+file)
