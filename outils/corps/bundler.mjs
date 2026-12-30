import { rolldown } from '/chemin/talktofit-3d-exercises/node_modules/rolldown/dist/index.mjs'
const three = '/chemin/talktofit-3d-exercises/node_modules/three'
const b = await rolldown({ input: 'entree.ts', resolve: { alias: { 'three/addons': three + '/examples/jsm', three: three + '/build/three.module.js' } }, platform: 'node' })
await b.write({ file: 'lot.mjs', format: 'esm' }); console.log('ok')
