{
  "width": 1440,
  "height": 900,
  "out": "/tmp/tender-out.json",
  "steps": [
    { "goto": "http://localhost:5173/", "wait": 2500 },
    { "eval": "document.querySelectorAll('h1').length + ' h1; body scrollHeight=' + document.body.scrollHeight" },
    { "screenshot": "shots/new-home.png" }
  ]
}
