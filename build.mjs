import {writeFileSync} from 'node:fs'
const id=process.env.GOOGLE_CLIENT_ID
if(id){
 if(!/^[\w-]+\.apps\.googleusercontent\.com$/.test(id))throw Error('Invalid web client ID')
 writeFileSync('dist/config.js','window.DAYFRAME_GOOGLE_CLIENT_ID='+JSON.stringify(id))
}
