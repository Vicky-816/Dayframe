import {accessSync} from 'node:fs'
for(const file of ['index.html','app.js','sync.js','progress.js','style.css'])accessSync('dist/'+file)
