import fs from 'node:fs';
const html=fs.readFileSync('src/page.html','utf8');
const css=fs.readFileSync('src/regions.css','utf8');
const style=css?'<style id="irie-region-styles">'+css+'</style>':'';
fs.writeFileSync('index.html',html.replace('</head>',()=>style+'</head>'));
