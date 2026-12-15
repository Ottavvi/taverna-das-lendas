const handler=require('./server.cjs')
const dir=require('node:fs').mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'darkus-ui-'))
process.chdir(dir)
const server=require('node:http').createServer(handler).listen(3294,'127.0.0.1')
setTimeout(()=>server.close(),900000).unref()



